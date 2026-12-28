import { Alert } from 'react-native';

import { router } from 'expo-router';
import { toast } from 'sonner-native';

import { openLinkInBrowser } from '@app/utils/browser/openLinkInBrowser';
import { logger } from '@app/utils/logger';

const TWITCH_ACCOUNT_SETTINGS_URL = 'https://www.twitch.tv/settings/security';

export const DELETE_ACCOUNT_FOOTER =
  "Twitch handles account deletion. Delete account opens Twitch's Security and Privacy settings.";

export function formatMemberSince(createdAt?: string) {
  if (!createdAt) {
    return undefined;
  }

  const date = new Date(createdAt);

  if (Number.isNaN(date.getTime())) {
    return undefined;
  }

  return date.toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });
}

export function confirmDeleteAccount() {
  Alert.alert(
    'Delete account?',
    "Foam has no accounts of its own. You sign in with Twitch. To delete your account for good, continue to Twitch's account settings. To only remove your login from this device, use Sign out above.",
    [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Continue to Twitch',
        style: 'destructive',
        onPress: () => openLinkInBrowser(TWITCH_ACCOUNT_SETTINGS_URL),
      },
    ],
  );
}

export async function signOut(logout: () => Promise<void>): Promise<void> {
  try {
    await logout();
    router.replace('/tabs/top');
  } catch (error) {
    logger.main.warn('Sign out failed', error);
    toast.error("Couldn't sign out. Try again.");
  }
}

export function confirmLogout(logout: () => Promise<void>) {
  Alert.alert('Sign out?', undefined, [
    { text: 'Cancel', style: 'cancel' },
    {
      text: 'Sign out',
      style: 'destructive',
      onPress: () => {
        void signOut(logout);
      },
    },
  ]);
}
