import { StyleSheet, View } from 'react-native';

import { SegmentedControl } from '@app/components/segmented-control/SegmentedControl';
import { TOP_TAB_ROUTES } from '@app/constants/top-tab-routes';
import { theme } from '@app/styles/themes';

interface TopSegmentedControlProps {
  index: number;
  onIndexChange: (index: number) => void;
}

export function TopSegmentedControl({
  index,
  onIndexChange,
}: TopSegmentedControlProps) {
  return (
    <View style={styles.segmentFrame}>
      <SegmentedControl
        currentIndex={index}
        items={TOP_TAB_ROUTES.map(route => ({ label: route.title }))}
        onChange={onIndexChange}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  segmentFrame: {
    paddingBottom: theme.space8,
    paddingHorizontal: theme.space16,
    paddingTop: theme.space4,
  },
});
