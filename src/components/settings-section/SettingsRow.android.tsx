import { View } from 'react-native';

import { ListItem, RNHostView } from '@expo/ui/jetpack-compose';
import { alpha, clickable } from '@expo/ui/jetpack-compose/modifiers';

import { SettingsRowLeading } from '@app/components/settings-section/components/SettingsRowLeading.android';
import { SettingsRowText } from '@app/components/settings-section/components/SettingsRowText.android';
import { listItemColors } from '@app/components/settings-section/constants';
import type { SettingsRowProps } from '@app/components/settings-section/SettingsSection.types';

function getRowModifiers(
  onPress: (() => void) | undefined,
  disabled: boolean | undefined,
) {
  if (disabled) {
    return [alpha(0.4)];
  }

  return onPress ? [clickable(onPress, { indication: true })] : [];
}

export function SettingsRow({
  title,
  icon,
  trailing,
  onPress,
  danger,
  disabled,
}: SettingsRowProps) {
  return (
    <ListItem
      colors={listItemColors}
      modifiers={getRowModifiers(onPress, disabled)}
    >
      <SettingsRowLeading {...{ icon, danger }} />
      <SettingsRowText {...{ title, danger }} />
      {trailing ? (
        <ListItem.TrailingContent>
          <RNHostView matchContents>
            <View>{trailing}</View>
          </RNHostView>
        </ListItem.TrailingContent>
      ) : null}
    </ListItem>
  );
}
