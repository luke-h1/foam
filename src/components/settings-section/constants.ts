import type { ListItemColors } from '@expo/ui/jetpack-compose';

import { theme } from '@app/styles/themes';

export const listItemColors = {
  containerColor: theme.color.surface,
  contentColor: theme.color.text,
} satisfies ListItemColors;
