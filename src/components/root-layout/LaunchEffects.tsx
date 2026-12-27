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

function useHideSplashAtDestination(pathname: string) {
  const reduceMotion = useReducedMotion();
  const isAtDestination = pathname !== '/';

  useEffect(() => {
    if (!isAtDestination) {
      return;
    }

    // The first frame commits the destination and the second one shows it.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        hideLaunchSplash({ fade: !reduceMotion });
      });
    });

    return () => cancelAnimationFrame(frame);
  }, [isAtDestination, reduceMotion]);
}

/**
 * Slow auth opens the tab that the last session used. When auth then resolves
 * the other way, this moves the user to the right tab, unless they left it.
 */
function useCorrectGuessedHomeTab() {
  const pathname = usePathname();
  const { authState, ready } = useAuthContext();
  const isLoggedIn = ready ? authState?.isLoggedIn : undefined;

  useEffect(() => {
    if (isLoggedIn === undefined) {
      return;
    }

    rememberSignedIn(isLoggedIn);
  }, [isLoggedIn]);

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

  useHideSplashAtDestination(pathname);
  useCorrectGuessedHomeTab();

  return null;
}
