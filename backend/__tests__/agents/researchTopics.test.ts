process.env.SQS_QUESTION_GEN_QUEUE_URL = 'http://localhost/test-question-gen-queue';

import { ResearchAgent } from '../../src/services/agents/ResearchAgent';
import { webResearchService } from '../../src/services/research';
import { aiAgentService } from '../../src/services/ai';
import { createResearchRequest } from '../../src/types/messageTypes';
import { connectTestDb, dropTestDb, createRequest, generation } from '../helpers/db';

const sendMessage = jest.fn().mockResolvedValue('msg-id');
jest.mock('../../src/providers/cloud', () => ({ getQueueProvider: () => ({ sendMessage }) }));

describe('the Research Agent finds the topics', () => {
  beforeAll(connectTestDb);
  afterAll(dropTestDb);

  const analysis = { commonPatterns: [], existingQuestions: [], coverageGaps: [], uniqueAngles: [], conceptsToAvoid: [], recommendations: [] };

  async function run(generationId: string, requestId: string, topic: string) {
    const agent = new ResearchAgent();
    jest.spyOn(agent as never as { searchIndustryStandards(): Promise<unknown[]> }, 'searchIndustryStandards').mockResolvedValue([]);
    const research = jest
      .spyOn(webResearchService, 'performComprehensiveResearch')
      .mockResolvedValue({ topic, searchResults: [], analysis, rawContent: '' } as never);
    const message = createResearchRequest(
      generationId,
      { conversationId: 'c1', messages: [], contextConfirmed: true },
      { topic, useCase: 'Quiz', difficultyLevel: 'easy', outputFormats: ['json'], questionsPerFile: 1, questionTypes: ['mcq'] },
      'preview'
    );
    await agent.processMessage({ messageId: 'm', receiptHandle: 'r', body: { ...message, requestId } });
    return research;
  }

  it('reads them from the source text, saves them, and does not ask the AI again on a second delivery', async () => {
    const { requestId, generationId } = await createRequest(1);
    const extractTopics = jest.spyOn(aiAgentService, 'extractTopics').mockResolvedValue({ topics: [{ name: 'Light reactions' }, { name: 'Calvin cycle' }] } as never);

    await run(generationId, requestId, 'Photosynthesis');
    await run(generationId, requestId, 'Photosynthesis');

    expect(extractTopics).toHaveBeenCalledTimes(1);
    expect(extractTopics).toHaveBeenCalledWith(expect.stringContaining('Photosynthesis converts light'));
    expect((await generation(generationId))?.extractedTopics).toEqual(['Light reactions', 'Calvin cycle']);
    expect(Object.keys(sendMessage.mock.calls[1][1].payload.researchData.topicCoverage)).toEqual(['Light reactions', 'Calvin cycle']);
  });

  it('uses the topics it found when the user left the topic blank', async () => {
    const { requestId, generationId } = await createRequest(1);
    jest.spyOn(aiAgentService, 'extractTopics').mockResolvedValue({ topics: [{ name: 'Light reactions' }, { name: 'Calvin cycle' }] } as never);

    const research = await run(generationId, requestId, 'Auto-detect');

    expect(research).toHaveBeenLastCalledWith('Light reactions, Calvin cycle', 'easy', 'Quiz');
    expect(sendMessage.mock.calls[0][1].payload.userRequirements.topic).toBe('Light reactions, Calvin cycle');
  });
});
