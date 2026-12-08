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

/** Mark the request and its generation finished if all questions are done. Safe to call repeatedly. */
export async function checkRequestComplete(requestId: string): Promise<boolean> {
  const tracking = await RequestTracking.findOne({ requestId });
  if (!tracking || tracking.status === 'failed') return false;

  const status = completionStatus(tracking.approvedQuestions, tracking.stuckQuestions, tracking.totalQuestions);
  if (!status) return false;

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

/** Count a question that will never be approved, then re-check completion. */
export async function recordQuestionStuck(requestId: string): Promise<void> {
  await RequestTracking.updateOne({ requestId }, { $inc: { stuckQuestions: 1 } });
  await checkRequestComplete(requestId);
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
