import { StyleSheet, type TextInputInstance, View } from 'react-native';
import type { ComponentProps, Ref } from 'react';

import { Button } from '@app/components/button/Button';
import { SymbolView } from '@app/components/ui/icon/Icon';
import { Input } from '@app/components/ui/input/Input';
import { theme } from '@app/styles/themes';

interface SearchFieldProps extends Omit<ComponentProps<typeof Input>, 'style'> {
  ref?: Ref<TextInputInstance>;
  placeholder: string;
  clearLabel?: string;
  showClear?: boolean;
  onClear: () => void;
}

export function SearchField({
  placeholder,
  value,
  clearLabel = 'Clear search',
  showClear = Boolean(value),
  onClear,
  ...props
}: SearchFieldProps) {
  return (
    <View style={styles.field}>
      <SymbolView
        name='magnifyingglass'
        size={16}
        tintColor={theme.color.textSecondary}
      />
      <Input
        accessibilityLabel={placeholder}
        autoCapitalize='none'
        autoComplete='off'
        autoCorrect={false}
        placeholder={placeholder}
        returnKeyType='search'
        {...props}
        value={value}
        style={styles.input}
      />
      {showClear ? (
        <Button label={clearLabel} onPress={onClear} style={styles.clear}>
          <SymbolView
            name='xmark.circle.fill'
            size={17}
            tintColor={theme.color.textSecondary}
          />
        </Button>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    alignItems: 'center',
    backgroundColor: theme.color.fill,
    borderCurve: 'continuous',
    borderRadius: theme.radius.md,
    flexDirection: 'row',
    gap: theme.space8,
    paddingLeft: theme.space12,
  },
  input: {
    backgroundColor: 'transparent',
    flex: 1,
    minHeight: theme.touchTarget,
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  clear: {
    alignItems: 'center',
    height: theme.touchTarget,
    justifyContent: 'center',
    width: theme.touchTarget,
  },
});
