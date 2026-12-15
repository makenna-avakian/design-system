import type { Meta, StoryObj } from '@storybook/react';
import { fn } from '@storybook/test';
import { useState } from 'react';
import { DoDont } from '../../docs/DoDont';
import { Stack } from '../../docs/Layout';
import { Button } from '../Button/Button';
import { Select } from '../Select/Select';
import { TextField } from '../TextField/TextField';
import { Modal, type ModalProps } from './Modal';

interface ModalDemoProps extends ModalProps {
  triggerLabel?: string;
  /** Label of the single primary button in the footer (BTN-01, BTN-02). */
  primaryLabel: string;
}

/** Story wrapper: owns the open state, like a real parent component would. */
function ModalDemo({ triggerLabel = 'Create project', primaryLabel, ...args }: ModalDemoProps) {
  const [open, setOpen] = useState(false);
  const close = () => {
    setOpen(false);
    args.onClose();
  };
  return (
    <>
      <Button variant="primary" onClick={() => setOpen(true)}>
        {triggerLabel}
      </Button>
      <Modal
        {...args}
        open={open}
        onClose={close}
        footer={
          <>
            <Button variant="secondary" onClick={close}>
              Cancel
            </Button>
            <Button variant="primary" onClick={close}>
              {primaryLabel}
            </Button>
          </>
        }
      />
    </>
  );
}

const meta = {
  title: 'Components/Modal',
  component: Modal,
  args: {
    open: false,
    onClose: fn(),
    title: 'Create a project',
    description: 'Projects group tasks, owners and due dates. You can change these details later.',
    size: 'md',
  },
  argTypes: { open: { control: false }, footer: { control: false }, children: { control: false } },
  render: (args) => (
    <ModalDemo {...args} primaryLabel="Create project">
      <Stack gap="4">
        <TextField label="Project name" placeholder="e.g. Spring launch" required />
        <Select
          label="Team"
          placeholder="Choose a team"
          options={[
            { value: 'atlas', label: 'Atlas' },
            { value: 'birch', label: 'Birch' },
          ]}
        />
      </Stack>
    </ModalDemo>
  ),
  parameters: {
    docs: {
      description: {
        component:
          'A dialog for a focused task, built on the native `<dialog>` element. Focus moves into the dialog, stays there while it is open, and returns to the button that opened it. Escape closes it (A11Y-03). For “are you sure?” questions use **ConfirmDialog**.',
      },
      story: { inline: false, iframeHeight: 520 },
    },
  },
} satisfies Meta<typeof Modal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Small: Story = {
  args: { size: 'sm', title: 'Rename project', description: undefined },
  render: (args) => (
    <ModalDemo {...args} triggerLabel="Rename project" primaryLabel="Save name">
      <TextField label="Project name" defaultValue="Spring launch" />
    </ModalDemo>
  ),
};

export const DoAndDont: Story = {
  name: "Do / Don't",
  parameters: { controls: { disable: true } },
  render: () => (
    <DoDont
      rules={['BTN-01', 'BTN-02']}
      doExample={
        <>
          <Button variant="secondary">Cancel</Button>
          <Button variant="primary">Create project</Button>
        </>
      }
      doCaption="Dialog footer: Cancel, then one primary button whose label matches the title's verb."
      dontExample={
        <>
          <Button variant="primary">Cancel</Button>
          <Button variant="primary">OK</Button>
        </>
      }
      dontCaption="Two primaries, and “OK” does not say what it does."
    />
  ),
};
