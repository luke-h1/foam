import type {
  ActivityIndicatorProps,
  StyleProp,
  ViewStyle,
} from 'react-native';

export interface LoadingStateProps {
  indicatorSize?: ActivityIndicatorProps['size'];
  style?: StyleProp<ViewStyle>;
}
