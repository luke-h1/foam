import { useCallback, useRef, useState } from 'react';
import type { RefObject } from 'react';

import {
  VOD_SKIP_SECONDS,
  type VodPlaybackRate,
  type VodSkipDirection,
} from '../constants';
import type { VodPlayback } from '../types';
import { clampVodSeconds } from '../util/clampVodSeconds';

interface VodSession {
  playback: VodPlayback | null;
  playbackRate: VodPlaybackRate;
  sourceKey: string;
}

interface LatestVodPlayback {
  playback: VodPlayback;
  sourceKey: string;
}

interface UseVodPlaybackOptions {
  injectJS: (script: string) => void;
  resumeTimeRef: RefObject<number>;
  sourceKey: string;
}

export function useVodPlayback({
  injectJS,
  resumeTimeRef,
  sourceKey,
}: UseVodPlaybackOptions) {
  const [session, setSession] = useState<VodSession | null>(null);
  const currentSession = session?.sourceKey === sourceKey ? session : null;
  const vodPlayback = currentSession?.playback ?? null;
  const playbackRate = currentSession?.playbackRate ?? 1;

  const latestPlaybackRef = useRef<LatestVodPlayback | null>(null);
  const controlsVisibleRef = useRef(false);

  const readLatestPlayback = useCallback(
    () =>
      latestPlaybackRef.current?.sourceKey === sourceKey
        ? latestPlaybackRef.current.playback
        : null,
    [sourceKey],
  );

  const updateSession = useCallback(
    (update: (previous: VodSession) => VodSession) => {
      setSession(prev => {
        const current: VodSession =
          prev?.sourceKey === sourceKey
            ? prev
            : { playback: null, playbackRate: 1, sourceKey };

        const next = update(current);

        return next === current ? prev : next;
      });
    },
    [sourceKey],
  );

  const commitPlayback = useCallback(
    (playback: VodPlayback) => {
      latestPlaybackRef.current = { playback, sourceKey };
      updateSession(current => ({ ...current, playback }));
    },
    [sourceKey, updateSession],
  );

  const reportPlayback = useCallback(
    (playback: VodPlayback) => {
      const canDeferWhileControlsHidden =
        !controlsVisibleRef.current &&
        readLatestPlayback()?.duration === playback.duration;

      if (canDeferWhileControlsHidden) {
        latestPlaybackRef.current = { playback, sourceKey };
        return;
      }

      commitPlayback(playback);
    },
    [commitPlayback, readLatestPlayback, sourceKey],
  );

  const setControlsVisible = useCallback(
    (visible: boolean) => {
      controlsVisibleRef.current = visible;

      const latestPlayback = readLatestPlayback();

      if (visible && latestPlayback) {
        commitPlayback(latestPlayback);
      }
    },
    [commitPlayback, readLatestPlayback],
  );

  const seekTo = useCallback(
    (seconds: number) => {
      const latestPlayback = readLatestPlayback();

      if (!latestPlayback || !Number.isFinite(seconds)) {
        return;
      }

      const targetSeconds = clampVodSeconds(seconds, latestPlayback.duration);

      resumeTimeRef.current = targetSeconds;
      commitPlayback({ ...latestPlayback, currentTime: targetSeconds });

      injectJS(
        `if (window.__foamSeekTo) { window.__foamSeekTo(${targetSeconds}); }`,
      );
    },
    [commitPlayback, injectJS, readLatestPlayback, resumeTimeRef],
  );

  const skip = useCallback(
    (direction: VodSkipDirection) => {
      const latestPlayback = readLatestPlayback();

      if (latestPlayback) {
        seekTo(
          latestPlayback.currentTime +
            (direction === 'back' ? -VOD_SKIP_SECONDS : VOD_SKIP_SECONDS),
        );
      }
    },
    [readLatestPlayback, seekTo],
  );

  const injectPlaybackRate = useCallback(
    (rate: VodPlaybackRate) => {
      injectJS(
        `if (window.__foamSetPlaybackRate) { window.__foamSetPlaybackRate(${rate}); }`,
      );
    },
    [injectJS],
  );

  const setPlaybackRate = useCallback(
    (rate: VodPlaybackRate) => {
      updateSession(current =>
        current.playbackRate === rate
          ? current
          : { ...current, playbackRate: rate },
      );

      injectPlaybackRate(rate);
    },
    [injectPlaybackRate, updateSession],
  );

  const restorePlaybackRate = useCallback(() => {
    if (playbackRate !== 1) {
      injectPlaybackRate(playbackRate);
    }
  }, [injectPlaybackRate, playbackRate]);

  return {
    playbackRate,
    reportPlayback,
    restorePlaybackRate,
    seekTo,
    setControlsVisible,
    setPlaybackRate,
    skip,
    vodPlayback,
  };
}
