import request from 'supertest';
import { createApp } from '../../src/app';
import { Generation, Conversation, Question, CodingQuestion, RequestTracking, GeneratedFile } from '../../src/models';
import { connectTestDb, dropTestDb, createRequest, createUser } from '../helpers/db';

const storageDelete = jest.fn().mockResolvedValue(undefined);
jest.mock('../../src/providers/cloud', () => ({
  getQueueProvider: () => ({}),
  getPubSubProvider: () => ({}),
  getStorageProvider: () => ({ delete: storageDelete }),
}));

describe('deleting a generation', () => {
  const app = createApp();
  beforeAll(connectTestDb);
  afterAll(dropTestDb);

  it('removes its questions, tracking, conversation and stored files', async () => {
    const { userId, token } = await createUser();
    const { generationId } = await createRequest(2, { userId });
    await Generation.updateOne({ _id: generationId }, { userId });
    const generation = (await Generation.findById(generationId))!._id;
    // Raw inserts: only the link to the generation matters here
    await Question.collection.insertOne({ generationId: generation });
    await CodingQuestion.collection.insertOne({ generationId: generation });
    await GeneratedFile.collection.insertOne({ generationId: generation, s3Key: `files/${generationId}.pdf` });
    await Conversation.collection.insertOne({ generationId: generation });

    const res = await request(app).delete(`/api/generations/${generationId}`).set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    const left = await Promise.all(
      [Generation.countDocuments({ _id: generation })].concat(
        [Question, CodingQuestion, RequestTracking, GeneratedFile, Conversation].map((M: any) => M.countDocuments({ generationId: generation })),
      ),
    );
    expect(left).toEqual([0, 0, 0, 0, 0, 0]);
    expect(storageDelete).toHaveBeenCalledWith(`files/${generationId}.pdf`);
  });

  it('leaves other users\' generations alone', async () => {
    const owner = await createUser('owner');
    const other = await createUser('other');
    const { generationId } = await createRequest(1, { userId: owner.userId });
    await Generation.updateOne({ _id: generationId }, { userId: owner.userId });

    const res = await request(app).delete(`/api/generations/${generationId}`).set('Authorization', `Bearer ${other.token}`);

    expect(res.status).toBe(404);
    expect(await RequestTracking.countDocuments({ generationId })).toBe(1);
  });
});
