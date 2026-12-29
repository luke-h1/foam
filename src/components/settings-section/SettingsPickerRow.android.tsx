import { useState } from 'react';

import {
  DropdownMenu,
  DropdownMenuItem,
  ListItem,
  RNHostView,
  Row,
  Text,
} from '@expo/ui/jetpack-compose';
import { clickable, semantics } from '@expo/ui/jetpack-compose/modifiers';

import { SettingsRowText } from '@app/components/settings-section/components/SettingsRowText.android';
import { listItemColors } from '@app/components/settings-section/constants';
import {
  getOptionLabel,
  type SettingsPickerRowProps,
} from '@app/components/settings-section/SettingsSection.types';
import { SymbolView } from '@app/components/ui/icon/Icon';
import { selection } from '@app/lib/haptics';
import { theme } from '@app/styles/themes';

export function SettingsPickerRow<Value>({
  title,
  options,
  value,
  onValueChange,
}: SettingsPickerRowProps<Value>) {
  const [expanded, setExpanded] = useState(false);

  return (
    <ListItem
      colors={listItemColors}
      modifiers={[clickable(() => setExpanded(true), { indication: true })]}
    >
      <SettingsRowText title={title} />
      <ListItem.TrailingContent>
        <DropdownMenu
          color={theme.color.surfaceElevated}
          expanded={expanded}
          onDismissRequest={() => setExpanded(false)}
        >
          <DropdownMenu.Trigger>
            <Row
              verticalAlignment='center'
              horizontalArrangement={{ spacedBy: 8 }}
            >
              <Text
                color={theme.color.textSecondary}
                style={{ typography: 'bodyLarge' }}
              >
                {getOptionLabel(options, value) ?? ''}
              </Text>
              <RNHostView matchContents>
                <SymbolView
                  name='chevron.up.chevron.down'
                  size={18}
                  tintColor={theme.color.textSecondary}
                />
              </RNHostView>
            </Row>
          </DropdownMenu.Trigger>
          <DropdownMenu.Items>
            {options.map(option => {
              const isSelected = option.value === value;

              return (
                <DropdownMenuItem
                  key={option.label}
                  elementColors={{
                    textColor: isSelected
                      ? theme.color.accent
                      : theme.color.text,
                  }}
                  modifiers={[
                    semantics({
                      contentDescription: isSelected
                        ? `${option.label}, selected`
                        : option.label,
                    }),
                  ]}
                  onClick={() => {
                    setExpanded(false);
                    onValueChange(option.value);
                    selection();
                  }}
                >
                  <DropdownMenuItem.Text>
                    <Text style={{ fontWeight: isSelected ? '600' : '400' }}>
                      {option.label}
                    </Text>
                  </DropdownMenuItem.Text>
                </DropdownMenuItem>
              );
            })}
          </DropdownMenu.Items>
        </DropdownMenu>
      </ListItem.TrailingContent>
    </ListItem>
  );
}
