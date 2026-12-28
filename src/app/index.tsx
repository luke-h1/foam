import { useEffect, useState, useSyncExternalStore } from 'react';

import { Redirect, router } from 'expo-router';

import { EmptyState } from '@app/components/ui/empty-state/EmptyState';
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
import {
  getHomeTab,
  setGuessedHomeTab,
  wasSignedIn,
} from '@app/utils/navigation/homeTab';

const MAX_AUTH_WAIT_MS = 2000;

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
    <EmptyState
      button='Browse'
      buttonOnPress={() => router.replace('/tabs/top')}
      heading="Couldn't check your account"
      iconName='exclamationmark.triangle'
    />
  );
}
