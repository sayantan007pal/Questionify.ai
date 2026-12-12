import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import type { CodingLanguage } from '@/types';
import { mockJudge, mockStarterCode, mockTestCases } from '../mocks';
import { CodeBlock, JudgeScore, TestCaseList } from './Code';

const meta = { title: 'Patterns/Code', component: CodeBlock, args: { code: mockStarterCode } } satisfies Meta<typeof CodeBlock>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Code: Story = {};
export const WithRunResults: Story = { args: { title: 'Reference solution', results: { python: 'passed', javascript: 'passed', java: 'failed', cpp: 'passed', c: 'passed' } } };
export const CodeOnMobile: Story = { parameters: { viewport: { defaultViewport: 'mobile' } } };
/** Two blocks sharing one language choice through `language` and `onLanguageChange`. */
export const SharedLanguage: Story = {
  render: function Render() {
    const [lang, setLang] = useState<CodingLanguage>('java');
    return (
      <div className="flex flex-col gap-4">
        <CodeBlock title="Starter code" code={mockStarterCode} language={lang} onLanguageChange={setLang} />
        <CodeBlock title="Reference solution" code={mockStarterCode} language={lang} onLanguageChange={setLang} />
      </div>
    );
  },
};
export const TestCases: Story = { render: () => <TestCaseList cases={mockTestCases} /> };
/** No hidden cases: no reveal toggle. A case's explanation shows under it. */
export const TestCasesAllVisible: Story = {
  render: () => <TestCaseList cases={[{ input: '5 6\n1 5 3 3 7', expectedOutput: '2', explanation: 'Pairs (1, 5) and (3, 3) sum to 6.', result: 'passed' }, { input: '1 10\n10', expectedOutput: '0', result: 'failed' }]} />,
};
export const Judge: Story = { render: () => <JudgeScore overall={mockJudge.overall} criteria={mockJudge.criteria} decision="approved" attempt={1} /> };
