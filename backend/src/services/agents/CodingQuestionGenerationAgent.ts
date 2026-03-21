import { BaseAgent, QueueMessage } from './IAgent';
import { getQueueProvider } from '../../providers/cloud';
import { getLLMProvider } from '../../providers/llm';
import config from '../../config';
import logger from '../../config/logger';
import { CodingQuestion as CodingQuestionModel, RequestTracking } from '../../models';
import { v4 as uuidv4 } from 'uuid';
import {
  CodingResearchCompleteMessageSchema,
  CodingResearchCompleteMessage,
  CodingQuestionRejectedMessageSchema,
  CodingQuestionRejectedMessage,
  createCodingQuestionGenerated,
  JDRequirements,
  CodingResearchData,
  CodingJudgeFeedback,
  CodingQuestion,
} from '../../types/messageTypes';
import { CodingQuestionSchema } from '../../types/codingQuestionTypes';
import {
  CODING_QUESTION_SYNTHESIS_PROMPT,
  CODING_REGENERATION_PROMPT,
  fillCodingPromptTemplate,
  CODING_SYSTEM_PROMPT,
} from '../ai/codingPrompts';

/**
 * Coding Question Generation Agent (V3)
 *
 * Consumes CODING_RESEARCH_COMPLETE and CODING_QUESTION_REJECTED messages.
 * Generates original coding problems with solutions in 5 languages.
 * Publishes individual CODING_QUESTION_GENERATED messages to the judge queue.
 */
export class CodingQuestionGenerationAgent extends BaseAgent {
  readonly name = 'CodingQuestionGenerationAgent';
  readonly version = '1.0.0';

  async processMessage(message: QueueMessage): Promise<void> {
    const startTime = Date.now();

    try {
      const messageType = (message.body as Record<string, unknown>)?.messageType;

      if (messageType === 'CODING_RESEARCH_COMPLETE') {
        await this.handleResearchComplete(message);
      } else if (messageType === 'CODING_QUESTION_REJECTED') {
        await this.handleQuestionRejected(message);
      } else {
        logger.warn(`${this.name}: Unknown message type: ${messageType}`);
        return;
      }

      const processingTime = Date.now() - startTime;
      this.recordProcessingSuccess(processingTime);

    } catch (error) {
      logger.error(`${this.name}: Failed to process message`, error);
      this.recordProcessingFailure();
      throw error;
    }
  }

  /**
   * Handle research complete - generate all questions
   */
  private async handleResearchComplete(message: QueueMessage): Promise<void> {
    const validation = CodingResearchCompleteMessageSchema.safeParse(message.body);
    if (!validation.success) {
      logger.error(`${this.name}: Invalid CODING_RESEARCH_COMPLETE schema`, validation.error);
      return;
    }

    const msg: CodingResearchCompleteMessage = validation.data;
    const { generationId, jdRequirements, researchData } = msg.payload;

    logger.info(`${this.name}: Generating ${jdRequirements.questionsCount} coding questions for ${generationId}`);
    logger.info(`[TRACE] CodingQuestionGeneration questionsCount: ${jdRequirements.questionsCount}`);

    // Generate questions using LLM
    const questions = await this.generateQuestions(jdRequirements, researchData);

    // Update tracking with expected count
    await this.updateTrackingCount(msg.requestId, questions.length);

    logger.info(`${this.name}: Generated ${questions.length} questions`);

    // Publish each question to the judge queue
    for (let i = 0; i < questions.length; i++) {
      const question = questions[i];
      const questionId = uuidv4();

      // Save to DB as 'reviewing'
      await this.createQuestionRecord(generationId, msg.requestId, questionId, question, i);

      // Publish to judge queue
      await this.publishToJudge(
        msg.requestId,
        generationId,
        questionId,
        question,
        jdRequirements,
        researchData,
        1
      );
    }
  }

