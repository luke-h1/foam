import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

import { router, usePathname } from 'expo-router';

import { useAuthContext } from '@app/context/AuthContext';
import { hideLaunchSplash } from '@app/lib/launchSplash';
import {
  getHomeTab,
  rememberSignedIn,
  wasSignedIn,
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
function useCorrectGuessedHomeTab(pathname: string) {
  const { authState, ready } = useAuthContext();
  const [guessedTab] = useState(() => getHomeTab(wasSignedIn()));
  const hasSettledRef = useRef(false);
  const isLoggedIn = ready ? authState?.isLoggedIn : undefined;

  useEffect(() => {
    if (isLoggedIn === undefined) {
      return;
    }

    rememberSignedIn(isLoggedIn);

    if (hasSettledRef.current || pathname === '/') {
      return;
    }

    hasSettledRef.current = true;
    const homeTab = getHomeTab(isLoggedIn);

    if (homeTab !== guessedTab && pathname === guessedTab) {
      router.replace(homeTab);
    }
  }, [guessedTab, isLoggedIn, pathname]);
}

export function LaunchEffects() {
  const pathname = usePathname();

  useHideSplashAtDestination(pathname);
  useCorrectGuessedHomeTab(pathname);

  return null;
}
