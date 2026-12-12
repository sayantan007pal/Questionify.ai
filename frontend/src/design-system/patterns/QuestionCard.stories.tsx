import type { Meta, StoryObj } from '@storybook/react';
import { fn } from '@storybook/test';
import { mockQuestions } from '../mocks';
import { QuestionCard } from './QuestionCard';

const meta = {
  title: 'Patterns/Question card',
  component: QuestionCard,
  args: { question: mockQuestions[0], index: 1, defaultExpanded: true, onEdit: fn(), onRegenerate: fn(), onCopy: fn(), onDelete: fn() },
  decorators: [(S) => <div className="max-w-3xl"><S /></div>],
} satisfies Meta<typeof QuestionCard>;
export default meta;
type Story = StoryObj<typeof meta>;

export const MultipleChoice: Story = {};
export const ShortAnswerEdited: Story = { args: { question: mockQuestions[1], index: 2 } };
export const TrueFalse: Story = { args: { question: mockQuestions[2], index: 3 } };
export const Collapsed: Story = { args: { defaultExpanded: false } };
export const Selectable: Story = { args: { defaultExpanded: false, selectable: true, selected: true } };
export const Regenerating: Story = { args: { regenerating: true } };
export const Mobile: Story = { parameters: { viewport: { defaultViewport: 'mobile' } } };
