import { RequestTracking, Generation } from '../../models';
import logger from '../../config/logger';

/**
 * The one place that decides when a multi-agent request is finished.
 * Every agent calls these after changing a counter, so whichever write lands last sees the final state.
 */

/** Final status once every expected question is approved or stuck; null while work is still open. */
export function completionStatus(
  approved: number,
  stuck: number,
  total: number
): 'complete' | 'partial' | null {
  if (total <= 0 || approved + stuck < total) return null;
  return approved >= total ? 'complete' : 'partial';
}

/**
 * Mark the request and its generation finished if all questions are done. Safe to call repeatedly.
 * With nothing approved the run failed; `reason` says why, if the caller knows.
 */
export async function checkRequestComplete(requestId: string, reason?: string): Promise<boolean> {
  const tracking = await RequestTracking.findOne({ requestId });
  if (!tracking || tracking.status === 'failed') return false;

  const status = completionStatus(tracking.approvedQuestions, tracking.stuckQuestions, tracking.totalQuestions);
  if (!status) return false;
  if (tracking.approvedQuestions === 0) {
    await markRequestFailed(requestId, reason ?? 'No question passed the quality check. Please try again.');
    return true;
  }

  await RequestTracking.updateOne(
    { requestId },
    { $set: { status, 'stages.review.status': 'completed', 'stages.review.completedAt': new Date() } }
  );
  if (tracking.generationId) {
    await Generation.findByIdAndUpdate(tracking.generationId, { status: 'completed', progress: 100 });
  }
  logger.info(
    `Request ${requestId} ${status}: ${tracking.approvedQuestions} approved, ${tracking.stuckQuestions} stuck of ${tracking.totalQuestions}`
  );
  return true;
}

/**
 * Add to the request's counters once per event key. Queue messages can be delivered twice
 * (a worker stopped before deleting one); a key already in `countedEvents` changes nothing.
 */
async function countOnce(requestId: string, key: string | undefined, inc: Record<string, number>, reason?: string): Promise<void> {
  const filter = key ? { requestId, countedEvents: { $ne: key } } : { requestId };
  const update = key ? { $inc: inc, $addToSet: { countedEvents: key } } : { $inc: inc };
  await RequestTracking.updateOne(filter, update);
  await checkRequestComplete(requestId, reason);
}

/** Count one judge decision for one attempt of a question, then re-check completion. */
export async function recordJudgement(requestId: string, questionId: string, attempt: number, approved: boolean): Promise<void> {
  await countOnce(
    requestId,
    `judged:${questionId}:${attempt}`,
    approved
      ? { approvedQuestions: 1, 'stages.review.approved': 1, 'stages.review.totalReceived': 1 }
      : { rejectedQuestions: 1, 'stages.review.rejected': 1, 'stages.review.totalReceived': 1 }
  );
}

/** Count a question that will never be approved, then re-check completion. */
export async function recordQuestionStuck(requestId: string, questionId?: string, reason?: string): Promise<void> {
  await countOnce(requestId, questionId && `stuck:${questionId}`, { stuckQuestions: 1 }, reason);
}

/** Nothing more will happen for this request: mark it and its generation failed so the UI stops waiting. */
export async function markRequestFailed(requestId: string, reason: string): Promise<void> {
  const tracking = await RequestTracking.findOneAndUpdate(
    { requestId },
    { $set: { status: 'failed' } },
    { new: true }
  );
  if (tracking?.generationId) {
    await Generation.findByIdAndUpdate(tracking.generationId, { status: 'failed', progress: 0, errorMessage: reason });
  }
  logger.warn(`Request ${requestId} failed: ${reason}`);
}
