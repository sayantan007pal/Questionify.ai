import type { Meta, StoryObj } from '@storybook/react';
import { FileText, Plus } from 'lucide-react';
import { Button } from './Button';
import { Avatar, EmptyState, Logo, Stepper } from './Misc';

const meta = { title: 'Components/Identity & feedback', parameters: { layout: 'padded' } } satisfies Meta;
export default meta;
type Story = StoryObj;

export const LogoAndAvatar: Story = {
  render: () => (
    <div className="flex items-center gap-6">
      <Logo />
      <Logo compact />
      <Avatar name="Demo User" />
      <Avatar name="Ada Lovelace" size="sm" />
    </div>
  ),
};

/** Labels collapse to the current step on phones. */
export const StepperStory: Story = {
  name: 'Stepper',
  render: () => (
    <div className="flex flex-col gap-4">
      <Stepper steps={['Source', 'Clarify', 'Generate']} current={0} />
      <Stepper steps={['Source', 'Clarify', 'Generate']} current={1} />
      <Stepper steps={['Source', 'Clarify', 'Generate']} current={2} />
    </div>
  ),
};

export const Empty: Story = {
  render: () => (
    <EmptyState icon={<FileText className="h-5 w-5" />} title="No generations yet" description="Paste some notes or a job description to write your first set of questions." action={<Button leftIcon={<Plus className="h-4 w-4" />}>New generation</Button>} />
  ),
};
