import { ScrollView, StyleSheet } from 'react-native';

import { LiveStreamCardSkeletons } from '@app/components/live-stream-card/LiveStreamCardSkeleton';
import { usePreference } from '@app/store/preference-store';
import { theme } from '@app/styles/themes';

export function FollowingSkeleton() {
  const streamListLayout = usePreference('streamListLayout');

  return (
    <ScrollView
      contentInsetAdjustmentBehavior='automatic'
      scrollEnabled={false}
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
});
