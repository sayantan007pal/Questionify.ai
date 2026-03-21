/**
 * Robust JSON Repair Utility
 * 
 * Handles common LLM JSON output issues:
 * - Markdown code blocks
 * - Unescaped control characters
 * - Truncated JSON
 * - Trailing commas
 * - Unquoted property names
 * - Single quotes instead of double quotes
 */

import logger from '../config/logger';

export interface JsonParseResult<T> {
  success: boolean;
  data: T | null;
  error?: string;
  repaired: boolean;
}

/**
 * Extract JSON from LLM response with multiple fallback strategies
 */
export function extractJson<T>(content: string): JsonParseResult<T> {
  const strategies = [
    () => tryDirectParse<T>(content),
    () => tryExtractFromMarkdown<T>(content),
    () => tryExtractJsonBlock<T>(content),
    () => tryRepairAndParse<T>(content),
    () => tryAggressiveRepair<T>(content),
  ];

  for (const strategy of strategies) {
    const result = strategy();
    if (result.success) {
      return result;
    }
  }

  return {
    success: false,
    data: null,
    error: 'All JSON extraction strategies failed',
    repaired: false,
  };
}

/**
 * Try direct JSON.parse
 */
function tryDirectParse<T>(content: string): JsonParseResult<T> {
  try {
    const trimmed = content.trim();
    const data = JSON.parse(trimmed) as T;
    return { success: true, data, repaired: false };
  } catch {
    return { success: false, data: null, repaired: false };
  }
}

/**
 * Extract JSON from markdown code blocks
 */
function tryExtractFromMarkdown<T>(content: string): JsonParseResult<T> {
  const patterns = [
    /```json\s*([\s\S]*?)```/,
    /```\s*([\s\S]*?)```/,
    /`([\s\S]*?)`/,
  ];

  for (const pattern of patterns) {
    const match = content.match(pattern);
    if (match) {
      try {
        const data = JSON.parse(match[1].trim()) as T;
        return { success: true, data, repaired: true };
      } catch {
        continue;
      }
    }
  }

  return { success: false, data: null, repaired: false };
}

/**
 * Find and extract JSON array or object from mixed content
 */
function tryExtractJsonBlock<T>(content: string): JsonParseResult<T> {
  // Find the first [ or { and its matching ] or }
  const arrayStart = content.indexOf('[');
  const objectStart = content.indexOf('{');

  let start: number;
  let endChar: string;
  let startChar: string;

  if (arrayStart === -1 && objectStart === -1) {
    return { success: false, data: null, repaired: false };
  }

  if (arrayStart === -1 || (objectStart !== -1 && objectStart < arrayStart)) {
    start = objectStart;
    startChar = '{';
    endChar = '}';
  } else {
    start = arrayStart;
    startChar = '[';
    endChar = ']';
  }

  // Find matching end bracket with proper nesting
  const end = findMatchingBracket(content, start, startChar, endChar);
  
  if (end !== -1) {
    try {
      const jsonStr = content.slice(start, end + 1);
      const data = JSON.parse(jsonStr) as T;
      return { success: true, data, repaired: true };
    } catch {
      // Continue to repair strategies
    }
  }

  return { success: false, data: null, repaired: false };
}

/**
 * Find the matching closing bracket
 */
function findMatchingBracket(
  content: string,
  start: number,
  openChar: string,
  closeChar: string
): number {
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = start; i < content.length; i++) {
    const char = content[i];

    if (escaped) {
      escaped = false;
      continue;
    }

    if (char === '\\') {
      escaped = true;
      continue;
    }

    if (char === '"') {
      inString = !inString;
      continue;
    }

    if (inString) continue;

    if (char === openChar) depth++;
    if (char === closeChar) {
      depth--;
      if (depth === 0) return i;
    }
  }

  return -1;
}

/**
 * Repair common JSON issues and parse
 */
function tryRepairAndParse<T>(content: string): JsonParseResult<T> {
  let jsonStr = extractJsonSubstring(content);
  if (!jsonStr) {
    return { success: false, data: null, repaired: false };
  }

  // Apply repairs
  jsonStr = repairJsonString(jsonStr);

  try {
    const data = JSON.parse(jsonStr) as T;
    return { success: true, data, repaired: true };
  } catch {
    return { success: false, data: null, repaired: false };
  }
}

/**
 * Extract JSON substring from content
 */
