import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useLinkingURL } from 'expo-linking';
import { router } from 'expo-router';

import { Text } from '@app/components/ui/text/Text';
import { useAuthContext } from '@app/context/AuthContext';
import { completeAuthWithCallbackUrl } from '@app/context/authLinking';
import { useSyncRef } from '@app/hooks/use-sync-ref';
import { theme } from '@app/styles/themes';
import { logger } from '@app/utils/logger';

function leaveCallbackScreen() {
  router.replace('/tabs/top');
}

export function AuthCallbackScreen() {
  const url = useLinkingURL();
  const { loginWithTwitch } = useAuthContext();
  const loginWithTwitchRef = useSyncRef(loginWithTwitch);

  useEffect(() => {
    let cancelled = false;

    if (!url) {
      leaveCallbackScreen();
      return undefined;
    }

    completeAuthWithCallbackUrl(url, loginWithTwitchRef.current)
      .then(result => {
        if (!cancelled && !result.ok) {
          leaveCallbackScreen();
        }
      })
      .catch((error: unknown) => {
        logger.auth.warn('Auth callback screen exchange failed', { error });

        if (!cancelled) {
          leaveCallbackScreen();
        }
      });

    return () => {
      cancelled = true;
    };
  }, [loginWithTwitchRef, url]);

  return (
    <View style={styles.container}>
      <ActivityIndicator
        color={theme.color.text}
        size='large'
        testID='loading-state'
      />
      <Text type='headline' align='center'>
        Signing in…
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    backgroundColor: theme.color.background,
    flex: 1,
    gap: theme.space16,
    justifyContent: 'center',
  },
});
