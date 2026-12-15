import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { DoDont } from '../../docs/DoDont';
import { Stack } from '../../docs/Layout';
import { Checkbox } from './Checkbox';

const meta = {
  title: 'Components/Checkbox',
  component: Checkbox,
  args: { label: 'Email me when a task is assigned to me' },
  parameters: {
    docs: {
      description: {
        component:
          'A native checkbox with a 44 × 44 px hit area (A11Y-06). The whole row, including the label, toggles it. Supports an indeterminate state for “select all”.',
      },
    },
  },
} satisfies Meta<typeof Checkbox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const States: Story = {
  render: () => (
    <Stack gap="0">
      <Checkbox label="Unchecked" />
      <Checkbox label="Checked" defaultChecked />
      <Checkbox label="Indeterminate" indeterminate />
      <Checkbox label="Disabled" disabled />
      <Checkbox label="Disabled and checked" disabled defaultChecked />
    </Stack>
  ),
};

export const WithDescription: Story = {
  args: {
    label: 'Make this project private',
    description: 'Only people you invite can see it. You can change this later in settings.',
  },
};

export const WithError: Story = {
  args: {
    label: 'I have read the data retention policy',
    error: 'Confirm you have read the policy to continue.',
  },
};

function SelectAllDemo() {
  const items = ['Write launch post', 'Review pricing page', 'Update help center'];
  const [checked, setChecked] = useState<string[]>([items[0]]);
  const all = checked.length === items.length;
  const some = checked.length > 0 && !all;
  return (
    <Stack gap="0">
      <Checkbox
        label="Select all tasks"
        checked={all}
        indeterminate={some}
        onChange={() => setChecked(all ? [] : items)}
      />
      <div style={{ paddingInlineStart: 'var(--fw-space-8)' }}>
        {items.map((item) => (
          <Checkbox
            key={item}
            label={item}
            checked={checked.includes(item)}
            onChange={(event) =>
              setChecked((prev) => (event.target.checked ? [...prev, item] : prev.filter((i) => i !== item)))
            }
          />
        ))}
      </div>
    </Stack>
  );
}

export const SelectAll: Story = {
  name: 'Select all (indeterminate)',
  render: () => <SelectAllDemo />,
};

export const DoAndDont: Story = {
  name: "Do / Don't",
  parameters: { controls: { disable: true } },
  render: () => (
    <DoDont
      rules={['CNT-02', 'A11Y-06']}
      doExample={<Checkbox label="Email me a weekly summary" />}
      doCaption="Phrase the label so “checked” means yes. The label is part of the touch target."
      dontExample={<Checkbox label="Don't not send me emails" />}
      dontCaption="Double negatives make people stop and think about what checking the box will do."
    />
  ),
};
