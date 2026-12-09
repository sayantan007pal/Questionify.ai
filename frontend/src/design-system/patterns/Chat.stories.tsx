import type { Meta, StoryObj } from '@storybook/react';
import { fn } from '@storybook/test';
import { mockConversation, mockUser } from '../mocks';
import { ChatComposer, ChatMessage, TypingIndicator } from './Chat';

const meta = { title: 'Patterns/Chat', component: ChatComposer, args: { onSend: fn(), hint: 'Enter sends · Shift + Enter for a new line' } } satisfies Meta<typeof ChatComposer>;
export default meta;
type Story = StoryObj<typeof meta>;

/** AI turns render Markdown (the current app shows raw **asterisks**). */
export const Conversation: Story = {
  render: (args) => (
    <div className="flex max-w-2xl flex-col gap-5">
      {mockConversation.map((m, i) => (
        <ChatMessage key={i} message={m} userName={mockUser.name} />
      ))}
      <TypingIndicator />
      <ChatComposer {...args} />
    </div>
  ),
};
export const Composer: Story = {};
export const ComposerDisabled: Story = { args: { disabled: true } };
