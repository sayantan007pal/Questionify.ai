import { AsyncLocalStorage } from 'async_hooks';
import winston from 'winston';
import config from './index';

const { combine, timestamp, printf, colorize, errors, json } = winston.format;

/**
 * Fields added to every log line written while a piece of work runs, e.g. the agent and requestId
 * of the queue message being handled. Set it with `logContext.run({ ... }, fn)`.
 */
export const logContext = new AsyncLocalStorage<Record<string, string | undefined>>();

const withContext = winston.format((info) => Object.assign(info, logContext.getStore()));

// A failed axios call carries the whole request, with the API key in its headers: keep only the answer
const withoutRequest = winston.format((info) => {
  delete info.config;
  delete info.request;
  if (info.response) info.response = (info.response as { data?: unknown }).data;
  return info;
});

// One JSON object per line (LOG_FORMAT=json), for log collectors; otherwise one readable line
const lineFormat = config.logging.format === 'json'
  ? json()
  : combine(
      colorize({ all: true }),
      printf(({ level, message, timestamp, stack, agent, requestId }) => {
        const context = [agent, requestId].filter(Boolean).join(' ');
        return `${timestamp} [${level}]${context ? ` (${context})` : ''}: ${message}${stack ? `\n${stack}` : ''}`;
      })
    );

// Console only: in a container the runtime keeps the output, and files would only fill its disk
export const logger = winston.createLogger({
  level: config.logging.level,
  format: combine(
    withContext(),
    timestamp({ format: config.logging.format === 'json' ? undefined : 'YYYY-MM-DD HH:mm:ss' }),
    errors({ stack: true }),
    withoutRequest(),
    lineFormat
  ),
  transports: [new winston.transports.Console()],
});

export default logger;
