import { StyleSheet } from 'react-native';

import { theme } from '@app/styles/themes';

export const styles = StyleSheet.create({
  connectingContainer: {
    paddingHorizontal: theme.space12,
    paddingVertical: theme.space8,
  },
  emptyState: {
    alignItems: 'center',
    backgroundColor: theme.color.surface,
    borderColor: theme.color.border,
    borderCurve: 'continuous',
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    marginHorizontal: theme.space12,
    marginTop: theme.space12,
    paddingHorizontal: theme.space16,
    paddingVertical: theme.space16,
  },
  emptyStateBody: {
    marginTop: theme.space8,
    textAlign: 'center',
  },
  emptyStateTitle: {
    textAlign: 'center',
  },
  listContent: {
    flexGrow: 1,
    paddingBottom: theme.space8,
    paddingTop: 0,
  },
  listGestureWrapper: {
    flex: 1,
  },
  messagePane: {
    flex: 1,
  },
});
