import type { Meta, StoryObj } from '@storybook/react';
import { fn } from '@storybook/test';
import { DoDont } from '../../docs/DoDont';
import { Stack } from '../../docs/Layout';
import { Button } from '../Button/Button';
import { Alert } from './Alert';

const meta = {
  title: 'Components/Alert',
  component: Alert,
  args: {
    tone: 'info',
    title: 'Your trial ends in 5 days',
    children: 'Add a payment method to keep your projects and history.',
  },
  argTypes: {
    tone: { control: 'inline-radio', options: ['neutral', 'info', 'success', 'warning', 'danger'] },
    action: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          'A message about the page or a task. Always an icon plus text (A11Y-05). `danger` alerts use `role="alert"` so screen readers announce them; the rest use `role="status"`.',
      },
    },
  },
} satisfies Meta<typeof Alert>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Tones: Story = {
  render: () => (
    <Stack gap="3">
      <Alert tone="neutral" title="Scheduled maintenance">
        Fernwick will be read-only on Sunday from 02:00 to 03:00 UTC.
      </Alert>
      <Alert tone="info" title="New: project templates">
        Start from a template to set up tasks and owners in one step.
      </Alert>
      <Alert tone="success" title="Invite sent">
        Priya will get an email with a link to join the Atlas team.
      </Alert>
      <Alert tone="warning" title="3 tasks are overdue">
        The launch date may slip. Review them or move the date.
      </Alert>
      <Alert tone="danger" title="We could not save your changes">
        Your connection dropped. Check your connection, then select “Try again”.
      </Alert>
    </Stack>
  ),
};

export const WithActionAndDismiss: Story = {
  args: {
    tone: 'warning',
    title: '3 tasks are overdue',
    children: 'The launch date may slip.',
    action: <Button variant="secondary">Review overdue tasks</Button>,
    onDismiss: fn(),
  },
};

export const DoAndDont: Story = {
  name: "Do / Don't",
  parameters: { controls: { disable: true } },
  render: () => (
    <Stack gap="8">
      <DoDont
        rules={['FRM-02', 'CNT-02']}
        doExample={
          <Alert tone="danger" title="We could not save your changes">
            Your connection dropped. Check your connection, then select “Try again”.
          </Alert>
        }
        doCaption="What happened, then what to do about it. No blame."
        dontExample={
          <Alert tone="danger" title="Error 500">
            An unexpected error occurred.
          </Alert>
        }
        dontCaption="An error code and a shrug. People cannot act on this."
      />
      <DoDont
        rules={['FBK-01']}
        doExample={<Alert tone="success" title="Project archived" />}
        doCaption="Success tone for something that worked."
        dontExample={<Alert tone="danger" title="Project archived" />}
        dontCaption="Danger tone for a normal, successful action makes people think something broke."
      />
    </Stack>
  ),
};
