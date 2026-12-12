import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { Select, TagInput, TextArea, TextField } from './Field';

const meta = {
  title: 'Components/Field',
  component: TextField,
  args: { label: 'Topic', labelNote: 'optional', placeholder: 'e.g. Operating systems' },
  decorators: [(S) => <div className="max-w-md"><S /></div>],
} satisfies Meta<typeof TextField>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Text: Story = {};
export const WithHint: Story = { args: { label: 'Number of questions', labelNote: undefined, type: 'number', defaultValue: 10, hint: '1–50' } };
export const WithError: Story = { args: { label: 'Email', labelNote: undefined, defaultValue: 'demo@', error: 'Enter a valid email address.' } };
export const Disabled: Story = { args: { disabled: true, defaultValue: 'Operating systems' } };

export const Textarea: Story = {
  render: function Render() {
    const [v, setV] = useState('Processes, threads and CPU scheduling…');
    return <TextArea label="Source material" showCount value={v} onChange={(e) => setV(e.target.value)} hint="Up to 50,000 characters." />;
  },
};

export const SelectField: Story = {
  render: () => (
    <Select
      label="Experience level"
      defaultValue="mid"
      options={[
        { value: 'junior', label: 'Junior' },
        { value: 'mid', label: 'Mid level' },
        { value: 'senior', label: 'Senior' },
        { value: 'lead', label: 'Lead' },
      ]}
    />
  ),
};

/** Type and press Enter (or leave the field) to add; each tag has a remove button. */
export const Tags: Story = {
  render: function Render() {
    const [v, setV] = useState(['Google', 'Stripe']);
    return <TagInput label="Target companies" labelNote="optional" value={v} onChange={setV} placeholder="e.g. Amazon" hint="Press Enter to add." />;
  },
};
