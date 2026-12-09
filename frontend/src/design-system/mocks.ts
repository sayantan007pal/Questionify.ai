/**
 * Sample data for stories and screen templates.
 * Shapes follow src/types so the same components take real API data.
 */
import type { ConversationMessage, Question } from '@/types';
import type { GenerationSummary } from './patterns/Generation';
import type { PipelineStage } from './components/Progress';
import type { TestCaseView, JudgeCriterion } from './patterns/Code';

export const mockUser = { name: 'Demo User', email: 'demo@example.com' };

const at = '2026-12-09T09:30:00.000Z';

export const mockGenerations: GenerationSummary[] = [
  { id: 'gen_8f21', kind: 'text', title: 'Photosynthesis', subtitle: 'Practice quiz · Auto difficulty', status: 'generating', approved: 4, total: 8, updated: 'Just now', href: '/generate/gen_8f21/progress' },
  { id: 'gen_c1a9', kind: 'coding', title: 'Backend Engineer — Acme', subtitle: 'Mid level · 3 problems', status: 'judging', approved: 2, total: 3, updated: '6 min ago', href: '/generate-coding/gen_c1a9/progress' },
  { id: 'gen_7d02', kind: 'text', title: 'Operating Systems', subtitle: 'University mid-term exam · Medium', status: 'completed', approved: 10, total: 10, updated: '2 min ago', href: '/generate/gen_7d02/results' },
  { id: 'gen_51bb', kind: 'text', title: 'Linear Algebra', subtitle: 'Weekly quiz · Easy', status: 'failed', approved: 1, total: 5, updated: 'Yesterday', href: '/generate/gen_51bb', errorMessage: 'The model timed out. Your settings are saved — retry to continue.' },
  { id: 'gen_0e44', kind: 'text', title: 'Data Structures — Trees and Heaps', subtitle: 'Final exam · Hard', status: 'completed', approved: 15, total: 15, updated: 'Dec 6', href: '/generate/gen_0e44/results' },
  { id: 'gen_a3f0', kind: 'coding', title: 'Frontend Engineer — Globex', subtitle: 'Senior · 5 problems', status: 'completed', approved: 5, total: 5, updated: 'Dec 4', href: '/generate-coding/gen_a3f0/results' },
];

export const textStages: PipelineStage[] = [
  { label: 'research', state: 'done' },
  { label: 'generate', state: 'active', progress: 62, detail: '5/8' },
  { label: 'judge', state: 'active', progress: 50, detail: '4/8' },
];

export const codingStages: PipelineStage[] = [
  { label: 'jd', state: 'done' },
  { label: 'research', state: 'done' },
  { label: 'generate', state: 'done' },
  { label: 'judge', state: 'active', progress: 66, detail: '2/3' },
];

const q = (p: Partial<Question> & Pick<Question, 'id' | 'content' | 'type'>): Question => ({
  generationId: 'gen_7d02',
  difficulty: 'medium',
  concept: '',
  isEdited: false,
  order: 0,
  createdAt: at,
  updatedAt: at,
  ...p,
});

