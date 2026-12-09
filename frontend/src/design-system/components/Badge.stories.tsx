import type { Meta, StoryObj } from '@storybook/react';
import { Badge, DifficultyBadge, QuestionTypeBadge, StatusBadge, type PipelineStatus } from './Badge';

const meta = {
  title: 'Components/Badge',
  component: Badge,
  args: { children: 'Edited', tone: 'warning' },
  argTypes: { tone: { control: 'inline-radio', options: ['neutral', 'brand', 'success', 'warning', 'danger', 'violet'] } },
} satisfies Meta<typeof Badge>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Mono: Story = { args: { mono: true, tone: 'neutral', children: 'coding' } };

export const Tones: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      {(['neutral', 'brand', 'success', 'warning', 'danger', 'violet'] as const).map((t) => (
        <Badge key={t} tone={t}>{t}</Badge>
      ))}
    </div>
  ),
};

const statuses: PipelineStatus[] = ['pending', 'clarifying', 'researching', 'generating', 'judging', 'executing', 'completed', 'approved', 'rejected', 'failed'];

/** Live states pulse so a running generation is obvious at a glance. */
export const Statuses: Story = {
  render: () => (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
      {statuses.map((s) => (
        <StatusBadge key={s} status={s} />
      ))}
    </div>
  ),
};

export const QuestionTypesAndDifficulty: Story = {
  render: () => (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {(['mcq', 'short_answer', 'long_answer', 'true_false', 'fill_blank'] as const).map((t) => (
          <QuestionTypeBadge key={t} type={t} />
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {(['mcq', 'short_answer', 'long_answer', 'true_false', 'fill_blank'] as const).map((t) => (
          <QuestionTypeBadge key={t} type={t} short />
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {(['auto', 'easy', 'medium', 'hard'] as const).map((d) => (
          <DifficultyBadge key={d} level={d} />
        ))}
      </div>
    </div>
  ),
};
