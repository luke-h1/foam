import { StyleSheet } from 'react-native';

import { sizeStyles } from '@app/components/ui/text/Text.styles';
import { theme } from '@app/styles/themes';

export const styles = StyleSheet.create({
  mediaCard: {
    alignItems: 'center',
    backgroundColor: theme.color.surface,
    borderCurve: 'continuous',
    borderRadius: theme.radius.md,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  mediaContainer: {
    flexBasis: '100%',
    marginVertical: theme.space4,
    maxWidth: 260,
  },
  mediaInfo: {
    flex: 1,
    justifyContent: 'center',
    minWidth: 0,
    paddingHorizontal: theme.space8,
  },
  mediaMeta: {
    color: theme.color.textSecondary,
    ...sizeStyles.caption,
  },
  mediaMetaSkeleton: {
    borderCurve: 'continuous',
    borderRadius: theme.radius.sm,
    height: 12,
    width: '48%',
  },
  mediaThumbnail: {
    height: '100%',
    width: '100%',
  },
  mediaThumbnailEmpty: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  mediaThumbnailFrame: {
    alignItems: 'center',
    backgroundColor: theme.color.surfaceElevated,
    flexShrink: 0,
    height: 50,
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
    width: 88,
  },
  mediaTitle: {
    color: theme.color.text,
    ...sizeStyles.caption,
    fontWeight: '600',
  },
  mediaTitleSkeleton: {
    borderCurve: 'continuous',
    borderRadius: theme.radius.sm,
    height: 12,
    marginBottom: theme.space4,
    width: '82%',
  },
  playBadge: {
    alignItems: 'center',
    backgroundColor: theme.color.scrim,
    borderRadius: theme.radius.full,
    height: 24,
    justifyContent: 'center',
    position: 'absolute',
    width: 24,
  },
  inlineChip: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: theme.color.fill,
    borderCurve: 'continuous',
    borderRadius: theme.radius.sm,
    flexDirection: 'row',
    gap: theme.space4,
    maxWidth: '100%',
    paddingHorizontal: theme.space4,
  },
  inlineThumbnail: {
    height: 28,
    width: 28,
  },
  inlineTitle: {
    color: theme.color.text,
    flexShrink: 1,
    ...sizeStyles.caption,
    maxWidth: 140,
  },
  inlineTitleSkeleton: {
    borderCurve: 'continuous',
    borderRadius: theme.radius.sm,
    height: 12,
    width: 72,
  },
});
