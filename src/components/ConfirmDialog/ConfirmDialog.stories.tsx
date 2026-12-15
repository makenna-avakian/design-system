import type { Meta, StoryObj } from '@storybook/react';
import { fn } from '@storybook/test';
import { useState } from 'react';
import { DoDont } from '../../docs/DoDont';
import { Button } from '../Button/Button';
import { ConfirmDialog, type ConfirmDialogProps } from './ConfirmDialog';

function ConfirmDemo({ triggerLabel, ...args }: ConfirmDialogProps & { triggerLabel: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant={args.tone === 'default' ? 'secondary' : 'destructive'} onClick={() => setOpen(true)}>
        {triggerLabel}
      </Button>
      <ConfirmDialog
        {...args}
        open={open}
        onCancel={() => {
          args.onCancel();
          setOpen(false);
        }}
        onConfirm={async () => {
          await args.onConfirm();
          // Pretend to call the server so the loading state is visible.
          await new Promise((resolve) => setTimeout(resolve, 800));
          setOpen(false);
        }}
      />
    </>
  );
}

const meta = {
  title: 'Components/ConfirmDialog',
  component: ConfirmDialog,
  args: {
    open: false,
    title: 'Delete “Spring launch”?',
    description: 'Its 12 tasks and their comments will be deleted too. This cannot be undone.',
    confirmLabel: 'Delete project',
    cancelLabel: 'Cancel',
    tone: 'destructive',
    onConfirm: fn(),
    onCancel: fn(),
  },
  argTypes: { open: { control: false }, children: { control: false } },
  render: (args) => <ConfirmDemo {...args} triggerLabel="Delete project" />,
  parameters: {
    docs: {
      description: {
        component:
          'Asks before anything destructive or hard to undo (DST-01). The title names the action and the thing, the body names the consequence, and the confirm button repeats the verb (DST-02). For destructive dialogs, focus starts on **Cancel**, the safe choice. Set `confirmationText` to make people type a name for big, irreversible actions (DST-03).',
      },
      story: { inline: false, iframeHeight: 420 },
    },
  },
} satisfies Meta<typeof ConfirmDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Destructive: Story = {};

export const TypeToConfirm: Story = {
  name: 'Type to confirm (DST-03)',
  args: {
    title: 'Delete the “North region” workspace?',
    description: 'All 38 projects, their tasks and files will be permanently deleted for everyone. This cannot be undone.',
    confirmLabel: 'Delete workspace',
    confirmationText: 'North region',
  },
  render: (args) => <ConfirmDemo {...args} triggerLabel="Delete workspace" />,
};

export const NonDestructive: Story = {
  args: {
    tone: 'default',
    title: 'Publish “Spring launch” to all teams?',
    description: 'Everyone in the workspace will be able to see it. You can unpublish it later.',
    confirmLabel: 'Publish project',
  },
  render: (args) => <ConfirmDemo {...args} triggerLabel="Publish project" />,
};

export const DoAndDont: Story = {
  name: "Do / Don't",
  parameters: { controls: { disable: true } },
  render: () => (
    <DoDont
      rules={['DST-02', 'BTN-02']}
      doExample={
        <div>
          <p>
            <strong>Delete “Spring launch”?</strong>
            <br />
            Its 12 tasks will be deleted too. This cannot be undone.
          </p>
          <Button variant="secondary">Cancel</Button> <Button variant="destructive">Delete project</Button>
        </div>
      }
      doCaption="Names the thing, the consequence and whether it can be undone. The button repeats the verb."
      dontExample={
        <div>
          <p>
            <strong>Are you sure?</strong>
            <br />
            This action cannot be undone.
          </p>
          <Button variant="secondary">No</Button> <Button variant="primary">Yes</Button>
        </div>
      }
      dontCaption="Sure about what? “Yes” and “No” force people to re-read the question."
    />
  ),
};