  /**
   * Handle question rejected - regenerate with feedback
   */
  private async handleQuestionRejected(message: QueueMessage): Promise<void> {
    const validation = CodingQuestionRejectedMessageSchema.safeParse(message.body);
    if (!validation.success) {
      logger.error(`${this.name}: Invalid CODING_QUESTION_REJECTED schema`, validation.error);
      return;
    }

    const msg: CodingQuestionRejectedMessage = validation.data;
    const { generationId, originalQuestion, feedback, jdRequirements, researchData } = msg.payload;
    const attemptNumber = msg.attemptNumber;
    const maxAttempts = config.codingAgents.maxRegenerationAttempts;

    logger.info(`${this.name}: Regenerating question ${msg.questionId} (attempt ${attemptNumber})`);

    if (attemptNumber > maxAttempts) {
      logger.warn(`${this.name}: Question ${msg.questionId} exceeded max attempts`);
      await CodingQuestionModel.findOneAndUpdate(
        { questionId: msg.questionId },
        { $set: { status: 'rejected' } }
      );
      await this.checkAndMarkComplete(msg.requestId);
      return;
    }

    // Update question status
    await CodingQuestionModel.findOneAndUpdate(
      { questionId: msg.questionId },
      { $set: { status: 'regenerating', currentVersion: attemptNumber } }
    );

    // Regenerate with feedback
    const regenerated = await this.regenerateWithFeedback(
      originalQuestion,
      feedback,
      jdRequirements,
      researchData
    );

    // Update question in DB
    await CodingQuestionModel.findOneAndUpdate(
      { questionId: msg.questionId },
      {
        $set: {
          title: regenerated.title,
          content: regenerated.content,
          testCases: regenerated.testCases,
          solutionCode: regenerated.solutionCode,
          starterCode: regenerated.starterCode,
          constraints: regenerated.constraints,
          status: 'reviewing',
        }
      }
    );

    // Publish regenerated question to judge
    await this.publishToJudge(
      msg.requestId,
      generationId,
      msg.questionId,
      regenerated,
      jdRequirements,
      researchData,
      attemptNumber,
      feedback
    );
  }

  /**
   * Generate coding questions using LLM
   */
  private async generateQuestions(
    requirements: JDRequirements,
    researchData: CodingResearchData
  ): Promise<CodingQuestion[]> {
    const llm = getLLMProvider();

    const existingProblemsStr = researchData.existingProblems
      .slice(0, 10)
      .map(p => `- ${p.title} (${p.source})`)
      .join('\n');

    const prompt = fillCodingPromptTemplate(CODING_QUESTION_SYNTHESIS_PROMPT, {
      targetCompany: requirements.companies.join(', ') || 'Not specified',
      targetRole: requirements.targetRole,
      experienceLevel: requirements.experienceLevel,
      requiredTopics: requirements.requiredSkills.join(', '),
      preferredLanguages: requirements.preferredLanguages.join(', ') || 'Python, Java',
      existingProblems: existingProblemsStr || 'None found',
      commonPatterns: researchData.commonPatterns.slice(0, 5).join('\n'),
      coverageGaps: researchData.coverageGaps.slice(0, 5).join('\n'),
      targetTopics: requirements.problemDomains.join(', ') || requirements.requiredSkills.join(', '),
      difficultyLevel: requirements.difficultyLevel === 'auto' ? 'Medium' : requirements.difficultyLevel,
      questionCount: String(requirements.questionsCount),
    });

    const response = await llm.generateCompletion(prompt, CODING_SYSTEM_PROMPT, {
      maxTokens: 12000,
      temperature: 0.7,
    });

    return this.parseQuestionsFromResponse(response.content, requirements.questionsCount);
  }

