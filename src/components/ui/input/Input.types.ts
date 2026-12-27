import type {
  StyleProp,
  TextInputProps,
  TextStyle,
  ViewStyle,
} from 'react-native';

import type { UIColor, UIRadius, UISize } from '@app/styles/ui';

export type InputVariant = 'outline' | 'soft' | 'subtle' | 'underline';

export interface InputSelection {
  start: number;
  end: number;
}

export interface BaseInputProps extends Omit<
  TextInputProps,
  | 'onBlur'
  | 'onContentSizeChange'
  | 'onFocus'
  | 'onSelectionChange'
  | 'onSubmitEditing'
  | 'style'
> {
  size?: UISize;
  variant?: InputVariant;
  color?: UIColor;
  onBlur?: () => void;
  onChangeText?: (value: string) => void;
  onContentSizeChange?: (size: { width: number; height: number }) => void;
  onFocus?: () => void;
  onSelectionChange?: (selection: InputSelection) => void;
  onSubmitEditing?: (text: string) => void;
  placeholder?: string;
  radius?: UIRadius;
  style?: StyleProp<TextStyle & ViewStyle>;
  value?: string;
}
