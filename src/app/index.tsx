import { useEffect, useState, useSyncExternalStore } from 'react';
import { StyleSheet, View } from 'react-native';

import { Redirect, router } from 'expo-router';

import { Button } from '@app/components/button/Button';
import { Text } from '@app/components/ui/text/Text';
import { useAuthContext } from '@app/context/AuthContext';
import { useStartupMark } from '@app/hooks/use-startup-mark';
import {
  hideLaunchSplash,
  isLaunchSplashVisible,
  subscribeToLaunchSplash,
} from '@app/lib/launchSplash';
import { storage } from '@app/lib/storage';
import { ONBOARDING_SEEN_KEY } from '@app/screens/onboarding/constants';
import { isE2EMode } from '@app/services/api/env';
import { theme } from '@app/styles/themes';
import {
  getHomeTab,
  setGuessedHomeTab,
  wasSignedIn,
} from '@app/utils/navigation/homeTab';

const MAX_AUTH_WAIT_MS = 2000;

/**
 * True once the splash is gone or auth has had its 2 seconds, so the destination
 * can open with its own skeleton.
 */
function useShouldStopWaitingForAuth(): boolean {
  const [hasTimedOut, setHasTimedOut] = useState(false);
  const isSplashVisible = useSyncExternalStore(
    subscribeToLaunchSplash,
    isLaunchSplashVisible,
    isLaunchSplashVisible,
  );

  useEffect(() => {
    const timeout = setTimeout(() => setHasTimedOut(true), MAX_AUTH_WAIT_MS);
    return () => clearTimeout(timeout);
  }, []);

  return hasTimedOut || !isSplashVisible;
}

export default function IndexRoute() {
  useStartupMark('index_route_render');
  const { authState, ready } = useAuthContext();
  const shouldStopWaitingForAuth = useShouldStopWaitingForAuth();
  const hasSeenOnboarding = storage.getBoolean(ONBOARDING_SEEN_KEY);

  if (!hasSeenOnboarding && !isE2EMode) {
    return <Redirect href='/onboarding' />;
  }

  if (!ready) {
    return shouldStopWaitingForAuth ? <GuessedHomeTabRedirect /> : null;
  }

  if (!authState) {
    return <AuthStateMissing />;
  }

  return <Redirect href={getHomeTab(authState.isLoggedIn)} />;
}

function GuessedHomeTabRedirect() {
  const tab = getHomeTab(wasSignedIn());

  useEffect(() => {
    setGuessedHomeTab(tab);
  }, [tab]);

  return <Redirect href={tab} />;
}

function AuthStateMissing() {
  useEffect(() => {
    hideLaunchSplash({ fade: false });
  }, []);

  return (
    <View style={styles.container}>
      <Text type='title3' align='center' style={styles.message}>
        Authentication state is not ready.
      </Text>
      <Button
        onPress={() => {
          router.replace('/tabs/top');
        }}
      >
        <Text type='headline' color='accent' contrast align='center'>
          Continue
        </Text>
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    backgroundColor: theme.color.background.dark,
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: theme.space28,
  },
  message: {
    marginTop: theme.space16,
  },
});
