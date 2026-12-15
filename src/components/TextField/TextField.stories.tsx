import type { Meta, StoryObj } from '@storybook/react';
import { DoDont } from '../../docs/DoDont';
import { Stack } from '../../docs/Layout';
import { TextField } from './TextField';

const meta = {
  title: 'Components/TextField',
  component: TextField,
  args: { label: 'Project name', placeholder: 'e.g. Spring launch' },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 'var(--fw-size-modal-sm)' }}>
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'A labelled text input. `label` is required (FRM-01). Hints and errors are linked to the input with `aria-describedby`, so screen readers read them. Errors say what happened and how to fix it (FRM-02).',
      },
    },
  },
} satisfies Meta<typeof TextField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const WithHint: Story = {
  args: { label: 'Workspace URL', hint: 'Lowercase letters, numbers and dashes. You can change it later.', placeholder: 'e.g. north-team' },
};

export const Required: Story = {
  args: { label: 'Email address', type: 'email', required: true, autoComplete: 'email', placeholder: undefined },
};

export const WithError: Story = {
  args: {
    label: 'Due date',
    type: 'date',
    defaultValue: '2020-01-01',
    error: 'Pick a due date after today.',
    placeholder: undefined,
  },
};

export const Disabled: Story = {
  args: { label: 'Project ID', defaultValue: 'PRJ-1042', disabled: true, hint: 'Set automatically. It cannot be changed.' },
};

export const DoAndDont: Story = {
  name: "Do / Don't",
  parameters: { controls: { disable: true } },
  render: () => (
    <Stack gap="8">
      <DoDont
        rules={['FRM-02', 'CNT-02']}
        doExample={<TextField label="Due date" type="date" defaultValue="2020-01-01" error="Pick a due date after today." />}
        doCaption="Says what is wrong and how to fix it, in plain words."
        dontExample={<TextField label="Due date" type="date" defaultValue="2020-01-01" error="Invalid input (ERR_422)." />}
        dontCaption="“Invalid input” does not say what is invalid or what to do. Error codes alone mean nothing to people."
      />
      <DoDont
        rules={['FRM-01']}
        doExample={<TextField label="Project name" placeholder="e.g. Spring launch" />}
        doCaption="A visible label, with an example in the placeholder."
        dontExample={<TextField label="" aria-label="Project name" placeholder="Project name" />}
        dontCaption="Placeholder as label: it disappears as soon as someone types, so they forget what the field was."
      />
    </Stack>
  ),
};
