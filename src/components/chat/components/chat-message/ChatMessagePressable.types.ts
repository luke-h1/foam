import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

export interface ChatMessagePressableProps {
  accessibilityLabel?: string;
  children: ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}
