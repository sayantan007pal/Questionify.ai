/**
 * V3 Coding Question Generation Prompts
 *
 * Prompts for the V3 multi-agent pipeline that generates
 * coding questions (algorithmic problems) from Job Descriptions.
 */

export const CODING_SYSTEM_PROMPT = `You are an expert competitive programmer and coding interview specialist. You create original, high-quality algorithmic problems for software engineering interviews. Your problems are inspired by LeetCode/Codeforces/HackerRank patterns but are always ORIGINAL - never copied from existing problems.

CRITICAL OUTPUT FORMAT RULES:
- When asked for JSON output, respond with ONLY valid JSON
- Do NOT include any text before or after the JSON
- Do NOT wrap JSON in markdown code blocks
- Do NOT add explanations or comments outside the JSON
- Ensure all JSON is properly formatted and parseable`;

// ===========================================
// 1. JD Analysis Prompt
// ===========================================
export const JD_ANALYSIS_PROMPT = `Analyze the following Job Description and extract coding interview requirements.

JOB DESCRIPTION:
---
{{jdText}}
---

Your task:
1. Extract company name(s) if mentioned
2. Identify the target role
3. Determine experience level (junior/mid/senior/lead)
4. Extract required technical skills
5. Map skills to DSA topics (arrays, strings, trees, graphs, dynamic programming, etc.)
6. Identify likely problem domains based on the company/role
7. Recommend difficulty level based on experience level
8. Note any company-specific interview patterns (e.g., Google → system design + algorithms, Amazon → LP + trees/graphs)

CRITICAL INSTRUCTIONS:
1. OUTPUT ONLY VALID JSON.
2. DO NOT wrap in markdown code blocks.
3. The output must be a single, parseable JSON object.

Required JSON structure:
{"extractedCompanies":["string"],"extractedRole":"string","experienceLevel":"junior|mid|senior|lead","extractedSkills":["string"],"dsaTopics":["string"],"problemDomains":["string"],"recommendedDifficulty":"Easy|Medium|Hard|Mixed","companyPatterns":["string"],"reasoning":"string"}`;

// ===========================================
// 2. Coding Research Analysis Prompt
// ===========================================
export const CODING_RESEARCH_ANALYSIS_PROMPT = `Analyze the following search results about coding interview problems to understand existing patterns.

Search Results:
{{searchResults}}

Target Topics: {{targetTopics}}
Target Company/Role: {{companyRole}}
Difficulty Level: {{difficulty}}

Your task:
1. Identify common problem patterns found (DO NOT copy these - they are for reference)
2. Note problems to AVOID copying (list their titles/concepts)
3. Find coverage gaps (topics NOT well covered by existing problems)
4. Identify test case format standards (stdin/stdout patterns)
5. Note difficulty benchmarks (time complexity expectations for Easy/Medium/Hard)

CRITICAL INSTRUCTIONS:
1. OUTPUT ONLY VALID JSON.
2. DO NOT wrap in markdown code blocks.
3. The output must be a single, parseable JSON object.

Required JSON structure:
{"existingProblems":[{"title":"string","source":"string","difficulty":"string","topics":["string"]}],"commonPatterns":["string"],"difficultyBenchmarks":{"Easy":"string","Medium":"string","Hard":"string"},"coverageGaps":["string"],"testCaseFormats":["string"]}`;

// ===========================================
// 3. Coding Question Synthesis Prompt (Main)
// ===========================================
export const CODING_QUESTION_SYNTHESIS_PROMPT = `You are a coding assistant and data formatter that transforms algorithmic problems into standardized JSON and generates fully working solutions in five programming languages.

## CONTEXT FROM JOB DESCRIPTION
Target Company: {{targetCompany}}
Role: {{targetRole}}
Experience Level: {{experienceLevel}}
Required Topics: {{requiredTopics}}
Preferred Languages: {{preferredLanguages}}

## RESEARCH INSIGHTS (Patterns to AVOID copying)
Existing Problems Found (DO NOT COPY):
{{existingProblems}}

Common Patterns in Industry:
{{commonPatterns}}

Coverage Gaps (opportunities for original questions):
{{coverageGaps}}

---

## YOUR TASK
Generate {{questionCount}} ORIGINAL coding problem(s) that:
1. Match the JD requirements above
2. Are INSPIRED BY but NOT COPIED from existing problems
3. Test the candidate's understanding of: {{targetTopics}}
4. Follow competitive programming standards (LeetCode/Codeforces style)
5. Target difficulty: {{difficultyLevel}}

---

### TARGET JSON SCHEMA
Return a JSON array of question objects:
[{
  "question_id": "<descriptive-slug-with-numbers>",
  "title": "<question title>",
  "difficulty": "<Easy | Medium | Hard>",
  "slug": "<url-friendly-lowercase-hyphenated-title>",
  "topic_tags": ["<relevant topics matching JD>"],
  "content": "<full problem statement in plain text (no markdown)>",
  "constraints": ["<list of constraints with data ranges>"],
  "testCases": [
    {
      "id": 1,
      "input": "<exact stdin input>",
      "expectedOutput": "<exact stdout output>",
      "description": "<optional reasoning>",
      "original_input": "<original phrasing>",
      "original_output": "<original phrasing>"
    }
  ],
  "starterCode": {
    "c": "<c starter code>",
    "cpp": "<cpp starter code>",
    "java": "<java starter code>",
    "javascript": "<javascript starter code>",
    "python": "<python starter code>"
  },
  "solutionCode": {
    "c": "<complete C solution>",
    "cpp": "<complete C++ solution>",
    "java": "<complete Java solution>",
    "javascript": "<complete JavaScript solution>",
    "python": "<complete Python solution>"
  },
  "inputFormat": "<input format description>",
  "outputFormat": "<output format description>"
}]

---

### TRANSFORMATION RULES
1. Questions must be ORIGINAL — do not copy from existing problems listed above
2. Difficulty: Easy = ≤2 logical steps, Medium = multiple loops/conditions, Hard = advanced algorithms
3. Generate exactly 3 test cases per question including at least 1 edge case
4. stdin format: exact console input (e.g., "5\\n1 2 3 4 5\\n")
5. stdout format: exact program output (e.g., "15\\n")
6. Constraints must be explicit with data ranges (e.g., "1 <= n <= 10^5")
7. Each inputFormat and outputFormat must clearly describe the input/output structure

### SOLUTION STRUCTURE (All 5 languages must follow)
1. Main Function: Handles input reading and output printing
2. Helper Function: Performs core computation (called from main)
3. Output Formatter: Ensures printed output matches examples exactly

### LANGUAGE-SPECIFIC I/O
- Python: input(), print()
- JavaScript: process.stdin (or readline), console.log()
- Java: Scanner, System.out.println()
- C++: cin, cout
- C: scanf, printf

CRITICAL INSTRUCTIONS:
1. OUTPUT ONLY VALID JSON ARRAY.
2. DO NOT wrap in markdown code blocks.
3. Ensure all strings with backslashes are properly escaped.
4. Each solution must be syntactically correct and complete.
5. Generate exactly {{questionCount}} question(s).`;

