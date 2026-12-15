import type { Preview } from '@storybook/react';
import { tokens } from '../src/tokens';
import { fernwickTheme } from './theme';
import '../src/tokens/tokens.css';
import '../src/styles/base.css';
import '../src/docs/docs-theme.css';

const preview: Preview = {
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    docs: {
      theme: fernwickTheme,
    },
    controls: {
      expanded: true,
      matchers: { color: /(background|color)$/i },
    },
    backgrounds: {
      default: 'page',
      values: [
        { name: 'page', value: tokens.color.surface.page },
        { name: 'white', value: tokens.color.surface.default },
      ],
    },
    // The a11y panel runs axe on every story. Keep it on: it is the fastest
    // way for reviewers to spot contrast or labelling problems (A11Y-01..06).
    a11y: {},
    options: {
      storySort: {
        order: ['Introduction', 'Governance', 'Design Studio', 'Guidelines', 'Foundations', ['Tokens'], 'Components'],
      },
    },
  },
};

export default preview;
