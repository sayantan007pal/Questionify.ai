import type { Meta, StoryObj } from '@storybook/react';
import { mockJudge, mockStarterCode, mockTestCases } from '../mocks';
import { CodeBlock, JudgeScore, TestCaseList } from './Code';

const meta = { title: 'Patterns/Code', component: CodeBlock, args: { code: mockStarterCode } } satisfies Meta<typeof CodeBlock>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Code: Story = {};
export const WithRunResults: Story = { args: { title: 'Reference solution', results: { python: 'passed', javascript: 'passed', java: 'failed', cpp: 'passed', c: 'passed' } } };
export const CodeOnMobile: Story = { parameters: { viewport: { defaultViewport: 'mobile' } } };
export const TestCases: Story = { render: () => <TestCaseList cases={mockTestCases} /> };
export const Judge: Story = { render: () => <JudgeScore overall={mockJudge.overall} criteria={mockJudge.criteria} decision="approved" attempt={1} /> };
