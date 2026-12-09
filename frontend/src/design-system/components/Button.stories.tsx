import type { Meta, StoryObj } from '@storybook/react';
import { fn } from '@storybook/test';
import { Download, Plus, RefreshCw, Settings } from 'lucide-react';
import { Button, IconButton } from './Button';

const meta = {
  title: 'Components/Button',
  component: Button,
  args: { children: 'New generation', onClick: fn() },
  argTypes: {
    variant: { control: 'inline-radio', options: ['primary', 'secondary', 'ghost', 'danger'] },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
  },
} satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { leftIcon: <Plus className="h-4 w-4" /> } };
export const Secondary: Story = { args: { variant: 'secondary', children: 'Edit requirements' } };
export const Ghost: Story = { args: { variant: 'ghost', children: 'Cancel' } };
export const Danger: Story = { args: { variant: 'danger', children: 'Delete generation' } };
export const Loading: Story = { args: { loading: true, children: 'Preparing PDF' } };
export const FullWidthOnMobile: Story = {
  args: { size: 'lg', fullWidth: true, leftIcon: <Download className="h-[18px] w-[18px]" />, children: 'Export' },
  parameters: { viewport: { defaultViewport: 'mobile' } },
};

export const AllVariants: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      {(['sm', 'md', 'lg'] as const).map((size) => (
        <div key={size} className="flex flex-wrap items-center gap-3">
          <Button size={size} leftIcon={<Plus className="h-4 w-4" />}>Primary</Button>
          <Button size={size} variant="secondary" leftIcon={<RefreshCw className="h-4 w-4" />}>Secondary</Button>
          <Button size={size} variant="ghost">Ghost</Button>
          <Button size={size} variant="danger">Danger</Button>
          <Button size={size} disabled>Disabled</Button>
          <Button size={size} loading>Loading</Button>
        </div>
      ))}
    </div>
  ),
};

export const IconButtons: Story = {
  render: () => (
    <div className="flex items-center gap-2">
      <IconButton label="Settings" icon={<Settings className="h-[18px] w-[18px]" />} />
      <IconButton label="Settings" variant="secondary" icon={<Settings className="h-[18px] w-[18px]" />} />
      <IconButton label="Settings (touch size)" size="lg" variant="secondary" icon={<Settings className="h-5 w-5" />} />
    </div>
  ),
};