export const mockQuestions: Question[] = [
  q({
    id: 'q1',
    type: 'mcq',
    concept: 'CPU scheduling',
    content: 'Which scheduling algorithm can cause starvation of long processes?',
    options: [
      { text: 'Round Robin', isCorrect: false },
      { text: 'Shortest Job First', isCorrect: true },
      { text: 'First-Come, First-Served', isCorrect: false },
      { text: 'Multilevel feedback queue', isCorrect: false },
    ],
    explanation: 'SJF always favours shorter jobs, so a long job can wait indefinitely while short ones keep arriving.',
  }),
  q({
    id: 'q2',
    type: 'short_answer',
    concept: 'Deadlocks',
    isEdited: true,
    content: 'Explain the four Coffman conditions for deadlock.',
    correctAnswer: 'Mutual exclusion, hold and wait, no preemption, and circular wait must all hold at once.',
  }),
  q({ id: 'q3', type: 'true_false', difficulty: 'easy', concept: 'Memory', content: 'Paging eliminates external fragmentation.', correctAnswer: 'True', explanation: 'Fixed-size frames mean any free frame fits any page.' }),
  q({
    id: 'q4',
    type: 'mcq',
    difficulty: 'hard',
    concept: 'Deadlocks',
    content: 'Three processes each need 2 units of one resource. What is the fewest units that guarantees no deadlock?',
    options: [
      { text: '3', isCorrect: false },
      { text: '4', isCorrect: true },
      { text: '5', isCorrect: false },
      { text: '6', isCorrect: false },
    ],
    explanation: 'With n(k−1)+1 = 3·1+1 = 4 units, at least one process can always finish.',
  }),
  q({ id: 'q5', type: 'fill_blank', concept: 'Memory', content: 'The ____ translates logical addresses to physical addresses at run time.', correctAnswer: 'Memory management unit (MMU)' }),
  q({ id: 'q6', type: 'long_answer', difficulty: 'hard', concept: 'Virtual memory', content: 'Compare LRU and FIFO page replacement, and explain why FIFO can suffer from Belady’s anomaly.' }),
];

export const mockConversation: ConversationMessage[] = [
  { role: 'assistant', timestamp: at, content: 'Your material covers **CPU scheduling**, **deadlocks** and **paging**. Two quick questions:\n\n1. Who will take this test?\n2. Should questions lean conceptual or numerical?' },
  { role: 'user', timestamp: at, content: 'Second-year CS undergrads, mostly conceptual with a couple of numericals.' },
  { role: 'assistant', timestamp: at, content: 'Got it. I’ll write **10 medium questions**: 5 multiple choice, 3 short answer and 2 true/false, with two numerical problems on deadlock avoidance. Ready when you are.' },
];

export const mockStarterCode = {
  python: 'import sys\n\ndef solve(nums: list[int], target: int) -> int:\n    # Return the number of pairs that sum to target\n    pass\n\nif __name__ == "__main__":\n    data = sys.stdin.read().split()\n    n, target = int(data[0]), int(data[1])\n    print(solve(list(map(int, data[2:2 + n])), target))',
  javascript: "const lines = require('fs').readFileSync(0, 'utf8').trim().split(/\\s+/).map(Number);\n\nfunction solve(nums, target) {\n  // Return the number of pairs that sum to target\n}\n\nconst [n, target, ...nums] = lines;\nconsole.log(solve(nums.slice(0, n), target));",
  java: 'import java.util.*;\n\npublic class Main {\n    static long solve(int[] nums, int target) {\n        // Return the number of pairs that sum to target\n        return 0;\n    }\n}',
  cpp: '#include <bits/stdc++.h>\nusing namespace std;\n\nlong long solve(vector<int>& nums, int target) {\n    // Return the number of pairs that sum to target\n    return 0;\n}',
  c: '#include <stdio.h>\n\nlong long solve(int *nums, int n, int target) {\n    /* Return the number of pairs that sum to target */\n    return 0;\n}',
};

export const mockTestCases: TestCaseView[] = [
  { input: '5 6\n1 5 3 3 7', expectedOutput: '2', result: 'passed' },
  { input: '4 4\n2 2 2 2', expectedOutput: '6', result: 'passed' },
  { input: '100000 0\n…', expectedOutput: '4999950000', hidden: true, result: 'passed' },
  { input: '1 10\n10', expectedOutput: '0', hidden: true, result: 'passed' },
];

export const mockJudge: { overall: number; criteria: JudgeCriterion[] } = {
  overall: 8.4,
  criteria: [
    { label: 'JD alignment', score: 8.0, weight: 25 },
    { label: 'Uniqueness', score: 9.0, weight: 20 },
    { label: 'Problem clarity', score: 8.5, weight: 15 },
    { label: 'Test case quality', score: 7.5, weight: 15 },
    { label: 'Solution correctness', score: 9.5, weight: 15 },
    { label: 'Difficulty match', score: 7.0, weight: 10 },
  ],
};
