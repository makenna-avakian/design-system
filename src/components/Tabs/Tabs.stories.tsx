import type { Meta, StoryObj } from '@storybook/react';
import { fn } from '@storybook/test';
import { DoDont } from '../../docs/DoDont';
import { Badge } from '../Badge/Badge';
import { Tabs, type TabItem } from './Tabs';

const ITEMS: TabItem[] = [
  { id: 'overview', label: 'Overview', content: 'Spring launch is due 14 April. 9 of 12 tasks are done.' },
  {
    id: 'tasks',
    label: 'Tasks',
    badge: <Badge tone="warning">3 overdue</Badge>,
    content: 'Write launch post · Review pricing page · Update help center',
  },
  { id: 'files', label: 'Files', content: 'No files yet. Drag files here to share them with the team.' },
  { id: 'billing', label: 'Billing', content: 'Billing is managed by your workspace admin.', disabled: true },
];

const meta = {
  title: 'Components/Tabs',
  component: Tabs,
  args: { items: ITEMS, label: 'Project sections', onChange: fn() },
  argTypes: { items: { control: false } },
  parameters: {
    docs: {
      description: {
        component:
          'Switches between views of the same thing. Keyboard: Tab into the list, arrow keys between tabs, Home/End to jump (A11Y-03). Tabs are 44 px tall (A11Y-06).',
      },
    },
  },
} satisfies Meta<typeof Tabs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const StartOnSecondTab: Story = {
  args: { defaultValue: 'tasks' },
};

export const DoAndDont: Story = {
  name: "Do / Don't",
  parameters: { controls: { disable: true } },
  render: () => (
    <DoDont
      rules={['CNT-01']}
      doExample={<Tabs label="Example" items={ITEMS.slice(0, 3)} />}
      doCaption="Short, sentence-case nouns for views of the same project."
      dontExample={
        <Tabs
          label="Counter-example"
          items={[
            { id: 'a', label: 'Project Overview Information', content: '…' },
            { id: 'b', label: 'Go To Settings', content: '…' },
          ]}
        />
      }
      dontCaption="Title Case, long labels, and a tab that is really a navigation link."
    />
  ),
};
