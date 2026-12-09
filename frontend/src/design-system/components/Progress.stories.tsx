import type { Meta, StoryObj } from '@storybook/react';
import { PipelineStages, ProgressBar } from './Progress';

const meta = { title: 'Components/Progress', component: ProgressBar, args: { value: 55, label: 'Progress' } } satisfies Meta<typeof ProgressBar>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Bar: Story = { args: { showLabel: true, label: 'Overall progress', size: 'md' } };

export const Tones: Story = {
  render: () => (
    <div className="flex max-w-md flex-col gap-3">
      <ProgressBar value={55} label="Generating" tone="brand" />
      <ProgressBar value={66} label="Judging" tone="warning" />
      <ProgressBar value={100} label="Done" tone="success" />
      <ProgressBar value={20} label="Failed" tone="danger" />
    </div>
  ),
};

/** One segment per agent. From direction B · Workbench. */
export const Pipeline: Story = {
  render: () => (
    <div className="flex max-w-lg flex-col gap-6">
      <PipelineStages stages={[{ label: 'research', state: 'done' }, { label: 'generate', state: 'active', progress: 62, detail: '5/8' }, { label: 'judge', state: 'pending', detail: '4/8' }]} />
      <PipelineStages stages={[{ label: 'jd', state: 'done' }, { label: 'research', state: 'done' }, { label: 'generate', state: 'done' }, { label: 'judge', state: 'active', progress: 66, detail: '2/3' }]} />
      <PipelineStages stages={[{ label: 'research', state: 'done' }, { label: 'generate', state: 'failed' }, { label: 'judge', state: 'pending' }]} />
    </div>
  ),
};
