import type { Meta, StoryObj } from '@storybook/react';
import { DoDont } from '../../docs/DoDont';
import { Row } from '../../docs/Layout';
import { Badge } from './Badge';

const meta = {
  title: 'Components/Badge',
  component: Badge,
  args: { children: 'On track', tone: 'success' },
  argTypes: { tone: { control: 'inline-radio', options: ['neutral', 'info', 'success', 'warning', 'danger'] } },
  parameters: {
    docs: {
      description: {
        component:
          'A short status label. The tone matches the meaning (FBK-01) and the text always carries the meaning on its own (A11Y-05). Every tone pair is contrast-checked in CI (A11Y-01).',
      },
    },
  },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Tones: Story = {
  render: () => (
    <Row gap="2">
      <Badge tone="neutral">Draft</Badge>
      <Badge tone="info">In review</Badge>
      <Badge tone="success">On track</Badge>
      <Badge tone="warning">At risk</Badge>
      <Badge tone="danger">Overdue</Badge>
    </Row>
  ),
};

export const WithDot: Story = {
  render: () => (
    <Row gap="2">
      <Badge tone="success" dot>
        Live
      </Badge>
      <Badge tone="neutral" dot>
        Offline
      </Badge>
    </Row>
  ),
};

export const DoAndDont: Story = {
  name: "Do / Don't",
  parameters: { controls: { disable: true } },
  render: () => (
    <DoDont
      rules={['A11Y-05', 'FBK-01']}
      doExample={
        <>
          <Badge tone="success">On track</Badge>
          <Badge tone="danger">Overdue</Badge>
        </>
      }
      doCaption="The words say the status. Color reinforces it."
      dontExample={
        <>
          <Badge tone="success" dot>
            Status
          </Badge>
          <Badge tone="danger" dot>
            Status
          </Badge>
        </>
      }
      dontCaption="Only the color differs. About 1 in 12 men cannot reliably tell these apart."
    />
  ),
};
