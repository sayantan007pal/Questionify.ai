import { createResearchRequest, validateMessage, ResearchRequestMessageSchema } from '../../src/types/messageTypes';

describe('Message Types', () => {
  describe('createResearchRequest', () => {
    it('should create a valid research request message', () => {
      const message = createResearchRequest(
        'gen-123',
        {
          conversationId: 'conv-456',
          messages: [{ role: 'user', content: 'Test', timestamp: new Date().toISOString() }],
          extractedRequirements: 'Test requirements',
          contextConfirmed: true,
        },
        {
          topic: 'JavaScript',
          useCase: 'technical_interview',
          difficultyLevel: 'medium',
          outputFormats: ['json'],
          questionsPerFile: 10,
          questionTypes: ['mcq'],
        },
        ['JavaScript', 'ES6'],
        'Sample source content'
      );

      expect(message.messageType).toBe('RESEARCH_REQUEST');
      expect(message.payload.generationId).toBe('gen-123');
      expect(message.requestId).toBeDefined();
      expect(message.timestamp).toBeDefined();
    });

    it('should pass schema validation', () => {
      const message = createResearchRequest(
        'gen-123',
        {
          conversationId: 'conv-456',
          messages: [],
          extractedRequirements: '',
          contextConfirmed: true,
        },
        {
          topic: 'Python',
          useCase: 'study_aid',
          difficultyLevel: 'easy',
          outputFormats: ['pdf'],
          questionsPerFile: 5,
          questionTypes: ['short_answer'],
        },
        ['Python'],
        'Content'
      );

      const result = ResearchRequestMessageSchema.safeParse(message);
      expect(result.success).toBe(true);
    });
  });

  describe('validateMessage', () => {
    it('should validate a correct message', () => {
      const message = createResearchRequest(
        'gen-123',
        { conversationId: 'conv-456', messages: [], extractedRequirements: '', contextConfirmed: true },
        { topic: 'Python', useCase: 'study_aid', difficultyLevel: 'easy', outputFormats: ['pdf'], questionsPerFile: 5, questionTypes: ['mcq'] },
        ['Python'],
        'Content'
      );

      const result = validateMessage(ResearchRequestMessageSchema, message);
      expect(result.success).toBe(true);
    });

    it('should reject an invalid message', () => {
      const invalidMessage = {
        messageType: 'RESEARCH_REQUEST',
        // Missing required fields
      };

      const result = validateMessage(ResearchRequestMessageSchema, invalidMessage);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors).toBeDefined();
      }
    });
  });
});
