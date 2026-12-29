import type { SwitchColors } from '@expo/ui/jetpack-compose';

import { theme } from '@app/styles/themes';

export const iosMatchedSwitchColors: SwitchColors = {
  checkedThumbColor: theme.color.onAccent,
  checkedTrackColor: '#30D158',
  uncheckedThumbColor: theme.color.onAccent,
  uncheckedTrackColor: '#39393D',
};
