import { useLayoutEffect, useMemo } from 'react';
import { Gesture } from 'react-native-gesture-handler';
import {
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { spring } from '@app/styles/motion';

const ACTIVATION_DISTANCE = 14;

const END_RESISTANCE = 0.3;

/**
 * How far ahead, in seconds, the release velocity carries the page. A flick
 * then changes the channel without a long drag.
 */
const VELOCITY_PROJECTION_SECONDS = 0.2;

const SETTLE_SPRING = {
  ...spring.responsive,
  overshootClamping: true,
} as const;

interface CreateChannelPanOptions {
  bottomExclusion: number;
  channelCount: number;
  onSettle: (index: number) => void;
  playerIndex: SharedValue<number>;
  position: SharedValue<number>;
  startPosition: SharedValue<number>;
  width: number;
}

/**
 * Module-level factory so the worklets are not render-scope closures, which
 * React Compiler would refuse to optimize as an impure render call.
 */
function createChannelPan({
  bottomExclusion,
  channelCount,
  onSettle,
  playerIndex,
  position,
  startPosition,
  width,
}: CreateChannelPanOptions) {
  const lastIndex = channelCount - 1;

  return Gesture.Pan()
    .enabled(channelCount > 1)
    .maxPointers(1)
    .hitSlop({ bottom: -bottomExclusion })
    .activeOffsetX([-ACTIVATION_DISTANCE, ACTIVATION_DISTANCE])
    .failOffsetY([-ACTIVATION_DISTANCE, ACTIVATION_DISTANCE])
    .onStart(() => {
      'worklet';

      startPosition.set(position.get());
    })
    .onUpdate(event => {
      'worklet';

      const from = playerIndex.get();
      const next = startPosition.get() - event.translationX / width;

      const inRange = Math.min(
        lastIndex,
        from + 1,
        Math.max(0, from - 1, next),
      );

      position.set(inRange + (next - inRange) * END_RESISTANCE);
    })
    .onEnd((event, isSuccess) => {
      'worklet';

      const from = playerIndex.get();
      const projected =
        position.get() -
        (event.velocityX * VELOCITY_PROJECTION_SECONDS) / width;

      const target = isSuccess
        ? Math.min(
            lastIndex,
            from + 1,
            Math.max(0, from - 1, Math.round(projected)),
          )
        : from;

      position.set(
        withSpring(target, SETTLE_SPRING, finished => {
          if (finished && target !== from) {
            scheduleOnRN(onSettle, target);
          }
        }),
      );
    });
}

interface UseChannelSwipeOptions {
  /**
   * The height at the bottom of the video where a drag scrolls the channel tabs
   * instead.
   */
  bottomExclusion: number;
  channelCount: number;
  index: number;
  onSettle: (index: number) => void;
  width: number;
}

/**
 * `position` is the page under the finger and `playerIndex` is the page that
 * holds the player. The two differ from the end of a swipe until React has
 * committed the new channel, so the poster of that channel stays on screen and
 * the old video never comes back for a frame.
 */
export function useChannelSwipe({
  bottomExclusion,
  channelCount,
  index,
  onSettle,
  width,
}: UseChannelSwipeOptions) {
  const position = useSharedValue(index);
  const playerIndex = useSharedValue(index);
  const startPosition = useSharedValue(index);

  useLayoutEffect(() => {
    playerIndex.set(index);
    position.set(index);
  }, [index, playerIndex, position]);

  const swipeGesture = useMemo(
    () =>
      // react-doctor-disable-next-line react-hooks-js/refs -- shared values only read in worklets at gesture time, never during render
      createChannelPan({
        bottomExclusion,
        channelCount,
        onSettle,
        playerIndex,
        position,
        startPosition,
        width,
      }),
    [
      bottomExclusion,
      channelCount,
      onSettle,
      playerIndex,
      position,
      startPosition,
      width,
    ],
  );

  const playerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: (playerIndex.get() - position.get()) * width }],
  }));

  return { playerStyle, position, swipeGesture };
}
