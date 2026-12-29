import { memo } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { Text } from '@app/components/ui/text/Text';
import { theme } from '@app/styles/themes';

/**
 * Android can lay the label out a fraction narrower than it measured and wrap
 * the last character out of view. A trailing space absorbs the difference.
 */
const HAIR_SPACE = '\u200A';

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
        {HAIR_SPACE}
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
  },
  dot: {
    backgroundColor: theme.color.red,
    borderCurve: 'continuous',
    borderRadius: theme.radius.full,
    height: 6,
    width: 6,
  },
});
