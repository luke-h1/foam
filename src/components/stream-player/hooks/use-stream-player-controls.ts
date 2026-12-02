import { useCallback, useMemo, useRef, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import { Directions, Gesture } from 'react-native-gesture-handler';
import type { SharedValue } from 'react-native-reanimated';
import { useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { useSyncRef } from '@app/hooks/use-sync-ref';
import { useUnmountCallback } from '@app/hooks/use-unmount-callback';
import { impact } from '@app/lib/haptics';

const DOUBLE_TAP_WINDOW_MS = 260;

const PLAY_PAUSE_THROTTLE_MS = 500;

const CONTROLS_AUTO_HIDE_MS = 5000;
const CONTROLS_FADE = { duration: 140 } as const;

export type VideoTapSide = 'left' | 'right';

interface CreateVideoTapGestureOptions {
  controlsOpacity: SharedValue<number>;
  controlsTarget: SharedValue<number>;
  handleSwipeDown: () => void;
  handleTapSettled: (
    nowShown: boolean,
    tapTime: number,
    side: VideoTapSide,
  ) => void;
  hasDoubleTap: boolean;
  hasSwipeDown: boolean;
  lastTapAtMs: SharedValue<number>;
  videoAreaWidth: SharedValue<number>;
}

/**
 * Module-level factory so the worklets are not render-scope closures, which
 * React Compiler would refuse to optimize as an impure render call.
 */
function createVideoTapGesture({
  controlsOpacity,
  controlsTarget,
  handleSwipeDown,
  handleTapSettled,
  hasDoubleTap,
  hasSwipeDown,
  lastTapAtMs,
  videoAreaWidth,
}: CreateVideoTapGestureOptions) {
  const tap = Gesture.Tap()
    .numberOfTaps(1)
    .onEnd(event => {
      'worklet';

      const tapTime = Date.now();
      const isDoubleTap =
        hasDoubleTap && tapTime - lastTapAtMs.get() < DOUBLE_TAP_WINDOW_MS;

      lastTapAtMs.set(isDoubleTap ? 0 : tapTime);

      const shown = controlsTarget.get() > 0.5;
      const nextShown = isDoubleTap || !shown ? 1 : 0;
      const side: VideoTapSide =
        event.x < videoAreaWidth.get() / 2 ? 'left' : 'right';

      controlsTarget.set(nextShown);
      controlsOpacity.set(withTiming(nextShown, CONTROLS_FADE));
      scheduleOnRN(handleTapSettled, nextShown === 1, tapTime, side);
    });

  if (!hasSwipeDown) {
    return tap;
  }

  return Gesture.Simultaneous(
    tap,
    Gesture.Fling()
      .direction(Directions.DOWN)
      .onEnd(() => {
        'worklet';

        scheduleOnRN(handleSwipeDown);
      }),
  );
}

interface UseStreamPlayerControlsOptions {
  onVideoAreaDoubleTap?: (side: VideoTapSide) => void;
  onVideoAreaPress?: () => void;
  onVideoAreaSwipeDown?: () => void;
  pause: () => void;
  play: () => void;
  playerIsPaused: boolean;
}

export function useStreamPlayerControls({
  onVideoAreaDoubleTap,
  onVideoAreaPress,
  onVideoAreaSwipeDown,
  pause,
  play,
  playerIsPaused,
}: UseStreamPlayerControlsOptions) {
  const controlsOpacity = useSharedValue(0);
  const videoAreaWidth = useSharedValue(0);

  const controlsTarget = useSharedValue(0);
  const lastTapAtMs = useSharedValue(0);
  const [controlsVisible, setControlsVisible] = useState(false);
  const controlsTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTapAtRef = useRef(0);

  const clearAutoHide = useCallback(() => {
    if (controlsTimeoutRef.current) {
      clearTimeout(controlsTimeoutRef.current);
      controlsTimeoutRef.current = null;
    }
  }, []);

  const armAutoHide = useCallback(() => {
    clearAutoHide();
    controlsTimeoutRef.current = setTimeout(() => {
      controlsTimeoutRef.current = null;
      controlsTarget.set(0);
      controlsOpacity.set(withTiming(0, CONTROLS_FADE));
      setControlsVisible(false);
    }, CONTROLS_AUTO_HIDE_MS);
  }, [clearAutoHide, controlsOpacity, controlsTarget]);

  const forceHideControls = useCallback(() => {
    clearAutoHide();
    controlsTarget.set(0);
    controlsOpacity.set(withTiming(0, CONTROLS_FADE));
    setControlsVisible(false);
  }, [clearAutoHide, controlsOpacity, controlsTarget]);

  const fadeInControls = useCallback(() => {
    controlsTarget.set(1);
    controlsOpacity.set(withTiming(1, CONTROLS_FADE));
    setControlsVisible(true);
  }, [controlsOpacity, controlsTarget]);

  const revealControls = useCallback(() => {
    fadeInControls();
    armAutoHide();
  }, [armAutoHide, fadeInControls]);

  const holdControls = useCallback(() => {
    fadeInControls();
    clearAutoHide();
  }, [clearAutoHide, fadeInControls]);

  useUnmountCallback(clearAutoHide);

  const gestureHandlersRef = useSyncRef({
    onVideoAreaDoubleTap,
    onVideoAreaPress,
    onVideoAreaSwipeDown,
  });

  const handleTapSettled = useCallback(
    (nowShown: boolean, tapTime: number, side: VideoTapSide) => {
      const handlers = gestureHandlersRef.current;
      const isDoubleTap = tapTime - lastTapAtRef.current < DOUBLE_TAP_WINDOW_MS;

      if (isDoubleTap && handlers.onVideoAreaDoubleTap) {
        lastTapAtRef.current = 0;
        impact('light');
        handlers.onVideoAreaDoubleTap(side);
        revealControls();
        return;
      }

      if (isDoubleTap && handlers.onVideoAreaPress) {
        lastTapAtRef.current = 0;
        forceHideControls();
        impact('light');
        handlers.onVideoAreaPress();
        return;
      }

      lastTapAtRef.current = tapTime;
      setControlsVisible(nowShown);

      if (nowShown) {
        armAutoHide();
      } else {
        clearAutoHide();
      }
    },
    [
      armAutoHide,
      clearAutoHide,
      forceHideControls,
      gestureHandlersRef,
      revealControls,
    ],
  );

  const handleSwipeDown = useCallback(() => {
    impact('medium');
    forceHideControls();
    gestureHandlersRef.current.onVideoAreaSwipeDown?.();
  }, [forceHideControls, gestureHandlersRef]);

  const videoTapGesture = useMemo(
    () =>
      // react-doctor-disable-next-line react-hooks-js/refs -- shared values only read in worklets at gesture time, never during render
      createVideoTapGesture({
        controlsOpacity,
        controlsTarget,
        handleSwipeDown,
        handleTapSettled,
        hasDoubleTap: onVideoAreaDoubleTap !== undefined,
        hasSwipeDown: onVideoAreaSwipeDown !== undefined,
        lastTapAtMs,
        videoAreaWidth,
      }),
    [
      controlsOpacity,
      controlsTarget,
      handleSwipeDown,
      handleTapSettled,
      lastTapAtMs,
      onVideoAreaDoubleTap,
      onVideoAreaSwipeDown,
      videoAreaWidth,
    ],
  );

  const handleVideoAreaLayout = useCallback(
    (event: LayoutChangeEvent) => {
      videoAreaWidth.set(event.nativeEvent.layout.width);
    },
    [videoAreaWidth],
  );

  const lastPlayPauseAtRef = useRef(0);

  const handlePlayPause = useCallback(() => {
    const now = Date.now();

    if (now - lastPlayPauseAtRef.current < PLAY_PAUSE_THROTTLE_MS) {
      revealControls();
      return;
    }

    lastPlayPauseAtRef.current = now;

    if (playerIsPaused) {
      play();
    } else {
      pause();
    }

    revealControls();
  }, [pause, play, playerIsPaused, revealControls]);

  return {
    controlsOpacity,
    controlsVisible,
    handlePlayPause,
    handleVideoAreaLayout,
    holdControls,
    revealControls,
    videoTapGesture,
  };
}
