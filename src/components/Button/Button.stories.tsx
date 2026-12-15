import type { Meta, StoryObj } from '@storybook/react';
import { fn } from '@storybook/test';
import { DoDont } from '../../docs/DoDont';
import { Row, Stack } from '../../docs/Layout';
import { PlusIcon, TrashIcon } from '../../icons';
import { Button } from './Button';

const meta = {
  title: 'Components/Button',
  component: Button,
  args: { children: 'Save changes', variant: 'secondary', size: 'md', onClick: fn() },
  argTypes: {
    variant: { control: 'inline-radio', options: ['primary', 'secondary', 'ghost', 'destructive'] },
    size: { control: 'inline-radio', options: ['md', 'lg'] },
    iconStart: { control: false },
    iconEnd: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          'Buttons trigger actions. Use **one primary per view** (BTN-01), label with a **verb** (BTN-02), and only use `destructive` behind a confirmation (DST-01). Medium buttons are 44 px tall (A11Y-06).',
      },
    },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: (args) => (
    <Row>
      <Button {...args} variant="primary">
        Create project
      </Button>
      <Button {...args} variant="secondary">
        Save draft
      </Button>
      <Button {...args} variant="ghost">
        Preview
      </Button>
      <Button {...args} variant="destructive">
        Delete project
      </Button>
    </Row>
  ),
};

export const Sizes: Story = {
  render: (args) => (
    <Row>
      <Button {...args} size="md" variant="primary">
        Medium (default)
      </Button>
      <Button {...args} size="lg" variant="primary">
        Large, for hero actions
      </Button>
    </Row>
  ),
};

export const WithIcons: Story = {
  render: (args) => (
    <Row>
      <Button {...args} variant="primary" iconStart={<PlusIcon />}>
        Add task
      </Button>
      <Button {...args} variant="destructive" iconStart={<TrashIcon />}>
        Delete task
      </Button>
    </Row>
  ),
};

export const States: Story = {
  render: (args) => (
    <Row>
      <Button {...args} variant="primary" loading>
        Saving changes
      </Button>
      <Button {...args} variant="primary" disabled>
        Publish
      </Button>
      <Button {...args} variant="secondary" disabled>
        Export
      </Button>
    </Row>
  ),
};

export const DoAndDont: Story = {
  name: "Do / Don't",
  parameters: { controls: { disable: true } },
  render: () => (
    <Stack gap="8">
      <DoDont
        rules={['BTN-01']}
        doExample={
          <>
            <Button variant="secondary">Save draft</Button>
            <Button variant="primary">Publish post</Button>
          </>
        }
        doCaption="One primary button for the main thing people came to do. Other actions are secondary."
        dontExample={
          <>
            <Button variant="primary">Save draft</Button>
            <Button variant="primary">Publish post</Button>
          </>
        }
        dontCaption="Two primary buttons compete. People have to stop and work out which one matters."
      />
      <DoDont
        rules={['BTN-02', 'CNT-01']}
        doExample={<Button variant="primary">Send invite</Button>}
        doCaption="A sentence-case verb that says exactly what will happen."
        dontExample={<Button variant="primary">OK</Button>}
        dontCaption="“OK”, “Yes” and “Submit” do not say what happens next."
      />
      <DoDont
        rules={['DST-01']}
        doExample={<Button variant="destructive">Delete project</Button>}
        doCaption="Destructive actions use the destructive variant and open a ConfirmDialog."
        dontExample={<Button variant="primary">Delete project</Button>}
        dontCaption="A primary (green) delete button looks safe and fires straight away."
      />
    </Stack>
  ),
};
