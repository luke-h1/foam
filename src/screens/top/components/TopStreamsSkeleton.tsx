import type { ReactElement } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import { LiveStreamCardSkeletons } from '@app/components/live-stream-card/LiveStreamCardSkeleton';
import { useSideInsetContentStyle } from '@app/hooks/use-side-inset-content-style';
import { usePreference } from '@app/store/preference-store';
import { theme } from '@app/styles/themes';

export function TopStreamsSkeleton({ header }: { header: ReactElement }) {
  const browseListLayout = usePreference('browseListLayout');
  const contentContainerStyle = useSideInsetContentStyle(styles.content);

  return (
    <ScrollView
      contentInsetAdjustmentBehavior='automatic'
      scrollEnabled={false}
      contentContainerStyle={contentContainerStyle}
      style={styles.container}
    >
      {header}
      <LiveStreamCardSkeletons layout={browseListLayout} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.color.background.dark,
    flex: 1,
  },
  content: {
    paddingBottom: theme.space20,
  },
});
