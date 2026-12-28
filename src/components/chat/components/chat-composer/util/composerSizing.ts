import { Platform } from 'react-native';

import { theme } from '@app/styles/themes';

export const COMPOSER_CONTROL_SIZE = 48;

export const COMPOSER_CONTROL_RADIUS = COMPOSER_CONTROL_SIZE / 2;

export const COMPOSER_INPUT_MIN_HEIGHT = COMPOSER_CONTROL_SIZE;

export const COMPOSER_ROW_GAP = theme.space8;

export const COMPOSER_PADDING = Platform.select({
  ios: { bottom: 0, horizontal: theme.space12 },
  default: { bottom: theme.space8, horizontal: theme.space16 },
});

export const COMPOSER_GLYPH_SIZE = 36;
