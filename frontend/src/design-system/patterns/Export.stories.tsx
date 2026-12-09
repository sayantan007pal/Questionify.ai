import type { Meta, StoryObj } from '@storybook/react';
import { fn } from '@storybook/test';
import { ExportBar, ExportButtons } from './Export';

const meta = { title: 'Patterns/Export', component: ExportButtons, args: { formats: ['pdf', 'docx', 'json', 'csv', 'txt'], onExport: fn() } } satisfies Meta<typeof ExportButtons>;
export default meta;
type Story = StoryObj<typeof meta>;

/** One button per format from 640px. */
export const Buttons: Story = {};
export const PreparingPdf: Story = { args: { busy: 'pdf' } };
/** Phones: a bar fixed to the bottom; Export opens a sheet of formats. */
export const MobileBar: Story = {
  parameters: { viewport: { defaultViewport: 'mobile' }, layout: 'fullscreen' },
  render: (args) => (
    <div className="q-root h-screen p-4 text-sm text-fg-muted">
      Page content…
      <ExportBar {...args} secondary={{ label: 'Select', onClick: () => undefined }} />
    </div>
  ),
};
