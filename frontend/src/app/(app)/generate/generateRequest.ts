import type { DifficultyLevel, JDRequirements, QuestionType } from '@/types';

/** Source length the API accepts (backend generationRoutes createValidation). */
export const SOURCE_MIN = 50;
export const SOURCE_MAX = 100_000;

/** Coding problem count the API accepts (backend codingGenerationValidation). */
export const CODING_COUNT_MIN = 1;
export const CODING_COUNT_MAX = 15;
export const CODING_COUNT_DEFAULT = 5;

/** Typed problem count kept within 1–15; empty or invalid input keeps `fallback`. */
export function parseCodingCount(raw: string, fallback: number): number {
  const n = parseInt(raw, 10);
  return Number.isNaN(n) ? fallback : Math.max(CODING_COUNT_MIN, Math.min(CODING_COUNT_MAX, n));
}

export interface TextForm {
  sourceContent: string;
  topic: string;
  useCase: string;
  difficulty: DifficultyLevel;
  questionTypes: QuestionType[];
  questionsCount: number;
  additionalInstructions: string;
}

/** Body for POST /generations, with the same defaults the old form sent. */
export function textRequest(f: TextForm) {
  return {
    sourceContent: f.sourceContent,
    requirements: {
      topic: f.topic || 'Auto-detect',
      useCase: f.useCase || 'General Assessment',
      difficultyLevel: f.difficulty,
      questionTypes: f.questionTypes,
      questionsPerFile: f.questionsCount,
      additionalInstructions: f.additionalInstructions,
    },
  };
}

/** Body for POST /generations/coding; an empty JD is left out. */
export function codingRequest(jdText: string, jdRequirements: JDRequirements) {
  return { jdText: jdText.trim() || undefined, jdRequirements };
}

/** What still blocks a coding submit, as sentences for the form. */
export function codingMissing(targetRole: string, requiredSkills: string[]): string[] {
  return [
    ...(targetRole.trim() ? [] : ['Enter a role.']),
    ...(requiredSkills.length ? [] : ['Add at least one required skill.']),
  ];
}
