/**
 * Configuration module exports
 */

export { env } from './env';
export type { Env } from './env';

export {
  connectDatabase,
  disconnectDatabase,
  getDatabaseStatus,
  checkDatabaseHealth,
  getNativeDb,
  createObjectId,
  isValidObjectId,
  mongoose,
} from './database';
export type { ConnectOptions } from './database';