  /**
   * Regenerate a question with judge feedback
   */
  private async regenerateWithFeedback(
    original: CodingQuestion,
    feedback: CodingJudgeFeedback,
    requirements: JDRequirements,
    researchData: CodingResearchData
  ): Promise<CodingQuestion> {
    const llm = getLLMProvider();

    const issuesStr = feedback.issues
      .map(i => `[${i.severity.toUpperCase()}] ${i.category}: ${i.description}`)
      .join('\n');

    const prompt = fillCodingPromptTemplate(CODING_REGENERATION_PROMPT, {
      originalQuestion: JSON.stringify({
        title: original.title,
        difficulty: original.difficulty,
        content: original.content.substring(0, 1000),
        topic_tags: original.topic_tags,
      }),
      issues: issuesStr,
      requiredChanges: feedback.requiredChanges.join('\n'),
      suggestions: feedback.suggestions.join('\n'),
      targetRole: requirements.targetRole,
      requiredTopics: requirements.problemDomains.join(', '),
      difficultyLevel: original.difficulty,
      existingProblems: researchData.existingProblems
        .slice(0, 5)
        .map(p => `- ${p.title}`)
        .join('\n'),
    });

    const response = await llm.generateCompletion(prompt, CODING_SYSTEM_PROMPT, {
      maxTokens: 10000,
      temperature: 0.6,
    });

    // Parse single question (regeneration returns single object)
    const questions = this.parseQuestionsFromResponse(response.content, 1, true);
    return questions[0] || original; // Fallback to original if parsing fails
  }

  /**
   * Parse LLM response into CodingQuestion array
   */
  private parseQuestionsFromResponse(
    content: string,
    expectedCount: number,
    isSingleObject = false
  ): CodingQuestion[] {
    try {
      let jsonStr = content.trim();

      // Remove markdown code blocks
      const codeMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
      if (codeMatch) jsonStr = codeMatch[1].trim();

      // Find the JSON array or object
      const arrayStart = jsonStr.indexOf('[');
      const objectStart = jsonStr.indexOf('{');

      if (!isSingleObject && arrayStart !== -1) {
        // Parse as array
        const arrayEnd = jsonStr.lastIndexOf(']');
        if (arrayEnd !== -1) {
          jsonStr = jsonStr.slice(arrayStart, arrayEnd + 1);
        } else {
          // Array not closed - try to repair
          jsonStr = jsonStr.slice(arrayStart);
          jsonStr = this.repairTruncatedJson(jsonStr, 'array');
        }
        const parsed = JSON.parse(jsonStr);
        const arr = Array.isArray(parsed) ? parsed : [parsed];
        return arr
          .slice(0, expectedCount)
          .map(q => this.validateAndFixQuestion(q))
          .filter((q): q is CodingQuestion => q !== null);
      } else if (objectStart !== -1) {
        // Parse as single object or object with questions array
        const objectEnd = jsonStr.lastIndexOf('}');
        if (objectEnd !== -1) {
          jsonStr = jsonStr.slice(objectStart, objectEnd + 1);
        } else {
          // Object not closed - try to repair
          jsonStr = jsonStr.slice(objectStart);
          jsonStr = this.repairTruncatedJson(jsonStr, 'object');
        }
        const parsed = JSON.parse(jsonStr);

        // Check if it's a wrapper with a questions array
        if (parsed.questions && Array.isArray(parsed.questions)) {
          return parsed.questions
            .slice(0, expectedCount)
            .map((q: Record<string, unknown>) => this.validateAndFixQuestion(q))
            .filter((q: CodingQuestion | null): q is CodingQuestion => q !== null);
        }

        const question = this.validateAndFixQuestion(parsed);
        return question ? [question] : [];
      }

      logger.error(`${this.name}: Could not find JSON in response`);
      return [];
    } catch (error) {
      // If JSON parsing fails, try to extract partial questions
      logger.warn(`${this.name}: JSON parse failed, attempting partial extraction`);
      const partialQuestions = this.extractPartialQuestions(content, expectedCount);
      if (partialQuestions.length > 0) {
        logger.info(`${this.name}: Extracted ${partialQuestions.length} partial questions`);
        return partialQuestions;
      }
      logger.error(`${this.name}: Failed to parse questions from LLM response:`, error);
      return [];
    }
  }

