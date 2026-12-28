import { useCallback, useLayoutEffect, useRef } from 'react';

import { router } from 'expo-router';

import { selection } from '@app/lib/haptics';

/**
 * A finished swipe reaches JS a moment after a tab press can, so
 * `settleSwipe` does nothing when the viewer has already picked another channel.
 */
export function useChannelSelection(login: string) {
  const latestLogin = useRef(login);

  useLayoutEffect(() => {
    latestLogin.current = login;
  }, [login]);

  const selectChannel = useCallback((next: string) => {
    latestLogin.current = next;
    selection();
    router.setParams({ id: next });
  }, []);

  const settleSwipe = useCallback(
    (from: string, to: string) => {
      if (latestLogin.current === from) {
        selectChannel(to);
      }
    },
    [selectChannel],
  );

  return { selectChannel, settleSwipe };
}
