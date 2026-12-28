import { StyleSheet } from 'react-native';

import {
  Button,
  Form,
  Host,
  RNHostView,
  Section,
  Text as NativeText,
} from '@expo/ui/swift-ui';
import { router } from 'expo-router';

import { FormNavigationRow } from '@app/components/form-navigation-row/FormNavigationRow';
import { useAuthContext } from '@app/context/AuthContext';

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
    <Host style={styles.host}>
      <Form>
        <Section footer={<NativeText>{`User ID: ${user.id}`}</NativeText>}>
          <RNHostView matchContents>
            <ProfileIdentity user={user} />
          </RNHostView>
          <FormNavigationRow
            label='My channel'
            onPress={() =>
              router.push(`/streams/streamer-profile/${user.login}`)
            }
          />
          <FormNavigationRow
            label='Blocked users'
            onPress={() => router.push('/preferences/blocked-users')}
          />
        </Section>

        <Section footer={<NativeText>{DELETE_ACCOUNT_FOOTER}</NativeText>}>
          <Button
            label='Sign out'
            // oxlint-disable-next-line react-doctor/aria-role -- SwiftUI Button role, not ARIA
            role='destructive'
            onPress={() => confirmLogout(logout)}
          />
          <Button
            label='Delete account'
            // oxlint-disable-next-line react-doctor/aria-role -- SwiftUI Button role, not ARIA
            role='destructive'
            onPress={confirmDeleteAccount}
          />
        </Section>
      </Form>
    </Host>
  );
}

const styles = StyleSheet.create({
  host: {
    flex: 1,
  },
});