  /**
   * Repair truncated JSON by closing unclosed brackets/braces
   */
  private repairTruncatedJson(jsonStr: string, type: 'array' | 'object'): string {
    logger.warn(`${this.name}: Attempting to repair truncated JSON (${type})`);
    
    // Count open/close brackets
    let openBraces = 0;
    let openBrackets = 0;
    let openStrings = false;
    let escaped = false;

    for (let i = 0; i < jsonStr.length; i++) {
      const char = jsonStr[i];
      
      if (escaped) {
        escaped = false;
        continue;
      }
      
      if (char === '\\') {
        escaped = true;
        continue;
      }

      if (char === '"' && !escaped) {
        openStrings = !openStrings;
        continue;
      }

      if (openStrings) continue;

      if (char === '{') openBraces++;
      if (char === '}') openBraces--;
      if (char === '[') openBrackets++;
      if (char === ']') openBrackets--;
    }

    // If we're in a string, close it first
    if (openStrings) {
      // Find last clean point (complete object) and truncate there
      const lastCompleteObject = jsonStr.lastIndexOf('},');
      if (lastCompleteObject !== -1) {
        jsonStr = jsonStr.substring(0, lastCompleteObject + 1);
        // Recount
        openBraces = (jsonStr.match(/{/g) || []).length - (jsonStr.match(/}/g) || []).length;
        openBrackets = (jsonStr.match(/\[/g) || []).length - (jsonStr.match(/]/g) || []).length;
      } else {
        jsonStr += '"';  // Close the string
      }
    }

    // Close any open braces/brackets
    while (openBraces > 0) {
      jsonStr += '}';
      openBraces--;
    }
    while (openBrackets > 0) {
      jsonStr += ']';
      openBrackets--;
    }

    return jsonStr;
  }

  /**
   * Extract individual complete question objects from partially valid JSON
   */
  private extractPartialQuestions(content: string, expectedCount: number): CodingQuestion[] {
    const questions: CodingQuestion[] = [];
    
    // Try to find complete question objects using regex patterns
    // Look for objects with "title" and "content" fields
    const questionPattern = /\{[^{}]*"title"\s*:\s*"[^"]+[^{}]*"content"\s*:\s*"[^{}]*\}/gs;
    
    // Alternative: split by obvious boundaries and try each chunk
    const chunks = content.split(/(?<=\})\s*,\s*(?=\{)/);
    
    for (const chunk of chunks) {
      try {
        let jsonChunk = chunk.trim();
        
        // Ensure it starts with { and ends with }
        if (!jsonChunk.startsWith('{')) {
          const start = jsonChunk.indexOf('{');
          if (start !== -1) jsonChunk = jsonChunk.slice(start);
          else continue;
        }
        
        // Try to close the chunk if needed
        const openBraces = (jsonChunk.match(/{/g) || []).length;
        const closeBraces = (jsonChunk.match(/}/g) || []).length;
        
        if (openBraces > closeBraces) {
          // Check if ending string is incomplete
          if (jsonChunk.match(/"[^"]*$/)) {
            jsonChunk += '"';
          }
          // Add missing braces
          for (let i = 0; i < openBraces - closeBraces; i++) {
            jsonChunk += '}';
          }
        }
        
        const parsed = JSON.parse(jsonChunk);
        const question = this.validateAndFixQuestion(parsed);
        if (question) {
          questions.push(question);
          if (questions.length >= expectedCount) break;
        }
      } catch {
        // Skip this chunk
        continue;
      }
    }
    
