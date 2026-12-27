import { ScrollView, StyleSheet } from 'react-native';

import { LiveStreamCardSkeletons } from '@app/components/live-stream-card/LiveStreamCardSkeleton';
import { useHeaderInsetContentStyle } from '@app/hooks/use-header-inset-content-style';
import { usePreference } from '@app/store/preference-store';
import { theme } from '@app/styles/themes';

export function TopStreamsSkeleton() {
  const streamListLayout = usePreference('streamListLayout');
  const contentContainerStyle = useHeaderInsetContentStyle(styles.content);

  return (
    <ScrollView
      contentInsetAdjustmentBehavior='automatic'
      scrollEnabled={false}
      contentContainerStyle={contentContainerStyle}
      style={styles.container}
    >
      <LiveStreamCardSkeletons layout={streamListLayout} />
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
