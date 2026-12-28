import { useEffect } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

import { router, usePathname } from 'expo-router';

import { useAuthContext } from '@app/context/AuthContext';
import { hideLaunchSplash } from '@app/lib/launchSplash';
import {
  getGuessedHomeTab,
  getHomeTab,
  rememberSignedIn,
  setGuessedHomeTab,
} from '@app/utils/navigation/homeTab';

function afterNextPaint(callback: () => void) {
  let frame = requestAnimationFrame(() => {
    frame = requestAnimationFrame(callback);
  });

  return () => cancelAnimationFrame(frame);
}

function useHideSplashAtDestination(pathname: string) {
  const reduceMotion = useReducedMotion();
  const isAtDestination = pathname !== '/';

  useEffect(() => {
    if (!isAtDestination) {
      return;
    }

    return afterNextPaint(() => hideLaunchSplash({ fade: !reduceMotion }));
  }, [isAtDestination, reduceMotion]);
}

function useRememberSignedIn(isLoggedIn: boolean | undefined) {
  useEffect(() => {
    if (isLoggedIn === undefined) {
      return;
    }

    rememberSignedIn(isLoggedIn);
  }, [isLoggedIn]);
}

function useCorrectGuessedHomeTab(isLoggedIn: boolean | undefined) {
  const pathname = usePathname();

  useEffect(() => {
    const guessedTab = getGuessedHomeTab();

    if (!guessedTab || pathname === '/') {
      return;
    }

    if (pathname !== guessedTab) {
      setGuessedHomeTab(undefined);
      return;
    }

    if (isLoggedIn === undefined) {
      return;
    }

    setGuessedHomeTab(undefined);
    const homeTab = getHomeTab(isLoggedIn);

    if (homeTab !== guessedTab) {
      router.replace(homeTab);
    }
  }, [isLoggedIn, pathname]);
}

export function LaunchEffects() {
  const pathname = usePathname();
  const { authState, ready } = useAuthContext();
  const isLoggedIn = ready ? authState?.isLoggedIn : undefined;

  useHideSplashAtDestination(pathname);
  useRememberSignedIn(isLoggedIn);
  useCorrectGuessedHomeTab(isLoggedIn);

  return null;
}