    return questions;
  }

  /**
   * Validate and fix a question object
   */
  private validateAndFixQuestion(raw: Record<string, unknown>): CodingQuestion | null {
    // Ensure required fields exist
    if (!raw.title || !raw.content || !raw.difficulty) {
      logger.warn(`${this.name}: Question missing required fields`);
      return null;
    }

    // Add defaults for missing fields
    const fixed = {
      question_id: raw.question_id || `cq-${uuidv4().slice(0, 8)}`,
      title: raw.title || 'Untitled Problem',
      difficulty: raw.difficulty || 'Medium',
      slug: raw.slug || (raw.title as string).toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, ''),
      topic_tags: raw.topic_tags || [],
      content: raw.content || '',
      constraints: raw.constraints || [],
      testCases: Array.isArray(raw.testCases) ? raw.testCases : [],
      starterCode: raw.starterCode || { c: '', cpp: '', java: '', javascript: '', python: '' },
      solutionCode: raw.solutionCode || { c: '', cpp: '', java: '', javascript: '', python: '' },
      inputFormat: raw.inputFormat || '',
      outputFormat: raw.outputFormat || '',
    };

    // Ensure testCases have IDs
    fixed.testCases = fixed.testCases.map((tc: Record<string, unknown>, i: number) => ({
      ...tc,
      id: tc.id ?? i + 1,
    }));

    const result = CodingQuestionSchema.safeParse(fixed);
    if (result.success) return result.data;

    logger.warn(`${this.name}: Question validation failed:`, result.error.issues.slice(0, 3));
    // Return the fixed object even if not fully valid
    return fixed as unknown as CodingQuestion;
  }

  /**
   * Create question record in DB
   */
  private async createQuestionRecord(
    generationId: string,
    requestId: string,
    questionId: string,
    question: CodingQuestion,
    order: number
  ): Promise<void> {
    await CodingQuestionModel.create({
      generationId,
      requestId,
      questionId,
      status: 'reviewing',
      currentVersion: 1,
      question_id: question.question_id,
      title: question.title,
      difficulty: question.difficulty,
      slug: question.slug,
      topic_tags: question.topic_tags,
      content: question.content,
      constraints: question.constraints,
      testCases: question.testCases,
      starterCode: question.starterCode,
      solutionCode: question.solutionCode,
      inputFormat: question.inputFormat,
      outputFormat: question.outputFormat,
      order,
      evaluationHistory: [],
    });
  }

  /**
   * Publish CODING_QUESTION_GENERATED to judge queue
   */
  private async publishToJudge(
    requestId: string,
    generationId: string,
    questionId: string,
    question: CodingQuestion,
    jdRequirements: JDRequirements,
    researchData: CodingResearchData,
    attemptNumber: number,
    previousFeedback?: CodingJudgeFeedback
  ): Promise<void> {
    const queueUrl = config.codingQueue.codingJudgeQueueUrl;
    if (!queueUrl) {
      throw new Error('Coding judge queue URL not configured');
    }

    const message = createCodingQuestionGenerated(
      requestId,
      generationId,
      questionId,
      question,
      jdRequirements,
      researchData,
      attemptNumber,
      previousFeedback
    );

    const queue = getQueueProvider();
    await queue.sendMessage(queueUrl, message as unknown as Record<string, unknown>);
    logger.debug(`${this.name}: Published question ${questionId} to judge queue (attempt ${attemptNumber})`);
  }

  /**
   * Update tracking with total question count
   */
  private async updateTrackingCount(requestId: string, total: number): Promise<void> {
    try {
      await RequestTracking.findOneAndUpdate(
        { requestId },
        {
          $set: {
            totalQuestions: total,
            'stages.generation.totalExpected': total,
            'stages.generation.generated': total,
            'stages.generation.sentToJudge': total,
            'stages.generation.status': 'completed',
            'stages.review.status': 'in_progress',
            'stages.review.startedAt': new Date(),
          }
        }
      );
    } catch (error) {
      logger.warn(`${this.name}: Failed to update tracking count`, error);
    }
  }

  /**
   * Check if all questions are done and mark generation complete
   */
  private async checkAndMarkComplete(requestId: string): Promise<void> {
    try {
      const tracking = await RequestTracking.findOne({ requestId });
      if (tracking && tracking.approvedQuestions + tracking.stuckQuestions >= tracking.totalQuestions && tracking.totalQuestions > 0) {
        await RequestTracking.findOneAndUpdate(
          { requestId },
          { $set: { status: 'partial', 'stages.review.status': 'completed', 'stages.review.completedAt': new Date() } }
        );
        if (tracking.generationId) {
          const { Generation } = await import('../../models');
          await Generation.findByIdAndUpdate(tracking.generationId, { status: 'completed', progress: 100 });
        }
      }
    } catch (error) {
      logger.warn(`${this.name}: Failed to check completion`, error);
    }
  }
}

let codingQuestionGenerationAgentInstance: CodingQuestionGenerationAgent | null = null;

export function getCodingQuestionGenerationAgent(): CodingQuestionGenerationAgent {
  if (!codingQuestionGenerationAgentInstance) {
    codingQuestionGenerationAgentInstance = new CodingQuestionGenerationAgent();
  }
  return codingQuestionGenerationAgentInstance;
}

export default CodingQuestionGenerationAgent;
