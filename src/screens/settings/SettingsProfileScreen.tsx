import { StyleSheet, View } from 'react-native';

import { router } from 'expo-router';

import { SettingsLinkRow } from '@app/components/settings-section/SettingsLinkRow';
import { SettingsRow } from '@app/components/settings-section/SettingsRow';
import { SettingsScreen } from '@app/components/settings-section/SettingsScreen';
import { SettingsSection } from '@app/components/settings-section/SettingsSection';
import { useAuthContext } from '@app/context/AuthContext';
import { theme } from '@app/styles/themes';

import { ProfileIdentity } from './components/ProfileIdentity';
import { SignedOutProfile } from './components/SignedOutProfile';
import {
  confirmDeleteAccount,
  confirmLogout,
  DELETE_ACCOUNT_FOOTER,
} from './util/profileActions';

export function SettingsProfileScreen() {
  const { user, logout } = useAuthContext();
  if (!user) {
    return <SignedOutProfile />;
  }

  return (
    <SettingsScreen>
      <SettingsSection footer={`User ID: ${user.id}`}>
        <View style={styles.identity}>
          <ProfileIdentity user={user} />
        </View>
        <SettingsLinkRow
          title='My channel'
          onPress={() => router.push(`/streams/streamer-profile/${user.login}`)}
        />
        <SettingsLinkRow
          title='Blocked users'
          onPress={() => router.push('/preferences/blocked-users')}
        />
      </SettingsSection>

      <SettingsSection footer={DELETE_ACCOUNT_FOOTER}>
        <SettingsRow
          title='Sign out'
          danger
          onPress={() => confirmLogout(logout)}
        />
        <SettingsRow
          title='Delete account'
          danger
          onPress={confirmDeleteAccount}
        />
      </SettingsSection>
    </SettingsScreen>
  );
}

const styles = StyleSheet.create({
  identity: {
    padding: theme.space16,
  },
});
