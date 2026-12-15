import type { Meta, StoryObj } from '@storybook/react';
import { DoDont } from '../../docs/DoDont';
import { Row } from '../../docs/Layout';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';
import { Card } from './Card';

const meta = {
  title: 'Components/Card',
  component: Card,
  args: {
    eyebrow: 'Project',
    title: 'Spring launch',
    description: 'Owned by the Atlas team · Due 14 April',
    children: 'Twelve tasks, three of them overdue. The pricing page review is blocking the launch post.',
    variant: 'outlined',
  },
  argTypes: { actions: { control: false }, as: { control: 'inline-radio', options: ['article', 'section', 'div'] } },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 'var(--fw-size-modal-lg)' }}>
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Groups content and actions about one thing. Footer actions follow the button rules: at most one primary (BTN-01).',
      },
    },
  },
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const WithActions: Story = {
  args: {
    actions: (
      <>
        <Button variant="ghost">Share</Button>
        <Button variant="primary">Open project</Button>
      </>
    ),
  },
};

export const Elevated: Story = {
  args: { variant: 'elevated' },
};

export const Grid: Story = {
  name: 'Card grid',
  render: () => (
    <Row gap="4" align="stretch">
      {[
        { title: 'Spring launch', status: <Badge tone="warning">At risk</Badge> },
        { title: 'Pricing refresh', status: <Badge tone="success">On track</Badge> },
        { title: 'Help center rewrite', status: <Badge>Draft</Badge> },
      ].map((p) => (
        <div key={p.title} style={{ flex: '1 1 0', minWidth: 'calc(var(--fw-space-16) * 3)' }}>
          <Card compact eyebrow="Project" title={p.title} variant="elevated">
            {p.status}
          </Card>
        </div>
      ))}
    </Row>
  ),
};

export const DoAndDont: Story = {
  name: "Do / Don't",
  parameters: { controls: { disable: true } },
  render: () => (
    <DoDont
      rules={['BTN-01', 'DST-01']}
      doExample={
        <Card
          compact
          title="Spring launch"
          actions={
            <>
              <Button variant="ghost">Archive</Button>
              <Button variant="primary">Open project</Button>
            </>
          }
        />
      }
      doCaption="One clear next step. Destructive actions live behind a menu or confirmation, not next to the main action."
      dontExample={
        <Card
          compact
          title="Spring launch"
          actions={
            <>
              <Button variant="destructive">Delete</Button>
              <Button variant="primary">Edit</Button>
              <Button variant="primary">Open</Button>
            </>
          }
        />
      }
      dontCaption="Three loud buttons, one of them an unconfirmed delete right next to “Open”."
    />
  ),
};
