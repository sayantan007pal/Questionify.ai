import { describe, expect, it } from '@jest/globals';
import type { JDRequirements } from '@/types';
import { codingMissing, codingRequest, parseCodingCount, textRequest } from './generateRequest';

describe('parseCodingCount', () => {
  it('clamps to 1–15 and keeps the fallback for empty or invalid input', () => {
    expect(parseCodingCount('7', 5)).toBe(7);
    expect(parseCodingCount('40', 5)).toBe(15);
    expect(parseCodingCount('0', 5)).toBe(1);
    expect(parseCodingCount('', 9)).toBe(9);
    expect(parseCodingCount('abc', 9)).toBe(9);
  });
});

describe('textRequest', () => {
  const form = {
    sourceContent: 'x'.repeat(60),
    topic: '',
    useCase: '',
    difficulty: 'auto' as const,
    questionTypes: ['mcq' as const],
    questionsCount: 10,
    additionalInstructions: '',
  };

  it('fills topic and use case defaults', () => {
    expect(textRequest(form).requirements).toEqual({
      topic: 'Auto-detect',
      useCase: 'General Assessment',
      difficultyLevel: 'auto',
      questionTypes: ['mcq'],
      questionsPerFile: 10,
      additionalInstructions: '',
    });
  });

  it('keeps what the user typed', () => {
    const r = textRequest({ ...form, topic: 'OS', useCase: 'Quiz' });
    expect(r.requirements.topic).toBe('OS');
    expect(r.requirements.useCase).toBe('Quiz');
    expect(r.sourceContent).toBe(form.sourceContent);
  });
});

describe('codingRequest', () => {
  const req: JDRequirements = {
    companies: [],
    targetRole: 'Backend engineer',
    experienceLevel: 'mid',
    requiredSkills: ['Graphs'],
    preferredLanguages: ['python'],
    problemDomains: [],
    difficultyLevel: 'auto',
    questionsCount: 5,
  };

  it('drops a blank JD and trims a real one', () => {
    expect(codingRequest('   ', req)).toEqual({ jdText: undefined, jdRequirements: req });
    expect(codingRequest('  We hire  ', req).jdText).toBe('We hire');
  });
});

describe('codingMissing', () => {
  it('lists the role and skills when missing', () => {
    expect(codingMissing(' ', [])).toEqual(['Enter a role.', 'Add at least one required skill.']);
    expect(codingMissing('SWE', ['Arrays'])).toEqual([]);
  });
});
