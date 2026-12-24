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
- Ensure all JSON is properly formatted and parseable

CRITICAL STRING ESCAPING RULES:
- All backslashes must be escaped as \\\\
- All newlines in strings must be escaped as \\n
- All tabs in strings must be escaped as \\t  
- All double quotes in strings must be escaped as \\"
- All carriage returns must be escaped as \\r
- Code strings (starterCode, solutionCode) MUST have all special characters properly escaped
- Example stdin: "5\\n1 2 3 4 5\\n" (not "5\n1 2 3 4 5\n")`;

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
8. Note any company-specific interview patterns (e.g., Google -> system design + algorithms, Amazon -> LP + trees/graphs)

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
// 3. Coding Question Synthesis Prompt (Batch - legacy)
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
    "c": "<complete C program: int main() reads stdin and prints the answer>",
    "cpp": "<complete C++ program: int main() reads stdin and prints the answer>",
    "java": "<complete Java program: public class Main whose main() reads stdin and prints the answer>",
    "javascript": "<complete JavaScript program that reads stdin and prints the answer>",
    "python": "<complete Python program that reads stdin and prints the answer>"
  },
  "inputFormat": "<input format description>",
  "outputFormat": "<output format description>"
}]

---

### TRANSFORMATION RULES
1. Questions must be ORIGINAL - do not copy from existing problems listed above
2. Difficulty: Easy = <=2 logical steps, Medium = multiple loops/conditions, Hard = advanced algorithms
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
1. OUTPUT ONLY VALID JSON ARRAY - no text before or after.
2. DO NOT wrap in markdown code blocks (no triple-backtick markers).
3. ESCAPE ALL SPECIAL CHARACTERS in code strings properly for JSON.
4. Code in solutionCode/starterCode must have proper JSON string escaping.
5. Each solution must be syntactically correct and complete.
6. Generate exactly {{questionCount}} question(s).
7. Validate your JSON output is parseable before responding.`;

// ===========================================
// 3b. Single Coding Question Prompt (Preferred - one at a time for reliability)
// ===========================================
// Output format for one question: used when generating and when regenerating, so both return the same fields
const SINGLE_QUESTION_FORMAT = `### TARGET JSON SCHEMA
Return a SINGLE JSON object (not an array):
{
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
    "c": "<complete C program: int main() reads stdin and prints the answer>",
    "cpp": "<complete C++ program: int main() reads stdin and prints the answer>",
    "java": "<complete Java program: public class Main whose main() reads stdin and prints the answer>",
    "javascript": "<complete JavaScript program that reads stdin and prints the answer>",
    "python": "<complete Python program that reads stdin and prints the answer>"
  },
  "inputFormat": "<input format description>",
  "outputFormat": "<output format description>"
}

---

### TRANSFORMATION RULES
1. The question MUST be ORIGINAL - do not copy from existing problems
2. Difficulty: Easy = <=2 logical steps, Medium = multiple loops/conditions, Hard = advanced algorithms
3. Generate exactly 3 test cases including at least 1 edge case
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
1. OUTPUT ONLY VALID JSON OBJECT (not an array) - no text before or after.
2. DO NOT wrap in markdown code blocks (no triple-backtick markers).
3. ESCAPE ALL SPECIAL CHARACTERS in code strings properly for JSON.
4. Code in solutionCode/starterCode must have proper JSON string escaping.
5. Each solution must be syntactically correct and complete.
6. Generate exactly 1 question.
7. Validate your JSON output is parseable before responding.`;

export const CODING_SINGLE_QUESTION_PROMPT = `You are a coding assistant that generates exactly ONE original algorithmic problem with working solutions in five programming languages.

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

## ALREADY GENERATED QUESTIONS (DO NOT DUPLICATE)
{{alreadyGenerated}}

---

## YOUR TASK
Generate exactly 1 ORIGINAL coding problem that:
1. Matches the JD requirements above
2. Is INSPIRED BY but NOT COPIED from existing problems
3. Tests the candidate's understanding of: {{targetTopics}}
4. Follows competitive programming standards (LeetCode/Codeforces style)
5. Target difficulty: {{difficultyLevel}}
6. MUST BE DIFFERENT from already generated questions (different topic/approach)
7. This is question {{questionNumber}} of {{totalQuestions}} - ensure topic diversity

---

${SINGLE_QUESTION_FORMAT}`;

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
export const CODING_REGENERATION_PROMPT = `You are regenerating a coding problem based on quality feedback from an automated judge.

## ORIGINAL QUESTION:
{{originalQuestion}}

## JUDGE SCORE BREAKDOWN:
{{scoreBreakdown}}

**PRIORITY AREAS TO FIX (lowest scores):** {{priorityAreas}}

## DETAILED FEEDBACK:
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

## CRITICAL INSTRUCTIONS:
1. REPAIR the original question, do not start over: copy every solution, test case and text that no issue mentions exactly as it is. Then focus on the PRIORITY AREAS listed above - these are the lowest scoring dimensions
2. If a solution failed: fix that solution. If several languages give the same output and only the expected output differs, work the test out by hand: the expected output is probably the wrong part
3. If "Test Case Quality" is low: Add comprehensive test cases with edge cases (empty input, single element, large values, etc.)
4. If "Problem Clarity" is low: Rewrite the problem statement clearly with unambiguous input/output formats
5. Address ALL required changes listed in the feedback
6. Remain ORIGINAL (do not copy from known problems)
7. Maintain the specified difficulty level

Generate an IMPROVED version of this question: a complete question with all its fields, not only the parts you changed.

---

${SINGLE_QUESTION_FORMAT}`;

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