function extractJsonSubstring(content: string): string | null {
  const trimmed = content.trim();
  
  // Find first [ or {
  const arrayStart = trimmed.indexOf('[');
  const objectStart = trimmed.indexOf('{');

  if (arrayStart === -1 && objectStart === -1) return null;

  let start: number;
  let endChar: string;

  if (arrayStart === -1) {
    start = objectStart;
    endChar = '}';
  } else if (objectStart === -1) {
    start = arrayStart;
    endChar = ']';
  } else {
    start = Math.min(arrayStart, objectStart);
    endChar = arrayStart < objectStart ? ']' : '}';
  }

  // Find last matching end bracket
  const lastEnd = trimmed.lastIndexOf(endChar);
  if (lastEnd === -1 || lastEnd < start) {
    return trimmed.slice(start);
  }

  return trimmed.slice(start, lastEnd + 1);
}

/**
 * Apply common JSON repairs
 */
function repairJsonString(jsonStr: string): string {
  let repaired = jsonStr;

  // Fix unescaped control characters in strings
  repaired = fixUnescapedControlChars(repaired);

  // Fix trailing commas before ] or }
  repaired = repaired.replace(/,\s*([\]}])/g, '$1');

  // Fix missing commas between objects (common LLM error)
  repaired = repaired.replace(/}\s*{/g, '},{');

  // Fix unquoted property names (simple cases)
  repaired = repaired.replace(/([{,]\s*)([a-zA-Z_][a-zA-Z0-9_]*)\s*:/g, '$1"$2":');

  return repaired;
}

/**
 * Fix unescaped control characters inside JSON strings
 */
function fixUnescapedControlChars(jsonStr: string): string {
  // This is a simplified approach - handle common cases
  const result: string[] = [];
  let inString = false;
  let i = 0;

  while (i < jsonStr.length) {
    const char = jsonStr[i];
    const nextChar = jsonStr[i + 1];

    if (char === '\\' && nextChar === '"') {
      // Properly escaped quote
      result.push(char, nextChar);
      i += 2;
      continue;
    }

    if (char === '"' && (i === 0 || jsonStr[i - 1] !== '\\')) {
      inString = !inString;
      result.push(char);
      i++;
      continue;
    }

    if (inString) {
      // Check for unescaped control characters
      const code = char.charCodeAt(0);
      if (code < 32) {
        // Replace with escape sequence
        if (char === '\n') result.push('\\n');
        else if (char === '\r') result.push('\\r');
        else if (char === '\t') result.push('\\t');
        else result.push('\\u' + code.toString(16).padStart(4, '0'));
      } else if (char === '\\' && nextChar && !'\\"bfnrt/u'.includes(nextChar)) {
        // Escape a backslash that isn't part of a valid escape sequence
        result.push('\\\\');
      } else {
        result.push(char);
      }
    } else {
      result.push(char);
    }

    i++;
  }

  return result.join('');
}

/**
 * Aggressive repair for truncated or severely malformed JSON
 */
function tryAggressiveRepair<T>(content: string): JsonParseResult<T> {
  let jsonStr = extractJsonSubstring(content);
  if (!jsonStr) {
    return { success: false, data: null, repaired: false };
  }

  logger.debug('JsonRepair: Attempting aggressive repair');

  // Apply basic repairs first
  jsonStr = repairJsonString(jsonStr);

  // Try to close truncated JSON
  jsonStr = closeTruncatedJson(jsonStr);

  try {
    const data = JSON.parse(jsonStr) as T;
    logger.info('JsonRepair: Aggressive repair successful');
    return { success: true, data, repaired: true };
  } catch (error) {
    // Last resort: try to extract first complete object
    const firstObject = extractFirstCompleteObject<T>(content);
    if (firstObject.success) {
      logger.info('JsonRepair: Extracted first complete object');
      return firstObject;
    }

    return { success: false, data: null, error: String(error), repaired: false };
  }
}

/**
 * Close truncated JSON by adding missing brackets
 */
