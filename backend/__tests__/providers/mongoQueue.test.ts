import mongoose from 'mongoose';
import { randomUUID } from 'crypto';
import { MongoQueueProvider, deadMessageCount } from '../../src/providers/cloud/MongoQueueProvider';
import { MAX_RECEIVES } from '../../src/providers/cloud/CloudProvider';
import { createQuestionGenerated, QuestionGeneratedMessageSchema } from '../../src/types/messageTypes';
import { connectTestDb, dropTestDb } from '../helpers/db';

const queue = new MongoQueueProvider();
// Simulates the visibility timeout running out, e.g. a worker that crashed mid-message
const expireHolds = () => mongoose.connection.collection('queue_messages').updateMany({}, { $set: { visibleAt: new Date(0) } });

describe('MongoDB queue', () => {
  beforeAll(connectTestDb);
  afterAll(dropTestDb);
  beforeEach(() => mongoose.connection.collection('queue_messages').deleteMany({}));

  it('delivers a message once, then hides it until it is deleted or its hold runs out', async () => {
    await queue.sendMessage('research', { messageType: 'RESEARCH_REQUEST', requestId: 'r1' });

    const [first] = await queue.receiveMessages('research', 1);
    expect(first).toMatchObject({ body: { requestId: 'r1' }, receiveCount: 1 });
    expect(await queue.receiveMessages('research', 1)).toEqual([]);
    expect(await queue.receiveMessages('judge', 1)).toEqual([]); // queues are separate

    await queue.deleteMessage('research', first.receiptHandle);
    await expireHolds();
    expect(await queue.receiveMessages('research', 1)).toEqual([]);
  });

  it('redelivers after the hold runs out, and an old delivery cannot delete the new one', async () => {
    await queue.sendMessage('research', { requestId: 'r2' });
    const [first] = await queue.receiveMessages('research', 1);
    await expireHolds();

    const [second] = await queue.receiveMessages('research', 1);
    expect(second.receiveCount).toBe(2);

    await queue.deleteMessage('research', first.receiptHandle); // too late: must not remove delivery 2
    await expireHolds();
    expect(await queue.receiveMessages('research', 1)).toHaveLength(1);
  });

  it('brings a failed message back after a minute, not after the full hold', async () => {
    await queue.sendMessage('judge', { requestId: 'r6' });
    const [first] = await queue.receiveMessages('judge', 1);

    await queue.retrySoon('judge', first.receiptHandle);

    expect(await queue.receiveMessages('judge', 1)).toEqual([]);
    const [stored] = await mongoose.connection.collection('queue_messages').find().toArray();
    expect(stored.visibleAt.getTime() - Date.now()).toBeLessThanOrEqual(60_000);
  });

  it(`gives up after ${MAX_RECEIVES} deliveries and keeps the message as dead`, async () => {
    await queue.sendMessage('judge', { requestId: 'r3' });
    for (let i = 1; i <= MAX_RECEIVES; i++) {
      expect(await queue.receiveMessages('judge', 1)).toHaveLength(1);
      await expireHolds();
    }

    expect(await queue.receiveMessages('judge', 1)).toEqual([]);
    expect(await deadMessageCount()).toBe(1);
  });

  it('delivers a first-attempt question in a form the judge accepts', async () => {
    // No previousFeedback, options, or additionalInstructions: these are undefined, not null
    const message = createQuestionGenerated(
      randomUUID(),
      'g1',
      { content: 'Why does the Calvin cycle stop in the dark?', type: 'short_answer', difficulty: 'easy', concept: 'Calvin cycle', options: undefined, correctAnswer: 'No ATP or NADPH.' },
      { topic: 'Photosynthesis', concept: 'Calvin cycle', difficulty: 'easy', type: 'short_answer', tags: [] },
      { conversationId: 'c1', messages: [], contextConfirmed: true },
      { topic: 'Photosynthesis', useCase: 'Quiz', difficultyLevel: 'easy', outputFormats: ['json'], questionsPerFile: 1, questionTypes: ['short_answer'], additionalInstructions: undefined },
      { existingQuestions: [], topicCoverage: {}, difficultyAnalysis: { recommendedDistribution: {}, benchmarks: [] }, sources: [], rawContent: '' }
    );

    await queue.sendMessage('judge', message as unknown as Record<string, unknown>);
    const [received] = await queue.receiveMessages('judge', 1);

    expect(QuestionGeneratedMessageSchema.safeParse(received.body).error).toBeUndefined();
  });

  it('hands one message to only one of two workers polling at once', async () => {
    await queue.sendMessage('judge', { requestId: 'r4' });

    const [a, b] = await Promise.all([queue.receiveMessages('judge', 1), queue.receiveMessages('judge', 1)]);

    expect(a.length + b.length).toBe(1);
  });
});
