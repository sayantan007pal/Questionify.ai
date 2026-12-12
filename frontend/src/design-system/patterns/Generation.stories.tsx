import type { Meta, StoryObj } from '@storybook/react';
import { Code2, FileText } from 'lucide-react';
import { codingStages, mockGenerations, textStages } from '../mocks';
import { GenerationTable, PipelineCard, StartCard } from './Generation';

const meta = { title: 'Patterns/Generation', component: GenerationTable } satisfies Meta<typeof GenerationTable>;
export default meta;
type Story = StoryObj<typeof meta>;

/** A table from 768px; a stacked list below, so nothing overlaps on phones. */
export const Table: Story = { args: { rows: mockGenerations.slice(2), onRetry: () => undefined } };
export const TableOnMobile: Story = { ...Table, parameters: { viewport: { defaultViewport: 'mobile' } } };

/** `canRetry` limits Retry to the failed rows that can restart (here: text only). */
export const TableWithCanRetry: Story = {
  args: { rows: [...mockGenerations.slice(2), { ...mockGenerations[1], id: 'gen_c2f7', status: 'failed', errorMessage: 'JD analysis failed.' }], onRetry: () => undefined, canRetry: (r) => r.kind === 'text' },
};

/** A restart in flight: Retry shows a spinner and can't be pressed again. */
export const TableRetrying: Story = { args: { ...Table.args, retryingIds: ['gen_51bb'] } };

/** Live pipeline cards (from direction B · Workbench). */
export const LivePipeline: Story = {
  args: { rows: [] },
  render: () => (
    <div className="grid gap-4 xl:grid-cols-2">
      <PipelineCard generation={mockGenerations[0]} stages={textStages} facts={[{ label: 'in review', value: 1 }]} />
      <PipelineCard generation={mockGenerations[1]} stages={codingStages} facts={[{ label: 'languages passing', value: 5 }]} />
    </div>
  ),
};

export const StartCards: Story = {
  args: { rows: [] },
  render: () => (
    <div className="grid gap-4 md:grid-cols-2">
      <StartCard href="/generate" icon={<FileText className="h-5 w-5" />} title="Text questions from your material" description="Paste notes or a chapter. MCQ, short and long answer, true/false, fill in the blank." />
      <StartCard href="/generate-coding" tone="success" icon={<Code2 className="h-5 w-5" />} title="Coding questions from a job description" description="Problems with test cases and solutions in five languages." />
    </div>
  ),
};
