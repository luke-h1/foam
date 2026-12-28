import { theme } from '@app/styles/themes';

export const suggestionRailColors = {
  chipBackground: theme.color.fill,
  chipBorder: theme.color.border,
  compactContainerBackground: theme.color.surface,
  containerBorder: theme.color.border,
  richContainerBackground: theme.color.surfaceElevated,
  secondaryText: theme.color.textSecondary,
  shadow: '0 8px 18px rgba(0, 0, 0, 0.28)',
  text: theme.color.text,
} as const;
