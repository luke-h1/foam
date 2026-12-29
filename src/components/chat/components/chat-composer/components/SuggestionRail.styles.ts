import type { ViewStyle } from 'react-native';

import { theme } from '@app/styles/themes';

export const suggestionItemStyle = {
  alignItems: 'center',
  flexDirection: 'row',
  gap: theme.space8,
  height: theme.touchTarget,
  paddingHorizontal: theme.space12,
} as const satisfies ViewStyle;
