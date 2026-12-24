import request from 'supertest';
import { createApp } from '../../src/app';
import { GeneratedFile, Generation, Question } from '../../src/models';
import { connectTestDb, dropTestDb, createUser, createRequest } from '../helpers/db';

const storage = {
  upload: jest.fn().mockResolvedValue('ok'),
  getSignedUrl: jest.fn().mockResolvedValue('https://files.test/signed'),
  delete: jest.fn().mockResolvedValue(undefined),
};
jest.mock('../../src/providers/cloud', () => ({ getStorageProvider: () => storage }));

describe('exported files', () => {
  const app = createApp();
  beforeAll(connectTestDb);
  afterAll(dropTestDb);

  it('stay known until the generation is deleted, and are then removed from storage', async () => {
    const { token, user } = await createUser();
    const { generationId } = await createRequest(1);
    await Generation.updateOne({ _id: generationId }, { $set: { userId: user._id, status: 'completed' } });
    await Question.create({ generationId, content: 'What is ATP?', type: 'short_answer', difficulty: 'easy', concept: 'ATP', explanation: 'Energy.', correctAnswer: 'Energy', order: 1 });

    const made = await request(app).post('/api/files/generate').set('Authorization', `Bearer ${token}`).send({ generationId, formats: ['json'] });
    expect(made.status).toBe(201);
    const record = await GeneratedFile.collection.findOne({});
    // MongoDB would delete the record through this field, and nothing would know about the stored file any more
    expect(record).not.toHaveProperty('expiresAt');
    expect(GeneratedFile.schema.indexes().filter(([, options]) => options.expireAfterSeconds !== undefined)).toEqual([]);

    expect((await request(app).delete(`/api/generations/${generationId}`).set('Authorization', `Bearer ${token}`)).status).toBe(200);
    expect(storage.delete).toHaveBeenCalledWith(record?.s3Key);
  });
});
