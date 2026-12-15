import type { Meta, StoryObj } from '@storybook/react';
import { fn } from '@storybook/test';
import { DoDont } from '../../docs/DoDont';
import { Row } from '../../docs/Layout';
import { CopyIcon, MoreIcon, PencilIcon, TrashIcon } from '../../icons';
import { IconButton } from './IconButton';

const meta = {
  title: 'Components/IconButton',
  component: IconButton,
  args: { label: 'Edit task', icon: <PencilIcon />, variant: 'ghost', onClick: fn() },
  argTypes: {
    icon: { control: false },
    variant: { control: 'inline-radio', options: ['ghost', 'secondary', 'destructive'] },
  },
  parameters: {
    docs: {
      description: {
        component:
          'A 44 × 44 px icon-only button (A11Y-06). `label` is required (BTN-03): screen readers read it and sighted users see it as a tooltip on hover or focus.',
      },
    },
  },
} satisfies Meta<typeof IconButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: (args) => (
    <Row>
      <IconButton {...args} variant="ghost" label="Edit task" icon={<PencilIcon />} />
      <IconButton {...args} variant="secondary" label="Copy link" icon={<CopyIcon />} />
      <IconButton {...args} variant="destructive" label="Delete task" icon={<TrashIcon />} />
    </Row>
  ),
};

export const RowActions: Story = {
  name: 'In a list row',
  render: (args) => (
    <Row gap="1">
      <IconButton {...args} label="Edit task" icon={<PencilIcon />} />
      <IconButton {...args} label="Copy link to task" icon={<CopyIcon />} />
      <IconButton {...args} label="More actions" icon={<MoreIcon />} />
    </Row>
  ),
};

export const DoAndDont: Story = {
  name: "Do / Don't",
  parameters: { controls: { disable: true } },
  render: () => (
    <DoDont
      rules={['BTN-03', 'BTN-02']}
      doExample={<IconButton label="Delete task" icon={<TrashIcon />} />}
      doCaption="The label names the action with a verb: “Delete task”."
      dontExample={<IconButton label="Trash" icon={<TrashIcon />} />}
      dontCaption="“Trash” names the icon, not the action. A screen reader user hears “Trash, button”."
    />
  ),
};
