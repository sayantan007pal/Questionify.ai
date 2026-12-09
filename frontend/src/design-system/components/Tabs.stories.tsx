import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { FileCode2, History, ListChecks, ScrollText } from 'lucide-react';
import { TabPanel, Tabs } from './Tabs';

const meta = { title: 'Components/Tabs', component: Tabs } satisfies Meta<typeof Tabs>;
export default meta;

/** On phones the row scrolls sideways rather than wrapping. */
export const Default: StoryObj = {
  render: function Render() {
    const [v, setV] = useState('problem');
    return (
      <div className="flex flex-col gap-4">
        <Tabs
          label="Sections"
          value={v}
          onChange={setV}
          items={[
            { value: 'problem', label: 'Problem', icon: <ScrollText className="h-4 w-4" /> },
            { value: 'solutions', label: 'Solutions', icon: <FileCode2 className="h-4 w-4" />, meta: 5 },
            { value: 'tests', label: 'Tests', icon: <ListChecks className="h-4 w-4" />, meta: 4 },
            { value: 'history', label: 'Judge', icon: <History className="h-4 w-4" /> },
          ]}
        />
        {['problem', 'solutions', 'tests', 'history'].map((t) => (
          <TabPanel key={t} value={t} active={v === t} className="text-sm text-fg-muted">
            Panel: {t}
          </TabPanel>
        ))}
      </div>
    );
  },
};
