import { BaseAgent, QueueMessage } from './IAgent';
import { getQueueProvider } from '../../providers/cloud';
import { getLLMProvider } from '../../providers/llm';
import config from '../../config';
import logger from '../../config/logger';
import { CodingQuestion as CodingQuestionModel, RequestTracking } from '../../models';
import { v4 as uuidv4 } from 'uuid';
import { extractJson } from '../../utils/jsonRepair';
import { NonRetryableError } from '../../utils/AppError';
import { checkRequestComplete, markRequestFailed, recordQuestionStuck } from './requestCompletion';
import {
  CodingResearchCompleteMessageSchema,
  CodingResearchCompleteMessage,
  CodingQuestionRejectedMessageSchema,
  CodingQuestionRejectedMessage,
  createCodingQuestionGenerated,
  JDRequirements,
  CodingResearchData,
  CodingJudgeFeedback,
  CodingJudgeScore,
  CodingQuestion,
} from '../../types/messageTypes';
import { CodingQuestionSchema, LanguageCode } from '../../types/codingQuestionTypes';
import {
  CODING_QUESTION_SYNTHESIS_PROMPT,
  CODING_SINGLE_QUESTION_PROMPT,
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
   * Handle research complete - generate questions ONE AT A TIME for reliability
   */
  private async handleResearchComplete(message: QueueMessage): Promise<void> {
    const validation = CodingResearchCompleteMessageSchema.safeParse(message.body);
    if (!validation.success) {
      logger.error(`${this.name}: Invalid CODING_RESEARCH_COMPLETE schema`, validation.error);
      throw new NonRetryableError('An internal error stopped this step. Please try again.');
    }

    const msg: CodingResearchCompleteMessage = validation.data;
    const { generationId, jdRequirements, researchData } = msg.payload;
    const totalQuestions = jdRequirements.questionsCount;

    logger.info(`${this.name}: Generating ${totalQuestions} coding questions for ${generationId} (one at a time)`);
    logger.info(`[TRACE] CodingQuestionGeneration questionsCount: ${totalQuestions}`);

    await this.updateTracking(msg.requestId, {
      totalQuestions,
      'stages.research.status': 'completed',
      'stages.generation.status': 'in_progress',
      'stages.generation.totalExpected': totalQuestions,
      'stages.review.status': 'in_progress',
      'stages.review.startedAt': new Date(),
    });

    // Track already generated question titles for diversity
    const alreadyGeneratedTitles: string[] = [];
    let successCount = 0;

    // Generate questions ONE AT A TIME
    for (let i = 0; i < totalQuestions; i++) {
      const questionNumber = i + 1;
      logger.info(`${this.name}: Generating question ${questionNumber}/${totalQuestions}`);

      try {
        // Generate single question
        const question = await this.generateSingleQuestion(
          jdRequirements,
          researchData,
          questionNumber,
          totalQuestions,
          alreadyGeneratedTitles
        );

        if (question) {
          const questionId = uuidv4();

          // Save to DB immediately
          await this.createQuestionRecord(generationId, msg.requestId, questionId, question, i);

          // Publish to judge queue immediately
          await this.publishToJudge(
            msg.requestId,
            generationId,
            questionId,
            question,
            jdRequirements,
            researchData,
            1
          );

          // Track for diversity in subsequent questions
          alreadyGeneratedTitles.push(question.title);
          successCount++;
          await this.updateTracking(msg.requestId, {
            'stages.generation.generated': successCount,
            'stages.generation.sentToJudge': successCount,
          });

          logger.info(`${this.name}: Question ${questionNumber} generated and sent to judge: ${question.title}`);
        } else {
          logger.warn(`${this.name}: Failed to generate question ${questionNumber}, skipping`);
        }
      } catch (error) {
        logger.error(`${this.name}: Error generating question ${questionNumber}:`, error);
        if (error instanceof NonRetryableError) {
          if (successCount === 0) throw error;
          break; // keep the questions we have
        }
        // Continue to next question - don't let one failure stop others
      }
    }

    logger.info(`${this.name}: Completed generation: ${successCount}/${totalQuestions} questions generated`);

    if (successCount === 0) {
      await markRequestFailed(msg.requestId, 'No coding questions could be generated. Please try again.');
      return;
    }

    await this.updateTracking(msg.requestId, {
      totalQuestions: successCount,
      'stages.generation.status': 'completed',
      'stages.generation.totalExpected': successCount,
    });
    // The judge may already have reviewed every question before the total was lowered.
    await checkRequestComplete(msg.requestId);
  }

  /**
   * Handle question rejected - regenerate with feedback
   */
  private async handleQuestionRejected(message: QueueMessage): Promise<void> {
    const validation = CodingQuestionRejectedMessageSchema.safeParse(message.body);
    if (!validation.success) {
      logger.error(`${this.name}: Invalid CODING_QUESTION_REJECTED schema`, validation.error);
      // It cannot be regenerated from a broken message: count it as stuck so the request still finishes
      const { requestId, questionId } = (message.body ?? {}) as { requestId?: string; questionId?: string };
      if (requestId && questionId) await recordQuestionStuck(requestId, questionId);
      return;
    }

    const msg: CodingQuestionRejectedMessage = validation.data;
    const { generationId, originalQuestion, feedback, judgeScore, jdRequirements, researchData } = msg.payload;
    const attemptNumber = msg.attemptNumber;
    const maxAttempts = config.codingAgents.maxRegenerationAttempts;

    logger.info(`${this.name}: Regenerating question ${msg.questionId} (attempt ${attemptNumber})`);

    if (attemptNumber > maxAttempts) {
      logger.warn(`${this.name}: Question ${msg.questionId} exceeded max attempts`);
      await CodingQuestionModel.findOneAndUpdate(
        { questionId: msg.questionId },
        { $set: { status: 'rejected' } }
      );
      await recordQuestionStuck(msg.requestId, msg.questionId);
      return;
    }

    // Update question status
    await CodingQuestionModel.findOneAndUpdate(
      { questionId: msg.questionId },
      { $set: { status: 'regenerating', currentVersion: attemptNumber } }
    );

    // Regenerate with feedback and score breakdown
    const regenerated = await this.regenerateWithFeedback(
      originalQuestion,
      feedback,
      judgeScore,
      jdRequirements,
      researchData
    );

    // Validate regenerated question has testCases
    if (!regenerated.testCases || regenerated.testCases.length === 0) {
      logger.error(`${this.name}: Regenerated question ${msg.questionId} has empty testCases after ${attemptNumber} attempts - marking as stuck`);
      await CodingQuestionModel.findOneAndUpdate(
        { questionId: msg.questionId },
        { $set: { status: 'stuck', currentVersion: attemptNumber } }
      );
      await recordQuestionStuck(msg.requestId, msg.questionId);
      return;
    }

    // Update question in DB
    await CodingQuestionModel.findOneAndUpdate(
      { questionId: msg.questionId },
      {
        $set: {
          title: regenerated.title,
          difficulty: regenerated.difficulty,
          topic_tags: regenerated.topic_tags,
          content: regenerated.content,
          testCases: regenerated.testCases,
          solutionCode: regenerated.solutionCode,
          starterCode: regenerated.starterCode,
          constraints: regenerated.constraints,
          inputFormat: regenerated.inputFormat,
          outputFormat: regenerated.outputFormat,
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
   * Generate a SINGLE coding question using LLM with retry logic
   */
  private async generateSingleQuestion(
    requirements: JDRequirements,
    researchData: CodingResearchData,
    questionNumber: number,
    totalQuestions: number,
    alreadyGeneratedTitles: string[]
  ): Promise<CodingQuestion | null> {
    const llm = getLLMProvider();
    const maxRetries = 3;

    const existingProblemsStr = researchData.existingProblems
      .slice(0, 10)
      .map(p => `- ${p.title} (${p.source})`)
      .join('\n');

    const alreadyGeneratedStr = alreadyGeneratedTitles.length > 0
      ? alreadyGeneratedTitles.map((t, i) => `${i + 1}. ${t}`).join('\n')
      : 'None yet (this is the first question)';

    const prompt = fillCodingPromptTemplate(CODING_SINGLE_QUESTION_PROMPT, {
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
      alreadyGenerated: alreadyGeneratedStr,
      questionNumber: String(questionNumber),
      totalQuestions: String(totalQuestions),
    });

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        // Adjust temperature on retries to get different outputs
        const temperature = 0.7 + (questionNumber * 0.05) + (attempt * 0.1);
        
        logger.debug(`${this.name}: Generating question ${questionNumber} (attempt ${attempt}/${maxRetries})`);
        
        const response = await llm.generateCompletion(prompt, CODING_SYSTEM_PROMPT, {
          maxTokens: 6000,
          temperature: Math.min(temperature, 1.0),
        });

        // Parse as single object using robust JSON extraction
        const questions = this.parseQuestionsFromResponse(response.content, 1, true);
        
        if (questions.length > 0 && questions[0]) {
          logger.info(`${this.name}: Successfully generated question ${questionNumber} on attempt ${attempt}`);
          return questions[0];
        }

        logger.warn(`${this.name}: JSON parsing returned no valid questions on attempt ${attempt}`);
        
        // Short delay before retry
        if (attempt < maxRetries) {
          await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
        }
      } catch (error) {
        logger.error(`${this.name}: LLM error on attempt ${attempt} for question ${questionNumber}:`, error);
        if (error instanceof NonRetryableError) throw error;
        
        if (attempt < maxRetries) {
          await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
        }
      }
    }

    logger.error(`${this.name}: Failed to generate question ${questionNumber} after ${maxRetries} attempts`);
    return null;
  }

  /**
   * Regenerate a question with judge feedback and score breakdown
   */
  private async regenerateWithFeedback(
    original: CodingQuestion,
    feedback: CodingJudgeFeedback,
    judgeScore: CodingJudgeScore,
    requirements: JDRequirements,
    researchData: CodingResearchData
  ): Promise<CodingQuestion> {
    const llm = getLLMProvider();

    const issuesStr = feedback.issues
      .map(i => `[${i.severity.toUpperCase()}] ${i.category}: ${i.description}`)
      .join('\n');

    // Build score breakdown to help LLM prioritize improvements
    const scoreBreakdown = [
      `Overall Score: ${judgeScore.overallScore}/100 (needs ≥75 to pass)`,
      `- JD Alignment: ${judgeScore.jdAlignment}/100`,
      `- Uniqueness: ${judgeScore.uniqueness}/100`,
      `- Problem Clarity: ${judgeScore.problemClarity}/100`,
      `- Test Case Quality: ${judgeScore.testCaseQuality}/100`,
      `- Solution Correctness: ${judgeScore.solutionCorrectness}/100`,
      `- Difficulty Match: ${judgeScore.difficultyMatch}/100`,
    ].join('\n');

    // Identify lowest scoring areas for prioritization
    const scores = [
      { name: 'Solution Correctness', score: judgeScore.solutionCorrectness },
      { name: 'Test Case Quality', score: judgeScore.testCaseQuality },
      { name: 'Problem Clarity', score: judgeScore.problemClarity },
      { name: 'JD Alignment', score: judgeScore.jdAlignment },
      { name: 'Difficulty Match', score: judgeScore.difficultyMatch },
      { name: 'Uniqueness', score: judgeScore.uniqueness },
    ];
    const priorityAreas = scores
      .filter(s => s.score < 70)
      .sort((a, b) => a.score - b.score)
      .slice(0, 3)
      .map(s => `${s.name} (${s.score}/100)`)
      .join(', ');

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
      scoreBreakdown,
      priorityAreas: priorityAreas || 'None - all areas above threshold',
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
   * Parse LLM response into CodingQuestion array using robust JSON extraction
   */
  private parseQuestionsFromResponse(
    content: string,
    expectedCount: number,
    isSingleObject = false
  ): CodingQuestion[] {
    // Use robust JSON extraction utility
    const parseResult = extractJson<unknown>(content);

    if (!parseResult.success || !parseResult.data) {
      logger.warn(`${this.name}: JSON extraction failed: ${parseResult.error}`);
      return [];
    }

    if (parseResult.repaired) {
      logger.info(`${this.name}: Successfully repaired and parsed JSON`);
    }

    const parsed = parseResult.data as Record<string, unknown>;

    // Handle array of questions
    if (Array.isArray(parsed)) {
      return parsed
        .slice(0, expectedCount)
        .map(q => this.validateAndFixQuestion(q as Record<string, unknown>))
        .filter((q): q is CodingQuestion => q !== null);
    }

    // Handle wrapper object with questions array
    if (parsed.questions && Array.isArray(parsed.questions)) {
      return (parsed.questions as Record<string, unknown>[])
        .slice(0, expectedCount)
        .map(q => this.validateAndFixQuestion(q))
        .filter((q): q is CodingQuestion => q !== null);
    }

    // Handle single question object
    const question = this.validateAndFixQuestion(parsed);
    return question ? [question] : [];
  }

  /**
   * Ensure all 5 required language fields exist in a language code object.
   * Handles partial objects returned by LLM (e.g., only python/java present).
   */
  private ensureAllLanguages(langCode: unknown): LanguageCode {
    const obj =
      typeof langCode === 'object' && langCode !== null
        ? (langCode as Record<string, unknown>)
        : {};
    return {
      c: typeof obj.c === 'string' ? obj.c : '',
      cpp: typeof obj.cpp === 'string' ? obj.cpp : '',
      java: typeof obj.java === 'string' ? obj.java : '',
      javascript: typeof obj.javascript === 'string' ? obj.javascript : '',
      python: typeof obj.python === 'string' ? obj.python : '',
    };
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
      starterCode: this.ensureAllLanguages(raw.starterCode),
      solutionCode: this.ensureAllLanguages(raw.solutionCode),
      inputFormat: raw.inputFormat || '',
      outputFormat: raw.outputFormat || '',
    };

    // Normalize testCases: fix snake_case → camelCase and ensure IDs
    fixed.testCases = fixed.testCases.map((tc: Record<string, unknown>, i: number) => ({
      id: tc.id ?? i + 1,
      input: tc.input ?? '',
      // Handle both camelCase and snake_case from LLM
      expectedOutput: tc.expectedOutput ?? tc.expected_output ?? '',
      description: tc.description ?? '',
      original_input: tc.original_input ?? tc.originalInput ?? '',
      original_output: tc.original_output ?? tc.originalOutput ?? '',
    }));

    // Reject questions with no test cases (required by CodingQuestionSchema.min(1))
    if (fixed.testCases.length === 0) {
      logger.warn(`${this.name}: Question missing testCases, rejecting`);
      return null;
    }

    // A question can only be judged if every test has an expected output and every language has a solution
    // C, C++ and Java only run as programs with a main(); a bare function fails to compile in Judge0
    const missingSolutions = Object.entries(fixed.solutionCode)
      .filter(([lang, code]) => !code.trim() || (['c', 'cpp', 'java'].includes(lang) && !/\bmain\s*\(/.test(code)))
      .map(([lang]) => lang);
    if (missingSolutions.length > 0 || fixed.testCases.some((tc) => !String(tc.expectedOutput).trim())) {
      logger.warn(
        `${this.name}: Question incomplete (missing solutions: ${missingSolutions.join(', ') || 'none'}, or a test without expected output), rejecting`
      );
      return null;
    }

    // Normalize constraints if it's a string (LLM sometimes returns concatenated string)
    if (typeof fixed.constraints === 'string') {
      fixed.constraints = (fixed.constraints as string).split(/[;,]/).map((c: string) => c.trim()).filter(Boolean);
    }

    const result = CodingQuestionSchema.safeParse(fixed);
    if (result.success) return result.data;

    logger.warn(`${this.name}: Question validation failed:`, result.error.issues.slice(0, 3));
    // Reject invalid questions to prevent downstream validation errors
    return null;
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

  /** Record progress for the UI; a failure here must not stop the generation */
  private async updateTracking(requestId: string, fields: Record<string, unknown>): Promise<void> {
    try {
      await RequestTracking.updateOne({ requestId }, { $set: fields });
    } catch (error) {
      logger.warn(`${this.name}: Failed to update tracking`, error);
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
