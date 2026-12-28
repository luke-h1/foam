import { memo } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { Text } from '@app/components/ui/text/Text';
import { theme } from '@app/styles/themes';

interface LiveBadgeProps {
  label?: string;
  style?: StyleProp<ViewStyle>;
}

export const LiveBadge = memo(function LiveBadge({
  label = 'LIVE',
  style,
}: LiveBadgeProps) {
  return (
    <View style={[styles.pill, style]}>
      <View style={styles.dot} />
      <Text type='caption' weight='semibold' tabular>
        {label}
      </Text>
    </View>
  );
});

const styles = StyleSheet.create({
  pill: {
    alignItems: 'center',
    backgroundColor: theme.color.scrim,
    borderCurve: 'continuous',
    borderRadius: theme.radius.sm,
    gap: theme.space4,
    flexDirection: 'row',
    paddingHorizontal: theme.space8,
    paddingVertical: 2,
  },
  dot: {
    backgroundColor: theme.color.red,
    borderCurve: 'continuous',
    borderRadius: theme.radius.full,
    height: 6,
    width: 6,
  },
});
