import { RequestTracking } from '../models';
import { markRequestFailed } from '../services/agents/requestCompletion';
import { deadMessageCount } from '../providers/cloud/MongoQueueProvider';
import config from '../config';
import logger from '../config/logger';

// A running request updates its tracking record after every agent step (a few minutes at most),
// so one that has not changed for this long will not finish on its own
export const STUCK_AFTER_MS = 20 * 60 * 1000;
const EVERY_MS = 5 * 60 * 1000;
const RUNNING = ['researching', 'generating', 'reviewing'];

/** Fails requests that stopped making progress, so the user sees an error instead of endless loading. */
export async function sweepStuckRequests(now = Date.now()): Promise<number> {
  const stuck = await RequestTracking.find(
    { status: { $in: RUNNING }, updatedAt: { $lt: new Date(now - STUCK_AFTER_MS) } },
    { requestId: 1, status: 1, updatedAt: 1 }
  ).lean();

  for (const request of stuck) {
    const idleMinutes = Math.round((now - new Date(request.updatedAt).getTime()) / 60000);
    // Fixed message text, so log alerts can match it
    logger.error('STUCK_REQUEST', { requestId: request.requestId, status: request.status, idleMinutes });
    await markRequestFailed(request.requestId, 'Generation stopped making progress. Please try again.');
  }
  return stuck.length;
}

/**
 * Every 5 minutes: fail stuck requests (only where `sweep` is set, so two workers never both fail the same one),
 * report messages that failed every retry, then ping HEALTHCHECK_URL. A missing ping means this process,
 * or its database, is down, and the outside monitor alerts.
 */
export function startMaintenance({ sweep }: { sweep: boolean }): () => void {
  let deadSeen = 0;

  const run = async () => {
    try {
      if (sweep) await sweepStuckRequests();

      if (config.queue.provider === 'mongo') {
        const dead = await deadMessageCount();
        if (dead > deadSeen) logger.error('DEAD_MESSAGES', { count: dead, new: dead - deadSeen });
        deadSeen = dead;
      }

      if (config.monitoring.healthcheckUrl) {
        await fetch(config.monitoring.healthcheckUrl, { signal: AbortSignal.timeout(10000) });
      }
    } catch (error) {
      logger.error('Maintenance run failed:', error);
    }
  };

  void run();
  const timer = setInterval(run, EVERY_MS);
  return () => clearInterval(timer);
}
