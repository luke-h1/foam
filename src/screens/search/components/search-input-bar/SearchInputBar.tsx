import { useImperativeHandle, useRef } from 'react';
import { StyleSheet, type TextInputInstance, View } from 'react-native';

import { SearchField } from '@app/components/ui/search-field/SearchField';
import { theme } from '@app/styles/themes';

import type { SearchInputBarProps } from './types';

export function SearchInputBar({
  ref,
  placeholder = 'Search',
  value,
  onCancel,
  onChangeText,
  onSubmit,
}: SearchInputBarProps) {
  const inputRef = useRef<TextInputInstance | null>(null);

  useImperativeHandle(ref, () => ({
    setText: () => {},
    clearText: () => {},
    focus: () => inputRef.current?.focus(),
    blur: () => inputRef.current?.blur(),
  }));

  return (
    <View style={styles.wrap}>
      <SearchField
        ref={inputRef}
        placeholder={placeholder}
        testID='search-input'
        value={value}
        onChangeText={onChangeText}
        onClear={onCancel}
        onSubmitEditing={event => onSubmit(event.nativeEvent.text)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: theme.space4,
    marginHorizontal: theme.space16,
    marginTop: theme.space8,
  },
});
