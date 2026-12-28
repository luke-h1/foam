import { useRef } from 'react';
import {
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  View,
} from 'react-native';

import { router } from 'expo-router';

import { SettingsLinkRow } from '@app/components/settings-section/SettingsLinkRow';
import { SettingsRow } from '@app/components/settings-section/SettingsRow';
import { SettingsSection } from '@app/components/settings-section/SettingsSection';
import { Text } from '@app/components/ui/text/Text';
import { useAuthContext } from '@app/context/AuthContext';
import { useScrollToTop } from '@app/hooks/use-scroll-to-top';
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
  const scrollRef = useRef<ScrollViewInstance>(null);

  useScrollToTop(scrollRef);

  if (!user) {
    return <SignedOutProfile />;
  }

  return (
    <ScrollView
      ref={scrollRef}
      style={styles.scroll}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior='automatic'
    >
      <SettingsSection
        footer={
          <Text type='footnote' color='textSecondary'>
            {`User ID: ${user.id}`}
          </Text>
        }
      >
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

      <SettingsSection
        footer={
          <Text type='footnote' color='textSecondary'>
            {DELETE_ACCOUNT_FOOTER}
          </Text>
        }
      >
        <SettingsRow
          title='Sign out'
          danger
          chevron={false}
          onPress={() => confirmLogout(logout)}
        />
        <SettingsRow
          title='Delete account'
          danger
          chevron={false}
          onPress={confirmDeleteAccount}
        />
      </SettingsSection>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: theme.space48,
    paddingHorizontal: theme.space16,
    paddingTop: theme.space16,
  },
  identity: {
    padding: theme.space16,
  },
  scroll: {
    flex: 1,
  },
});
