import { z } from 'zod';

// ===========================================
// Test Case Schema
// ===========================================
export const TestCaseSchema = z.object({
  id: z.number(),
  input: z.string(),
  expectedOutput: z.string(),
  description: z.string().optional(),
  original_input: z.string().optional(),
  original_output: z.string().optional(),
});

export type TestCase = z.infer<typeof TestCaseSchema>;

// ===========================================
// Language Code Schema (5 languages)
// ===========================================
export const LanguageCodeSchema = z.object({
  c: z.string(),
  cpp: z.string(),
  java: z.string(),
  javascript: z.string(),
  python: z.string(),
});

export type LanguageCode = z.infer<typeof LanguageCodeSchema>;

// ===========================================
// Coding Question Schema (full structure)
// ===========================================
export const CodingQuestionSchema = z.object({
  question_id: z.string(),
  title: z.string(),
  difficulty: z.enum(['Easy', 'Medium', 'Hard']),
  slug: z.string(),
  topic_tags: z.array(z.string()),
  content: z.string(),
  constraints: z.array(z.string()),
  testCases: z.array(TestCaseSchema).min(1),
  starterCode: LanguageCodeSchema,
  solutionCode: LanguageCodeSchema,
  inputFormat: z.string(),
  outputFormat: z.string(),
});

export type CodingQuestion = z.infer<typeof CodingQuestionSchema>;

// ===========================================
// JD Requirements Schema
// ===========================================
export const JDRequirementsSchema = z.object({
  companies: z.array(z.string()).default([]),
  targetRole: z.string(),
  experienceLevel: z.enum(['junior', 'mid', 'senior', 'lead']),
  requiredSkills: z.array(z.string()),
  preferredLanguages: z.array(z.string()).default([]),
  problemDomains: z.array(z.string()).default([]),
  difficultyLevel: z.enum(['Easy', 'Medium', 'Hard', 'auto']).default('auto'),
  questionsCount: z.number().min(1).max(15),
});

export type JDRequirements = z.infer<typeof JDRequirementsSchema>;

// ===========================================
// JD Analysis Result Schema
// ===========================================
export const JDAnalysisResultSchema = z.object({
  extractedCompanies: z.array(z.string()),
  extractedRole: z.string(),
  experienceLevel: z.enum(['junior', 'mid', 'senior', 'lead']),
  extractedSkills: z.array(z.string()),
  dsaTopics: z.array(z.string()),
  problemDomains: z.array(z.string()),
  recommendedDifficulty: z.enum(['Easy', 'Medium', 'Hard', 'Mixed']),
  companyPatterns: z.array(z.string()),
  reasoning: z.string(),
});

export type JDAnalysisResult = z.infer<typeof JDAnalysisResultSchema>;

// ===========================================
// Coding Research Data Schema
// ===========================================
export const CodingResearchDataSchema = z.object({
  existingProblems: z.array(z.object({
    title: z.string(),
    source: z.string(),
    difficulty: z.string().optional(),
    topics: z.array(z.string()).optional(),
  })),
  commonPatterns: z.array(z.string()),
  difficultyBenchmarks: z.record(z.string(), z.string()),
  coverageGaps: z.array(z.string()),
  testCaseFormats: z.array(z.string()),
  sources: z.array(z.object({
    title: z.string(),
    url: z.string(),
    snippet: z.string(),
  })),
  rawContent: z.string(),
});

export type CodingResearchData = z.infer<typeof CodingResearchDataSchema>;

// ===========================================
// Code Execution Result Schema
// ===========================================
export const CodeExecutionResultSchema = z.object({
  language: z.string(),
  status: z.enum([
    'accepted',
    'wrong_answer',
    'runtime_error',
    'compilation_error',
    'time_limit_exceeded',
    'skipped',
    'pending',
  ]),
  actualOutput: z.string().optional(),
  expectedOutput: z.string().optional(),
  error: z.string().optional(),
  executionTimeMs: z.number().optional(),
  testsRun: z.number().optional(),
  testsPassed: z.number().optional(),
});

export type CodeExecutionResult = z.infer<typeof CodeExecutionResultSchema>;

// ===========================================
// Coding Judge Score Schema
// ===========================================
export const CodingJudgeScoreSchema = z.object({
  jdAlignment: z.number().min(0).max(100),
  uniqueness: z.number().min(0).max(100),
  problemClarity: z.number().min(0).max(100),
  testCaseQuality: z.number().min(0).max(100),
  solutionCorrectness: z.number().min(0).max(100),
  difficultyMatch: z.number().min(0).max(100),
  overallScore: z.number().min(0).max(100),
});

export type CodingJudgeScore = z.infer<typeof CodingJudgeScoreSchema>;

// ===========================================
// Coding Judge Feedback Schema
// ===========================================
export const CodingJudgeFeedbackSchema = z.object({
  issues: z.array(z.object({
    category: z.enum([
      'jd_mismatch',
      'plagiarism',
      'clarity_issue',
      'testcase_issue',
      'solution_error',
      'difficulty_mismatch',
      'format_issue',
    ]).catch('format_issue'), // the model sometimes invents a label; keep the issue, not the label
    description: z.string(),
    severity: z.enum(['low', 'medium', 'high']).catch('medium'),
  })),
  requiredChanges: z.array(z.string()),
  suggestions: z.array(z.string()),
  similarityScore: z.number().min(0).max(1).optional(),
});

export type CodingJudgeFeedback = z.infer<typeof CodingJudgeFeedbackSchema>;

// ===========================================
// Judge0 Language IDs
// ===========================================
export const JUDGE0_LANGUAGE_IDS: Record<string, number> = {
  c: 50,         // C (GCC 9.2.0)
  cpp: 54,       // C++ (GCC 9.2.0)
  java: 62,      // Java (OpenJDK 13.0.1)
  javascript: 63, // JavaScript (Node.js 12.14.0)
  python: 71,    // Python (3.8.1)
};

export const LANGUAGE_NAMES: Record<string, string> = {
  c: 'C',
  cpp: 'C++',
  java: 'Java',
  javascript: 'JavaScript',
  python: 'Python',
};
