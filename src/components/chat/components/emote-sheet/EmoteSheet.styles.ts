import { StyleSheet } from 'react-native';

import { sizeStyles } from '@app/components/ui/text/Text.styles';
import { theme } from '@app/styles/themes';

export const emoteSheetStyles = StyleSheet.create({
  body: {
    flex: 1,
    minHeight: 0,
    minWidth: 0,
    overflow: 'hidden',
    width: '100%',
  },
  categoryBar: {
    alignItems: 'center',
    backgroundColor: theme.color.surface,
    borderTopColor: theme.color.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    overflow: 'hidden',
    paddingTop: theme.space8,
    width: '100%',
  },
  categoryBarContent: {
    alignItems: 'center',
    gap: theme.space8,
    paddingHorizontal: theme.space12,
  },
  container: {
    alignSelf: 'stretch',
    backgroundColor: theme.color.surface,
    flex: 1,
    minHeight: 0,
    overflow: 'hidden',
    width: '100%',
  },
  emojiText: {
    lineHeight: undefined,
  },
  emoteCell: {
    alignItems: 'center',
    borderCurve: 'continuous',
    borderRadius: theme.radius.sm,
    justifyContent: 'center',
    padding: 3,
  },
  emoteRow: {
    flexDirection: 'row',
    gap: 4,
    justifyContent: 'flex-start',
    paddingVertical: 2,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.space24,
    paddingTop: theme.space48,
  },
  emptyStateBody: {
    marginTop: theme.space12,
    textAlign: 'center',
  },
  header: {
    backgroundColor: theme.color.surface,
    overflow: 'hidden',
    paddingBottom: theme.space8,
    position: 'relative',
    width: '100%',
  },
  headerLandscape: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingBottom: theme.space32,
    paddingHorizontal: 16,
    paddingTop: theme.space4,
  },
  placeholderContent: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    minHeight: 420,
  },
  providerBar: {
    maxHeight: 54,
  },
  providerBarLandscape: {
    flexGrow: 0,
    flexShrink: 1,
  },
  providerBarContent: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: theme.space12,
    paddingHorizontal: theme.space16,
    paddingVertical: theme.space8,
  },
  providerChip: {
    alignItems: 'center',
    backgroundColor: 'transparent',
    borderCurve: 'continuous',
    borderRadius: theme.radius.full,
    flexDirection: 'row',
    gap: theme.space8,
    height: 36,
    justifyContent: 'center',
    minWidth: 44,
    paddingHorizontal: theme.space12,
    position: 'relative',
  },
  providerChipActive: {
    backgroundColor: theme.color.surfaceElevated,
    minWidth: 88,
    paddingHorizontal: theme.space16,
  },
  providerChipIcon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchContainer: {
    justifyContent: 'center',
    marginTop: theme.space8,
    paddingHorizontal: theme.space16,
  },
  searchContainerLandscape: {
    flex: 1,
    marginTop: 0,
    minWidth: 160,
    paddingLeft: 0,
  },
  setHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: theme.space8,
    marginBottom: theme.space4,
    marginTop: theme.space8,
    minHeight: 36,
    paddingHorizontal: theme.space4,
    paddingVertical: theme.space4,
  },
  setHeaderIcon: {
    alignItems: 'center',
    borderRadius: 4,
    height: 24,
    justifyContent: 'center',
    width: 24,
  },
  setHeaderTitle: {
    flex: 1,
  },
  setRailAvatar: {
    borderRadius: 12,
    height: 24,
    width: 24,
  },
  setRailAvatarContainer: {
    borderRadius: 12,
    height: 24,
    overflow: 'hidden',
    width: 24,
  },
  setRailButton: {
    alignItems: 'center',
    backgroundColor: 'transparent',
    borderCurve: 'continuous',
    borderRadius: theme.radius.full,
    height: 40,
    justifyContent: 'center',
    minWidth: 40,
    paddingHorizontal: theme.space8,
  },
  setRailButtonActive: {
    backgroundColor: theme.color.surfaceElevated,
  },
  setRailLabel: {
    color: theme.color.textSecondary,
    ...sizeStyles.caption,
    fontWeight: '600',
    textAlign: 'center',
  },
  setRailLabelActive: {
    color: theme.color.text,
  },
});
