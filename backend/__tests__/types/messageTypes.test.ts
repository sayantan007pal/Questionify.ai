import { createResearchRequest, createQuestionApproved, createQuestionRejected, validateMessage, ResearchRequestMessageSchema, QuestionApprovedMessageSchema } from '../../src/types/messageTypes';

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

      expect(message.type).toBe('RESEARCH_REQUEST');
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
          difficulty: 'easy',
          totalExpected: 10,
          questionIndex: 0,
        },
        1
      );

      expect(message.type).toBe('QUESTION_APPROVED');
      expect(message.questionId).toBe('q-001');
      expect(message.payload.question.content).toBe('What is JavaScript?');
    });
  });

  describe('validateMessage', () => {
    it('should validate a correct message', () => {
      const message = createQuestionApproved(
        'req-789',
        'q-001',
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
        { topic: 'Test', difficulty: 'easy', totalExpected: 1, questionIndex: 0 },
        1
      );

      const result = validateMessage(QuestionApprovedMessageSchema, message);
      expect(result.valid).toBe(true);
      expect(result.data).toBeDefined();
    });

    it('should reject an invalid message', () => {
      const invalidMessage = {
        type: 'QUESTION_APPROVED',
        // Missing required fields
      };

      const result = validateMessage(QuestionApprovedMessageSchema, invalidMessage);
      expect(result.valid).toBe(false);
      expect(result.errors).toBeDefined();
    });
  });
});
