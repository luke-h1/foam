import { SettingsLinkRow } from '@app/components/settings-section/SettingsLinkRow';
import { SettingsScreen } from '@app/components/settings-section/SettingsScreen';
import { SettingsSection } from '@app/components/settings-section/SettingsSection';

import {
  PROFILE_ROW,
  type SettingsIndexListProps,
  SIGN_IN_ROW,
  SIGNED_IN_MENU_ROWS,
} from '../util/settingsMenu';
import { toLinkRow } from '../util/toLinkRow';

export function SettingsIndexAndroidList({
  user,
  sections,
}: SettingsIndexListProps) {
  return (
    <SettingsScreen>
      {user ? (
        <SettingsSection>
          <SettingsLinkRow
            title={user.display_name}
            icon={PROFILE_ROW.icon}
            onPress={PROFILE_ROW.onPress}
          />
          {SIGNED_IN_MENU_ROWS.map(toLinkRow)}
        </SettingsSection>
      ) : (
        <SettingsSection>{toLinkRow(SIGN_IN_ROW)}</SettingsSection>
      )}

      {sections.map(rows => (
        <SettingsSection key={rows[0]?.label}>
          {rows.map(toLinkRow)}
        </SettingsSection>
      ))}
    </SettingsScreen>
  );
}
