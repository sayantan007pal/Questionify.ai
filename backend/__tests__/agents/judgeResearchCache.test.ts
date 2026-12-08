const search = jest.fn();
jest.mock('../../src/providers/search', () => ({ getSearchProvider: () => ({ search }) }));
jest.mock('../../src/providers/cloud', () => ({ getQueueProvider: () => ({ sendMessage: jest.fn() }) }));

import { JudgeAgent } from '../../src/services/agents/JudgeAgent';

type Research = (topic: string, difficulty: string, type: string) => Promise<{ sources: unknown[] } | undefined>;

describe('judge industry research', () => {
  beforeEach(() => search.mockReset());

  it('searches once per topic, difficulty and type, not once per question', async () => {
    search.mockResolvedValue({ results: [{ title: 't', link: 'http://x', snippet: 's' }] });
    const judge = new JudgeAgent() as unknown as { cachedIndustryResearch: Research };

    for (let i = 0; i < 5; i++) await judge.cachedIndustryResearch('Photosynthesis', 'easy', 'mcq');
    expect(search).toHaveBeenCalledTimes(3);

    await judge.cachedIndustryResearch('Photosynthesis', 'easy', 'true_false');
    expect(search).toHaveBeenCalledTimes(6);
  });

  it('does not keep an empty result from a search outage', async () => {
    const judge = new JudgeAgent() as unknown as { cachedIndustryResearch: Research };
    search.mockRejectedValue(new Error('search down'));
    await judge.cachedIndustryResearch('Cells', 'easy', 'mcq');

    search.mockResolvedValue({ results: [{ title: 't', link: 'http://x', snippet: 's' }] });
    const second = await judge.cachedIndustryResearch('Cells', 'easy', 'mcq');
    expect(second?.sources).toHaveLength(3);
  });
});
