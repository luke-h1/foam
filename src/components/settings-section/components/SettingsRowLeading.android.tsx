import { ListItem, RNHostView } from '@expo/ui/jetpack-compose';
import type { SFSymbol } from 'sf-symbols-typescript';

import { SymbolView } from '@app/components/ui/icon/Icon';
import { theme } from '@app/styles/themes';

export function SettingsRowLeading({
  icon,
  danger,
}: {
  icon?: SFSymbol;
  danger?: boolean;
}) {
  if (!icon) {
    return null;
  }

  return (
    <ListItem.LeadingContent>
      <RNHostView matchContents>
        <SymbolView
          name={icon}
          size={24}
          tintColor={danger ? theme.color.red : theme.color.textSecondary}
        />
      </RNHostView>
    </ListItem.LeadingContent>
  );
}