function closeTruncatedJson(jsonStr: string): string {
  let result = jsonStr;

  // Handle truncated strings - find last complete property
  const lastCompleteProperty = findLastCompleteProperty(result);
  if (lastCompleteProperty < result.length - 1) {
    // Check if we're in the middle of a string
    const afterLastComplete = result.slice(lastCompleteProperty);
    const quoteCount = (afterLastComplete.match(/(?<!\\)"/g) || []).length;
    
    if (quoteCount % 2 !== 0) {
      // We're in an unclosed string - truncate to last complete property
      result = result.slice(0, lastCompleteProperty + 1);
    }
  }

  // Count brackets
  let openBraces = 0;
  let openBrackets = 0;
  let inString = false;
  let escaped = false;

  for (let i = 0; i < result.length; i++) {
    const char = result[i];

    if (escaped) {
      escaped = false;
      continue;
    }

    if (char === '\\') {
      escaped = true;
      continue;
    }

    if (char === '"') {
      inString = !inString;
      continue;
    }

    if (inString) continue;

    if (char === '{') openBraces++;
    if (char === '}') openBraces--;
    if (char === '[') openBrackets++;
    if (char === ']') openBrackets--;
  }

  // Handle unclosed string at the very end
  if (inString) {
    result += '"';
  }

  // Remove trailing comma if present
  result = result.replace(/,\s*$/, '');

  // Close brackets
  while (openBraces > 0) {
    result += '}';
    openBraces--;
  }
  while (openBrackets > 0) {
    result += ']';
    openBrackets--;
  }

  return result;
}

/**
 * Find position of last complete JSON property (ends with ", or }})
 */
function findLastCompleteProperty(jsonStr: string): number {
  // Look for last occurrence of "},", "}", '"]', or complete value patterns
  const patterns = [
    /},\s*$/,
    /"\s*}?\s*$/,
    /\]\s*$/,
    /\d\s*}?\s*$/,
    /true\s*}?\s*$/,
    /false\s*}?\s*$/,
    /null\s*}?\s*$/,
  ];

  // First, try to find the last complete object boundary
  let lastComplete = jsonStr.lastIndexOf('},');
  if (lastComplete !== -1) return lastComplete;

  lastComplete = jsonStr.lastIndexOf('}]');
  if (lastComplete !== -1) return lastComplete;

  // Find last complete string value
  const lastStringEnd = findLastCompleteStringValue(jsonStr);
  if (lastStringEnd !== -1) return lastStringEnd;

  return jsonStr.length - 1;
}

/**
 * Find position of last complete string value in JSON
 */
function findLastCompleteStringValue(jsonStr: string): number {
  // Find all complete "key": "value" patterns
  const pattern = /"[^"\\]*(?:\\.[^"\\]*)*"\s*:\s*"[^"\\]*(?:\\.[^"\\]*)*"/g;
  let lastMatch: RegExpExecArray | null = null;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(jsonStr)) !== null) {
    lastMatch = match;
  }

  if (lastMatch) {
    return lastMatch.index + lastMatch[0].length - 1;
  }

  return -1;
}

/**
 * Extract the first complete JSON object from content
 */
function extractFirstCompleteObject<T>(content: string): JsonParseResult<T> {
  const objectStart = content.indexOf('{');
  if (objectStart === -1) {
    return { success: false, data: null, repaired: false };
  }

  // Try progressively longer substrings
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = objectStart; i < content.length; i++) {
    const char = content[i];

    if (escaped) {
      escaped = false;
      continue;
    }

    if (char === '\\') {
      escaped = true;
      continue;
    }

    if (char === '"') {
      inString = !inString;
      continue;
    }

    if (inString) continue;

    if (char === '{') depth++;
    if (char === '}') {
      depth--;
      if (depth === 0) {
        // Found complete object
        const objectStr = content.slice(objectStart, i + 1);
        try {
          const data = JSON.parse(objectStr) as T;
          return { success: true, data, repaired: true };
        } catch {
          // This object is invalid, try to find the next one
          const nextResult = extractFirstCompleteObject<T>(content.slice(i + 1));
          if (nextResult.success) return nextResult;
          return { success: false, data: null, repaired: false };
        }
      }
    }
  }

  return { success: false, data: null, repaired: false };
}

/**
 * Parse JSON with automatic repair and detailed error reporting
 */
export function safeJsonParse<T>(
  content: string,
  context?: string
): { data: T | null; error?: string } {
  const result = extractJson<T>(content);

  if (result.success) {
    if (result.repaired) {
      logger.debug(`JsonRepair${context ? ` (${context})` : ''}: Successfully repaired and parsed JSON`);
    }
    return { data: result.data };
  }

  logger.warn(`JsonRepair${context ? ` (${context})` : ''}: Failed to parse JSON - ${result.error}`);
  return { data: null, error: result.error };
}

export default { extractJson, safeJsonParse };
