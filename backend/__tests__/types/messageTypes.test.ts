import { createResearchRequest, createQuestionApproved, validateMessage, ResearchRequestMessageSchema, QuestionApprovedMessageSchema } from '../../src/types/messageTypes';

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

  describe('createQuestionApproved', () => {
    it('should create a valid approved message', () => {
      const message = createQuestionApproved(
        'req-789',
        'q-001',
        'gen-123',
        {
          content: 'What is JavaScript?',
          type: 'mcq',
          difficulty: 'easy',
          concept: 'JavaScript basics',
          options: [
            { text: 'A programming language', isCorrect: true },
            { text: 'A database', isCorrect: false },
          ],
        },
        {
          requirementsAlignment: 90,
          researchAccuracy: 85,
          difficultyMatch: 88,
          uniqueness: 92,
          clarityGrammar: 95,
          industryStandardsComparison: 87,
          overallScore: 89,
        },
        {
          topic: 'JavaScript',
          concept: 'JavaScript basics',
          difficulty: 'easy',
          type: 'mcq',
        },
        1
      );

      expect(message.messageType).toBe('QUESTION_APPROVED');
      expect(message.questionId).toBe('q-001');
      expect(message.payload.approvedQuestion.content).toBe('What is JavaScript?');
    });
  });

  describe('validateMessage', () => {
    it('should validate a correct message', () => {
      const message = createQuestionApproved(
        '550e8400-e29b-41d4-a716-446655440000', // Valid UUID for requestId
        '550e8400-e29b-41d4-a716-446655440001', // Valid UUID for questionId
        'gen-123',
        { content: 'Test', type: 'mcq', difficulty: 'easy', concept: 'Test' },
        {
          requirementsAlignment: 85,
          researchAccuracy: 85,
          difficultyMatch: 85,
          uniqueness: 85,
          clarityGrammar: 85,
          industryStandardsComparison: 85,
          overallScore: 85,
        },
        { topic: 'Test', concept: 'Test', difficulty: 'easy', type: 'mcq' },
        1
      );

      const result = validateMessage(QuestionApprovedMessageSchema, message);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBeDefined();
      }
    });

    it('should reject an invalid message', () => {
      const invalidMessage = {
        messageType: 'QUESTION_APPROVED',
        // Missing required fields
      };

      const result = validateMessage(QuestionApprovedMessageSchema, invalidMessage);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.errors).toBeDefined();
      }
    });
  });
});