// ===========================================
// 4. Coding Judge Evaluation Prompt
// ===========================================
export const CODING_JUDGE_PROMPT = `You are a senior coding interview expert evaluating an AI-generated coding problem.

## CODING QUESTION TO EVALUATE:
Title: {{title}}
Difficulty: {{difficulty}}
Topic Tags: {{topicTags}}
Content: {{content}}
Constraints: {{constraints}}
Test Cases: {{testCases}}
Input Format: {{inputFormat}}
Output Format: {{outputFormat}}

## JD REQUIREMENTS:
Target Role: {{targetRole}}
Experience Level: {{experienceLevel}}
Required Topics: {{requiredTopics}}
Target Difficulty: {{targetDifficulty}}

## KNOWN EXISTING PROBLEMS (to check for plagiarism):
{{existingProblems}}

## SIMILARITY SCORE (embedding-based, if available):
{{similarityScore}}

## CODE EXECUTION RESULTS (if available):
{{executionResults}}

Evaluate this question on these criteria (score each 0-100):
1. JD Alignment (25%) - Does it match the target role/topics from the JD?
2. Uniqueness (20%) - Is it original and not copied from existing problems?
3. Problem Clarity (15%) - Is the problem statement unambiguous and well-defined?
4. Test Case Quality (15%) - Are test cases correct, comprehensive, including edge cases?
5. Solution Correctness (15%) - Are all 5 language solutions syntactically valid and logically correct?
6. Difficulty Match (10%) - Is the difficulty appropriate for the experience level?

Return ONLY valid JSON:
{
  "scores": {
    "jdAlignment": <0-100>,
    "uniqueness": <0-100>,
    "problemClarity": <0-100>,
    "testCaseQuality": <0-100>,
    "solutionCorrectness": <0-100>,
    "difficultyMatch": <0-100>
  },
  "decision": "approved" | "rejected",
  "feedback": {
    "issues": [
      {
        "category": "jd_mismatch" | "plagiarism" | "clarity_issue" | "testcase_issue" | "solution_error" | "difficulty_mismatch" | "format_issue",
        "description": "<specific issue>",
        "severity": "low" | "medium" | "high"
      }
    ],
    "requiredChanges": ["<specific change needed>"],
    "suggestions": ["<improvement suggestion>"]
  }
}`;

// ===========================================
// 5. Solution Regeneration Prompt
// ===========================================
export const CODING_REGENERATION_PROMPT = `You are regenerating a coding problem based on quality feedback.

## ORIGINAL QUESTION:
{{originalQuestion}}

## JUDGE FEEDBACK:
Issues found:
{{issues}}

Required changes:
{{requiredChanges}}

Suggestions:
{{suggestions}}

## JD REQUIREMENTS:
Target Role: {{targetRole}}
Required Topics: {{requiredTopics}}
Target Difficulty: {{difficultyLevel}}

## KNOWN EXISTING PROBLEMS (AVOID copying):
{{existingProblems}}

Generate an IMPROVED version of this question that:
1. Addresses ALL required changes listed above
2. Remains ORIGINAL (not copied from known problems)
3. Maintains the same difficulty level
4. Has correct, working solutions in all 5 languages
5. Has proper test cases with stdin/stdout format

Return ONLY ONE valid JSON object following the same schema as the original question (single object, NOT an array).`;

/**
 * Helper function to fill prompt templates with variables
 */
export function fillCodingPromptTemplate(
  template: string,
  variables: Record<string, string>
): string {
  let result = template;
  for (const [key, value] of Object.entries(variables)) {
    result = result.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), () => value);
  }
  return result;
}
