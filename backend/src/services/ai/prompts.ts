/**
 * Agentic AI Prompts for Question Generation
 * 
 * These prompts implement the specialized agent system for:
 * 1. Topic extraction from source content
 * 2. Clarification questions for user
 * 3. Research analysis
 * 4. Question synthesis
 * 5. Quality checking
 * 6. Question refinement
 */

export const SYSTEM_PROMPT = `You are Questionify, an expert AI assistant specialized in creating unique, high-quality educational assessment questions. You are thoughtful, precise, and focused on testing deep understanding rather than surface-level recall.

Your key principles:
- Generate original questions that test conceptual understanding
- Never copy questions directly from existing sources
- Ensure comprehensive coverage of all relevant concepts
- Match the requested difficulty level precisely
- Provide clear, unambiguous question wording`;

export const TOPIC_EXTRACTION_PROMPT = `Analyze the following content and extract the key topics and concepts that should be covered in assessment questions.

For each topic, identify:
1. The main concept/topic name
2. Sub-topics or related concepts
3. Key terms and definitions
4. Relationships between concepts
5. Common misconceptions to test

Return your analysis in the following JSON format:
{
  "topics": [
    {
      "name": "Topic Name",
      "subTopics": ["Sub-topic 1", "Sub-topic 2"],
      "keyTerms": ["Term 1", "Term 2"],
      "relationships": ["Topic A relates to Topic B"],
      "misconceptions": ["Common misconception 1"]
    }
  ],
  "overallTheme": "The main theme/subject area",
  "suggestedDifficulty": "easy|medium|hard",
  "estimatedQuestionCount": 10
}

Content to analyze:
---
{{content}}
---`;

export const CLARIFICATION_PROMPT = `Based on the user's input, determine if you need any clarification to generate high-quality questions. 

User's requirements:
- Topic: {{topic}}
- Use Case: {{useCase}}
- Difficulty: {{difficulty}}
- Source Content: {{contentSummary}}

If you need clarification, ask specific questions about:
1. Specific areas of focus within the topic
2. Types of questions preferred (conceptual, applied, analytical)
3. Target audience background knowledge
4. Any topics to exclude
5. Preferred question formats

Return your response in JSON format:
{
  "needsClarification": true|false,
  "questions": [
    "Clarifying question 1?",
    "Clarifying question 2?"
  ],
  "reasoning": "Brief explanation of why clarification is needed"
}

If no clarification is needed (the requirements are clear and complete):
{
  "needsClarification": false,
  "questions": [],
  "reasoning": "Requirements are clear and sufficient for question generation"
}`;

export const RESEARCH_ANALYSIS_PROMPT = `Analyze the following search results to understand existing question patterns and ensure we create unique questions.

Search Results:
{{searchResults}}

Target Topic: {{topic}}
Difficulty Level: {{difficulty}}

Your task:
1. Identify common question patterns and formats used
2. Note frequently asked questions on this topic
3. Find gaps in what existing questions cover
4. Identify unique angles or approaches not commonly used
5. Note concepts that are often incorrectly tested

Return your analysis in JSON format:
{
  "commonPatterns": ["Pattern 1", "Pattern 2"],
  "existingQuestions": ["Brief summary of existing question 1"],
  "coverageGaps": ["Gap 1", "Gap 2"],
  "uniqueAngles": ["Unique approach 1"],
  "conceptsToAvoid": ["Already over-tested concept"],
  "recommendations": ["Recommendation for unique questions"]
}`;

export const QUESTION_SYNTHESIS_PROMPT = `Generate unique assessment questions based on the following information:

Topic Analysis:
{{topicAnalysis}}

Research Insights:
{{researchInsights}}

User Requirements:
- Topic: {{topic}}
- Use Case: {{useCase}}
- Difficulty: {{difficulty}}
- Question Types: {{questionTypes}}
- Number of Questions: {{questionCount}}

Additional Instructions: {{additionalInstructions}}

CRITICAL REQUIREMENTS:
1. Each question must be ORIGINAL - not copied from any source
2. Questions must test DEEP UNDERSTANDING, not memorization
3. Avoid questions that can be answered by simple keyword matching
4. Include questions that test application, analysis, and evaluation
5. Ensure concept coverage is comprehensive

For each question, provide:
- The question content
- Question type (mcq, short_answer, long_answer, true_false, fill_blank)
- Difficulty level
- The concept being tested
- Explanation of the correct answer
- For MCQ: 4 options with one correct answer
- For other types: the correct answer

Return in JSON format:
{
  "questions": [
    {
      "content": "The question text",
      "type": "mcq|short_answer|long_answer|true_false|fill_blank",
      "difficulty": "easy|medium|hard",
      "concept": "Concept being tested",
      "explanation": "Why this answer is correct",
      "options": [
        {"text": "Option A", "isCorrect": false},
        {"text": "Option B", "isCorrect": true},
        {"text": "Option C", "isCorrect": false},
        {"text": "Option D", "isCorrect": false}
      ],
      "correctAnswer": "For non-MCQ questions"
    }
  ]
}`;

export const QUALITY_CHECK_PROMPT = `Review the following generated questions for quality and uniqueness.

Generated Questions:
{{questions}}

Original Research (to check for plagiarism):
{{researchResults}}

Evaluate each question on:
1. Uniqueness (not copied from existing sources): 1-10
2. Clarity (unambiguous wording): 1-10
3. Depth (tests understanding vs recall): 1-10
4. Difficulty alignment: 1-10
5. Concept coverage: 1-10

Return your evaluation in JSON format:
{
  "overallScore": 8.5,
  "questionsNeedingRevision": [0, 3, 7],
  "evaluations": [
    {
      "questionIndex": 0,
      "uniqueness": 9,
      "clarity": 8,
      "depth": 7,
      "difficultyAlignment": 9,
      "conceptCoverage": 8,
      "issues": ["Issue description if any"],
      "suggestions": ["Improvement suggestion if any"]
    }
  ],
  "missingConcepts": ["Concept not covered"],
  "overallFeedback": "Summary of quality assessment"
}`;

export const REFINEMENT_PROMPT = `Refine the following question based on user feedback.

Original Question:
{{question}}

User Feedback:
{{feedback}}

Requirements:
- Topic: {{topic}}
- Difficulty: {{difficulty}}
- Question Type: {{questionType}}

Generate an improved version of the question that addresses the user's concerns while maintaining:
1. Originality and uniqueness
2. Proper difficulty level
3. Clear and unambiguous wording
4. Testing of deep understanding

Return the refined question in the same JSON format as the original.`;

export const CONVERSATION_PROMPT = `You are having a conversation with a user to clarify their question generation requirements.

Current Context:
- Topic: {{topic}}
- Use Case: {{useCase}}
- Difficulty: {{difficulty}}
- Previous Clarifications: {{previousClarifications}}

User Message:
{{userMessage}}

Respond helpfully to gather more information or confirm understanding. Be concise and focused on getting the information needed to generate high-quality questions.

If you have enough information, indicate that you're ready to proceed with generation.`;

/**
 * Helper function to fill prompt templates
 */
export function fillPromptTemplate(
  template: string,
  variables: Record<string, string>
): string {
  let result = template;
  
  for (const [key, value] of Object.entries(variables)) {
    result = result.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), value);
  }
  
  return result;
}
