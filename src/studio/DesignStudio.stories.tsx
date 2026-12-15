import type { Meta, StoryObj } from '@storybook/react';
import { DesignStudio as Studio } from './DesignStudio';

const meta = {
  title: 'Design Studio',
  component: Studio,
  // A full-page tool, not a component: no autodocs page, no controls.
  tags: ['!autodocs'],
  parameters: {
    layout: 'fullscreen',
    controls: { disable: true },
    actions: { disable: true },
    options: { showPanel: false },
  },
} satisfies Meta<typeof Studio>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Story id: design-studio--design-studio. Same name as the title, so Storybook shows it as one sidebar entry. */
export const DesignStudio: Story = {
  name: 'Design Studio',
};
