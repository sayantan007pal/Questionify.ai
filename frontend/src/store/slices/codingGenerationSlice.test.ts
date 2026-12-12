import { describe, expect, it } from '@jest/globals';
import reducer, { fetchCodingGenerationStatus, type CodingGeneration } from './codingGenerationSlice';

const created = { id: 'a', status: 'generating', jdRequirements: { targetRole: 'Backend engineer' } } as unknown as CodingGeneration;
const status = (generationId: string) => fetchCodingGenerationStatus.fulfilled({ generationId, status: 'reviewing', progress: 40 }, 'req', generationId);

describe('fetchCodingGenerationStatus', () => {
  const start = reducer(undefined, { type: 'init' });
  const withRun = { ...start, currentGeneration: created };

  it('merges a status into the same run, keeping what the status leaves out', () => {
    const next = reducer(withRun, status('a')).currentGeneration;
    expect(next).toMatchObject({ id: 'a', generationId: 'a', status: 'reviewing', jdRequirements: { targetRole: 'Backend engineer' } });
  });

  it("never mixes another run's fields in", () => {
    const next = reducer(withRun, status('b')).currentGeneration;
    expect(next).toEqual({ generationId: 'b', status: 'reviewing', progress: 40 });
  });
});
