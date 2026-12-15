import type { Meta, StoryObj } from '@storybook/react';
import { DoDont } from '../../docs/DoDont';
import { Select } from './Select';

const TEAMS = [
  { value: 'atlas', label: 'Atlas (growth)' },
  { value: 'birch', label: 'Birch (payments)' },
  { value: 'cobalt', label: 'Cobalt (mobile)' },
  { value: 'delta', label: 'Delta (archived)', disabled: true },
];

const meta = {
  title: 'Components/Select',
  component: Select,
  args: { label: 'Team', placeholder: 'Choose a team', options: TEAMS },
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
          'A styled native `<select>`: it works with every keyboard, screen reader and mobile picker (A11Y-03). Use it for 5–15 options; fewer than 5 usually reads better as radio buttons.',
      },
    },
  },
} satisfies Meta<typeof Select>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const WithHint: Story = {
  args: { hint: 'The team that owns this project. They get its notifications.' },
};

export const WithError: Story = {
  args: { required: true, error: 'Choose a team so someone owns this project.' },
};

export const Disabled: Story = {
  args: { disabled: true, defaultValue: 'birch', placeholder: undefined },
};

export const DoAndDont: Story = {
  name: "Do / Don't",
  parameters: { controls: { disable: true } },
  render: () => (
    <DoDont
      rules={['FRM-03']}
      doExample={<Select label="Team" required options={TEAMS} placeholder="Choose a team" />}
      doCaption="Use the `required` prop. It adds “(required)” to the label the same way everywhere."
      dontExample={<Select label="Team *" options={TEAMS} placeholder="Choose a team" />}
      dontCaption="A lone asterisk is easy to miss and is read out as “star” by some screen readers."
    />
  ),
};
