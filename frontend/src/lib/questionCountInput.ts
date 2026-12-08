export const DEFAULT_QUESTION_COUNT = 10;
export const MIN_QUESTION_COUNT = 1;
export const MAX_QUESTION_COUNT = 100;

export function clampQuestionCount(value: number): number {
  return Math.max(MIN_QUESTION_COUNT, Math.min(MAX_QUESTION_COUNT, value));
}

/** Parse user input without snapping empty/invalid values to 1 while typing. */
export function parseQuestionCountInput(raw: string, fallback: number): number {
  const parsed = parseInt(raw, 10);
  if (Number.isNaN(parsed)) {
    return fallback;
  }
  return clampQuestionCount(parsed);
}
