import type { Meta, StoryObj } from '@storybook/react';
import { Button } from './Button';
import { Card, CardHeader, StatGroup } from './Card';

const meta = { title: 'Components/Card', component: Card } satisfies Meta<typeof Card>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <Card padding="lg" className="flex max-w-xl flex-col gap-4">
      <CardHeader title="Requirements" description="What the questions should cover." actions={<Button size="sm" variant="secondary">Edit</Button>} />
      <p className="text-sm text-fg-muted">Card body.</p>
    </Card>
  ),
};

/** Four across from 1024px, two on phones. */
export const Stats: Story = {
  render: () => (
    <StatGroup
      stats={[
        { label: 'Generations', value: 24, note: '3 this week' },
        { label: 'Approved questions', value: 312, note: '94% pass first time', noteTone: 'success' },
        { label: 'Running', value: 2, note: '1 text · 1 coding' },
        { label: 'Avg. judge score', value: '8.4', note: 'Last 30 days' },
      ]}
    />
  ),
};

export const StatsCompact: Story = {
  parameters: { viewport: { defaultViewport: 'mobile' } },
  render: () => (
    <StatGroup compact stats={[{ label: 'Approved', value: 10 }, { label: 'Rewritten', value: 1 }, { label: 'Score', value: '8.6' }]} />
  ),
};
