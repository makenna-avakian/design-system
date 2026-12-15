import { addons } from '@storybook/manager-api';
import { create } from '@storybook/theming';
import { tokens } from '../src/tokens';

addons.setConfig({
  theme: create({
    base: 'light',
    brandTitle: 'Fernwick UI',
    brandUrl: 'https://github.com/makenna-avakian/design-system',
    brandTarget: '_blank',
    colorPrimary: tokens.color.action.primary.bg,
    colorSecondary: tokens.color.action.primary.bg,
    appBg: tokens.color.surface.page,
    appContentBg: tokens.color.surface.default,
    appBorderColor: tokens.color.border.default,
    textColor: tokens.color.text.default,
    textMutedColor: tokens.color.text.muted,
    fontBase: tokens.font.family.sans,
    fontCode: tokens.font.family.mono,
  }),
});
