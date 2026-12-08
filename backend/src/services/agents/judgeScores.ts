/**
 * The judge's scores, or an error when the model left any out.
 * A guessed score must never decide whether a question is approved.
 */
export function requireScores<K extends string>(scores: unknown, keys: readonly K[]): Record<K, number> {
  const raw = (scores ?? {}) as Record<string, unknown>;
  const missing = keys.filter((k) => raw[k] === null || raw[k] === undefined || Number.isNaN(Number(raw[k])));
  if (missing.length > 0) {
    throw new Error(`Judge response is missing scores: ${missing.join(', ')}`);
  }
  return Object.fromEntries(keys.map((k) => [k, Math.max(0, Math.min(100, Number(raw[k])))])) as Record<K, number>;
}
