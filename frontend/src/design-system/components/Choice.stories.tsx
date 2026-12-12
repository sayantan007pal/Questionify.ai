import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { ChipGroup, RadioCardGroup, SegmentedControl, Switch } from './Choice';

const meta = { title: 'Components/Choice', parameters: { layout: 'padded' } } satisfies Meta;
export default meta;
type Story = StoryObj;

/** Multiple choice — question types on the Generate form. */
export const Chips: Story = {
  render: function Render() {
    const [v, setV] = useState(['mcq', 'short_answer']);
    return (
      <ChipGroup
        label="Question types"
        value={v}
        onChange={setV}
        options={[
          { value: 'mcq', label: 'Multiple choice' },
          { value: 'short_answer', label: 'Short answer' },
          { value: 'long_answer', label: 'Long answer' },
          { value: 'true_false', label: 'True/False' },
          { value: 'fill_blank', label: 'Fill in the blank' },
        ]}
      />
    );
  },
};

/** Single choice with counts, scrolling sideways on phones — the Results filter. */
export const FilterChips: Story = {
  parameters: { viewport: { defaultViewport: 'mobile' } },
  render: function Render() {
    const [v, setV] = useState(['all']);
    return (
      <ChipGroup
        label="Filter"
        hideLabel
        mode="single"
        scroll
        value={v}
        onChange={setV}
        options={[
          { value: 'all', label: 'All', meta: 10 },
          { value: 'mcq', label: 'Multiple choice', meta: 5 },
          { value: 'short', label: 'Short answer', meta: 3 },
          { value: 'tf', label: 'True/False', meta: 2 },
        ]}
      />
    );
  },
};

export const Segmented: Story = {
  render: function Render() {
    const [v, setV] = useState('all');
    return (
      <div className="flex flex-col gap-4">
        <SegmentedControl label="Type" value={v} onChange={setV} options={[{ value: 'all', label: 'All' }, { value: 'text', label: 'Text' }, { value: 'coding', label: 'Coding' }]} />
        <SegmentedControl label="Kind" size="md" fullWidth value={v} onChange={setV} options={[{ value: 'all', label: 'All' }, { value: 'text', label: 'Text questions' }, { value: 'coding', label: 'Coding questions' }]} />
      </div>
    );
  },
};

/** Two columns on phones, four on desktop. */
export const RadioCards: Story = {
  render: function Render() {
    const [v, setV] = useState('auto');
    return (
      <RadioCardGroup
        label="Difficulty"
        value={v}
        onChange={setV}
        options={[
          { value: 'auto', label: 'Auto', description: 'The AI decides' },
          { value: 'easy', label: 'Easy', description: 'Recall and understanding' },
          { value: 'medium', label: 'Medium', description: 'Application and analysis' },
          { value: 'hard', label: 'Hard', description: 'Evaluation and synthesis' },
        ]}
      />
    );
  },
};

export const Toggle: Story = {
  render: function Render() {
    const [a, setA] = useState(true);
    const [b, setB] = useState(false);
    return (
      <div className="flex max-w-md flex-col gap-4">
        <Switch label="Run solutions on Judge0" description="A problem is approved only when every solution passes." checked={a} onChange={setA} />
        <Switch label="Check similarity" description="Flag problems close to ones you have." checked={b} onChange={setB} />
        <Switch label="Disabled" checked={false} onChange={() => undefined} disabled />
      </div>
    );
  },
};

/** An optional group says so after its label. */
export const ChipsWithNote: Story = {
  render: function Render() {
    const [v, setV] = useState<string[]>([]);
    return (
      <ChipGroup
        label="Problem domains"
        labelNote="optional"
        value={v}
        onChange={setV}
        options={[
          { value: 'dp', label: 'Dynamic programming' },
          { value: 'graphs', label: 'Graphs & trees' },
          { value: 'window', label: 'Sliding window' },
        ]}
      />
    );
  },
};
