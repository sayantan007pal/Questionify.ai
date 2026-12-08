import { v4 as uuidv4 } from 'uuid';

/**
 * Generate a unique ID with optional prefix
 */
export function generateId(prefix: string = ''): string {
  const id = uuidv4();
  return prefix ? `${prefix}_${id}` : id;
}
