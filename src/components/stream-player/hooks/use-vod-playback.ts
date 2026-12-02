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

interface PendingSeek {
  sourceKey: string;
  target: number;
  untilMs: number;
}

/**
 * A report the page posted before a seek can arrive after it. Until the page
 * reports a position near the target, or this window passes, such a report is
 * stale.
 */
const SEEK_SETTLE_MS = 1500;
const SEEK_SETTLE_TOLERANCE_SECONDS = 2;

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
  const pendingSeekRef = useRef<PendingSeek | null>(null);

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

  const isStaleReport = useCallback(
    (currentTime: number) => {
      const pendingSeek = pendingSeekRef.current;

      if (!pendingSeek || pendingSeek.sourceKey !== sourceKey) {
        return false;
      }

      const settled =
        Date.now() > pendingSeek.untilMs ||
        Math.abs(currentTime - pendingSeek.target) <=
          SEEK_SETTLE_TOLERANCE_SECONDS;

      if (settled) {
        pendingSeekRef.current = null;
      }

      return !settled;
    },
    [sourceKey],
  );

  const reportPlayback = useCallback(
    (playback: VodPlayback) => {
      if (isStaleReport(playback.currentTime)) {
        return;
      }

      const canDeferWhileControlsHidden =
        !controlsVisibleRef.current &&
        readLatestPlayback()?.duration === playback.duration;

      if (canDeferWhileControlsHidden) {
        latestPlaybackRef.current = { playback, sourceKey };
        return;
      }

      commitPlayback(playback);
    },
    [commitPlayback, isStaleReport, readLatestPlayback, sourceKey],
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
      pendingSeekRef.current = {
        sourceKey,
        target: targetSeconds,
        untilMs: Date.now() + SEEK_SETTLE_MS,
      };
      commitPlayback({ ...latestPlayback, currentTime: targetSeconds });

      injectJS(
        `if (window.__foamSeekTo) { window.__foamSeekTo(${targetSeconds}); }`,
      );
    },
    [commitPlayback, injectJS, readLatestPlayback, resumeTimeRef, sourceKey],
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
    isStaleReport,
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
