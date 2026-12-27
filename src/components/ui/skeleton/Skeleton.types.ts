import type { StyleProp, ViewStyle } from 'react-native';

export interface SkeletonProps {
  shimmer?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}
