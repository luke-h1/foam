import { type RefObject, useCallback, useEffect, useRef } from 'react';

import type { StreamPlayerRef } from '@app/components/stream-player/types';
import { goBackOrHome } from '@app/utils/navigation/goBackOrHome';

const RELEASE_BEFORE_BACK_MS = 120;

export function useReleaseAndGoBack(
  streamPlayerRef: RefObject<Pick<StreamPlayerRef, 'releaseMedia'> | null>,
) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  return useCallback(() => {
    streamPlayerRef.current?.releaseMedia();
    clearTimeout(timerRef.current);

    timerRef.current = setTimeout(() => {
      timerRef.current = undefined;
      goBackOrHome();
    }, RELEASE_BEFORE_BACK_MS);
  }, [streamPlayerRef]);
}
