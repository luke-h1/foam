import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { theme } from '@app/styles/themes';

interface SkeletonProps {
  style?: StyleProp<ViewStyle>;
}

export function Skeleton({ style }: SkeletonProps) {
  return <View style={[styles.skeleton, style]} />;
}

const styles = StyleSheet.create({
  skeleton: {
    backgroundColor: theme.color.fill,
    borderCurve: 'continuous',
    borderRadius: theme.radius.lg,
  },
});
