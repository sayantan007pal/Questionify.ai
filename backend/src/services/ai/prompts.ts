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
- Provide clear, unambiguous question wording

CRITICAL OUTPUT FORMAT RULES:
- When asked for JSON output, respond with ONLY valid JSON
- Do NOT include any text before or after the JSON
- Do NOT wrap JSON in markdown code blocks
- Do NOT add explanations, comments, or notes outside the JSON
- Ensure all JSON is properly formatted and parseable`;

export const TOPIC_EXTRACTION_PROMPT = `Analyze the following content and extract the key topics and concepts that should be covered in assessment questions.

For each topic, identify:
1. The main concept/topic name
2. Sub-topics or related concepts
3. Key terms and definitions
4. Relationships between concepts
5. Common misconceptions to test

Content to analyze:
---
{{content}}
---

CRITICAL INSTRUCTIONS:
1. OUTPUT ONLY VALID JSON.
2. DO NOT wrap in markdown code blocks like \`\`\`json.
3. DO NOT include any introductory or concluding text.
4. Ensure all keys and string values are properly double-quoted.
5. The output must be a single, parseable JSON object.
6. Be CONCISE. Limit lists (subTopics, keyTerms, etc.) to max 5 items.
7. Keep descriptions short.

Required JSON structure:
{"topics":[{"name":"string","subTopics":["string"],"keyTerms":["string"],"relationships":["string"],"misconceptions":["string"]}],"overallTheme":"string","suggestedDifficulty":"easy|medium|hard","estimatedQuestionCount":number}`;

export const CLARIFICATION_PROMPT = `Based on the user's input, determine if you ABSOLUTELY need any clarification to generate high-quality questions. 

User's requirements:
- Topic: {{topic}}
- Use Case: {{useCase}}
- Difficulty: {{difficulty}}
- Source Content Summary: {{contentSummary}}

CRITICAL: You should ONLY set needsClarification to true if:
1. The topic is completely missing or too vague to understand (e.g., just "science" with no context)
2. The source content is empty or makes no sense
3. There's a direct contradiction in requirements

You should set needsClarification to FALSE and proceed with generation if:
- You have a topic, use case, and difficulty level specified
- There is source content to analyze
- The requirements are reasonably clear (even if not perfectly specified)

Default to proceeding with generation. Users can always request regeneration with different parameters later.

If you truly need clarification, ask only 1-2 essential questions strictly strictly related to the TOPIC or SCOPE.
DO NOT ask about target audience, format, or general preferences unless they fundamentally define what subject matter to research.
DO NOT ask for the number of questions or question count (this is already defined).
Your goal is strictly to ensure the Research Agent searches for the correct information.

CRITICAL INSTRUCTIONS:
1. OUTPUT ONLY VALID JSON.
2. DO NOT wrap in markdown code blocks like \`\`\`json.
3. DO NOT include any introductory or concluding text.
4. Ensure all keys and string values are properly double-quoted.
5. The output must be a single, parseable JSON object.

Required JSON structure:
{"needsClarification":boolean,"questions":["string"],"reasoning":"string"}`;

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
6. For MCQ: provide exactly 4 options with one correct answer
7. For other types: provide the correctAnswer field

CRITICAL INSTRUCTIONS:
1. OUTPUT ONLY VALID JSON.
2. DO NOT wrap in markdown code blocks like \`\`\`json.
3. DO NOT include any introductory or concluding text.
4. Ensure all keys and string values are properly double-quoted.
5. The output must be a single, parseable JSON object.
6. Ensure each question fields are not excessively long to avoid token limits.
7. Strictly follow the JSON structure.

Your payload MUST be a single object with a "questions" key containing the array of questions.
Required JSON structure:
{"questions":[{"content":"string","type":"mcq|short_answer|long_answer|true_false|fill_blank","difficulty":"easy|medium|hard","concept":"string","explanation":"string","options":[{"text":"string","isCorrect":boolean}],"correctAnswer":"string"}]}`;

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

CRITICAL INSTRUCTIONS:
1. OUTPUT ONLY VALID JSON.
2. DO NOT wrap in markdown code blocks like \`\`\`json.
3. DO NOT include any introductory or concluding text.
4. Ensure all keys and string values are properly double-quoted.
5. The output must be a single, parseable JSON object.
6. Keep feedback concise and direct.

Required JSON structure:
{"overallScore":number,"questionsNeedingRevision":[number],"evaluations":[{"questionIndex":number,"uniqueness":number,"clarity":number,"depth":number,"difficultyAlignment":number,"conceptCoverage":number,"issues":["string"],"suggestions":["string"]}],"missingConcepts":["string"],"overallFeedback":"string"}`;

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

CRITICAL INSTRUCTIONS:
1. OUTPUT ONLY VALID JSON.
2. DO NOT wrap in markdown code blocks like \`\`\`json.
3. DO NOT include any introductory or concluding text.
4. Ensure all keys and string values are properly double-quoted.
5. The output must be a single, parseable JSON object.

Required JSON structure:
{"content":"string","type":"mcq|short_answer|long_answer|true_false|fill_blank","difficulty":"easy|medium|hard","concept":"string","explanation":"string","options":[{"text":"string","isCorrect":boolean}],"correctAnswer":"string"}`;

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
    result = result.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), () => value);
  }
  
  return result;
}
