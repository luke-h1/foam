import { StyleSheet, View } from 'react-native';

import { PressableArea } from '@app/components/pressable-area/PressableArea';
import type { SettingsRowProps } from '@app/components/settings-section/SettingsSection.types';
import { SymbolView } from '@app/components/ui/icon/Icon';
import { Text } from '@app/components/ui/text/Text';
import { theme } from '@app/styles/themes';

export function SettingsRow({
  title,
  accessibilityValue,
  icon,
  trailing,
  onPress,
  danger,
  disabled,
}: SettingsRowProps) {
  const content = (
    <View style={[styles.row, disabled ? styles.disabled : null]}>
      {icon ? (
        <SymbolView
          name={icon}
          size={24}
          tintColor={danger ? theme.color.red : theme.color.textSecondary}
        />
      ) : null}
      <Text color={danger ? 'red' : 'text'} style={styles.title}>
        {title}
      </Text>
      {trailing}
    </View>
  );

  if (!onPress) {
    return content;
  }

  return (
    <PressableArea
      accessibilityLabel={title}
      accessibilityRole='button'
      {...(accessibilityValue ? { accessibilityValue } : {})}
      {...(disabled ? { accessibilityState: { disabled }, disabled } : {})}
      onPress={onPress}
    >
      {content}
    </PressableArea>
  );
}

const styles = StyleSheet.create({
  disabled: {
    opacity: 0.4,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: theme.space12,
    minHeight: 56,
    paddingHorizontal: theme.space16,
    paddingVertical: theme.space12,
  },
  title: {
    flex: 1,
    minWidth: 0,
  },
});
