import { type ReactElement } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import {
  EmptyState,
  type EmptyStateProps,
} from '@app/components/ui/empty-state/EmptyState';
import { theme } from '@app/styles/themes';

interface TopSceneMessageProps extends EmptyStateProps {
  header: ReactElement;
}

export function TopSceneMessage({ header, ...message }: TopSceneMessageProps) {
  return (
    <ScrollView
      contentInsetAdjustmentBehavior='automatic'
      contentContainerStyle={styles.content}
      style={styles.container}
    >
      {header}
      <EmptyState {...message} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.color.background.dark,
    flex: 1,
  },
  content: {
    flexGrow: 1,
  },
});
