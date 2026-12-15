import { create } from '@storybook/theming';
import { tokens } from '../src/tokens';

/**
 * Fernwick theme for Storybook's own UI (sidebar, toolbar) and for docs pages.
 * Colors come from the generated tokens, so a token change restyles Storybook too.
 */
export const fernwickTheme = create({
  base: 'light',

  brandTitle: 'Fernwick UI',
  brandUrl: 'https://makenna-avakian.github.io/design-system/',
  brandTarget: '_self',

  colorPrimary: tokens.color.action.primary.bg,
  colorSecondary: tokens.color.focus.ring,

  appBg: tokens.color.surface.page,
  appContentBg: tokens.color.surface.default,
  appBorderColor: tokens.color.border.subtle,
  appBorderRadius: 8,

  fontBase: '"Inter", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  fontCode: tokens.font.family.mono,

  textColor: tokens.color.text.default,
  textInverseColor: tokens.color.text.inverse,
  textMutedColor: tokens.color.text.muted,

  barBg: tokens.color.surface.default,
  barTextColor: tokens.color.text.muted,
  barHoverColor: tokens.color.action.primary.bg,
  barSelectedColor: tokens.color.action.primary.bg,

  buttonBg: tokens.color.surface.default,
  buttonBorder: tokens.color.border.default,
  booleanBg: tokens.color.surface.subtle,
  booleanSelectedBg: tokens.color.surface.default,

  inputBg: tokens.color.surface.default,
  inputBorder: tokens.color.border.input,
  inputTextColor: tokens.color.text.default,
  inputBorderRadius: 8,
});
