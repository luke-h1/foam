import {
  StyleSheet,
  TextInput,
  type TextInputInstance,
  type TextInputProps,
} from 'react-native';
import type { Ref } from 'react';

import { sizeStyles } from '@app/components/ui/text/Text.styles';
import { theme } from '@app/styles/themes';

interface InputProps extends TextInputProps {
  ref?: Ref<TextInputInstance>;
}

export function Input({ style, ...props }: InputProps) {
  return (
    <TextInput
      cursorColor={theme.color.accent}
      placeholderTextColor={theme.color.textSecondary}
      selectionColor={theme.color.textSelection}
      selectionHandleColor={theme.color.accent}
      underlineColorAndroid='transparent'
      {...props}
      style={[styles.input, style]}
    />
  );
}

const styles = StyleSheet.create({
  input: {
    backgroundColor: theme.color.fill,
    borderCurve: 'continuous',
    borderRadius: theme.radius.md,
    color: theme.color.text,
    fontSize: sizeStyles.body.fontSize,
    minHeight: 48,
    paddingHorizontal: theme.space16,
    paddingVertical: theme.space12,
  },
});
