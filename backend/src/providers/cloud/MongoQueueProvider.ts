import mongoose from 'mongoose';
import { IQueueProvider, QueueMessage, MAX_RECEIVES } from './CloudProvider';

/**
 * Queue stored in the app's own MongoDB: no queue service to run or pay for.
 * The queue "URL" is just a name, so the SQS_*_QUEUE_URL settings hold plain names here.
 *
 * Like SQS, a received message is hidden for a while; if it is not deleted in time it is delivered again.
 * After MAX_RECEIVES deliveries it is never handed out again and stays in the collection as dead,
 * so it can be inspected (receiveCount >= MAX_RECEIVES).
 */

// shortcut: one visibility timeout for every queue (SQS sets it per queue); raise it if one agent step can take longer than 15 minutes
const VISIBILITY_MS = 15 * 60 * 1000;
// Wait before a failed step runs again: long enough for a per-minute AI limit to reset
const RETRY_MS = 60 * 1000;

interface StoredMessage {
  queue: string;
  body: Record<string, unknown>;
  visibleAt: Date;
  receiveCount: number;
  createdAt: Date;
}

const messages = () => mongoose.connection.collection<StoredMessage>('queue_messages');

let indexReady: Promise<string> | undefined;
const ensureIndex = () => (indexReady ??= messages().createIndex({ queue: 1, visibleAt: 1 }));

export class MongoQueueProvider implements IQueueProvider {
  readonly name = 'mongo';

  isAvailable(): boolean {
    return true;
  }

  async sendMessage(queue: string, message: Record<string, unknown>): Promise<string> {
    await ensureIndex();
    const now = new Date();
    // Same body a JSON queue would deliver: MongoDB stores undefined as null, which the message schemas reject
    const body = JSON.parse(JSON.stringify(message)) as Record<string, unknown>;
    const { insertedId } = await messages().insertOne({ queue, body, visibleAt: now, receiveCount: 0, createdAt: now });
    return insertedId.toString();
  }

  async receiveMessages(queue: string, maxMessages = 10): Promise<QueueMessage[]> {
    await ensureIndex();
    const received: QueueMessage[] = [];
    while (received.length < maxMessages) {
      const now = new Date();
      // Atomic claim: two workers can never receive the same delivery
      const doc = await messages().findOneAndUpdate(
        { queue, visibleAt: { $lte: now }, receiveCount: { $lt: MAX_RECEIVES } },
        { $set: { visibleAt: new Date(now.getTime() + VISIBILITY_MS) }, $inc: { receiveCount: 1 } },
        { sort: { visibleAt: 1 }, returnDocument: 'after' }
      );
      if (!doc) break;
      const id = doc._id.toString();
      received.push({ messageId: id, receiptHandle: `${id}:${doc.receiveCount}`, body: doc.body, receiveCount: doc.receiveCount });
    }
    return received;
  }

  async deleteMessage(queue: string, receiptHandle: string): Promise<void> {
    const [id, receiveCount] = receiptHandle.split(':');
    // A worker that held the message too long must not delete a newer delivery of it
    await messages().deleteOne({ _id: new mongoose.Types.ObjectId(id), queue, receiveCount: Number(receiveCount) });
  }

  async retrySoon(queue: string, receiptHandle: string): Promise<void> {
    const [id, receiveCount] = receiptHandle.split(':');
    await messages().updateOne(
      { _id: new mongoose.Types.ObjectId(id), queue, receiveCount: Number(receiveCount) },
      { $set: { visibleAt: new Date(Date.now() + RETRY_MS) } }
    );
  }
}

/** Messages that failed every delivery and will not be retried. */
export function deadMessageCount(): Promise<number> {
  return messages().countDocuments({ receiveCount: { $gte: MAX_RECEIVES }, visibleAt: { $lte: new Date() } });
}

export default MongoQueueProvider;
