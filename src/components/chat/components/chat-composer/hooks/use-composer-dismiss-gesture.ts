import { useCallback, useMemo } from 'react';
import { Directions, Gesture } from 'react-native-gesture-handler';
import { KeyboardController } from 'react-native-keyboard-controller';
import {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import {
  COMPOSER_DISMISS_DRAG_DISTANCE,
  COMPOSER_DISMISS_VELOCITY,
  COMPOSER_DRAG_LIMIT,
} from '../util/composerDismissConstants';

export function useComposerDismissGesture(onDismiss?: () => void) {
  const composerDragOffset = useSharedValue(0);

  const dismissComposer = useCallback(() => {
    void KeyboardController.dismiss();
    onDismiss?.();
  }, [onDismiss]);

  const composerAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: composerDragOffset.get() }],
  }));

  const composerGesture = useMemo(() => {
    const composerPanGesture = Gesture.Pan()
      .activeOffsetY(4)
      .failOffsetX([-40, 40])
      .onUpdate(event => {
        composerDragOffset.set(
          Math.max(0, Math.min(event.translationY, COMPOSER_DRAG_LIMIT)),
        );
      })
      .onEnd(event => {
        const shouldDismiss =
          event.translationY > COMPOSER_DISMISS_DRAG_DISTANCE ||
          event.velocityY > COMPOSER_DISMISS_VELOCITY;

        if (shouldDismiss) {
          scheduleOnRN(dismissComposer);
        }
      })
      .onFinalize(() => {
        composerDragOffset.set(
          withSpring(0, {
            damping: 18,
            stiffness: 220,
          }),
        );
      });

    const composerFlingGesture = Gesture.Fling()
      .direction(Directions.DOWN)
      .onEnd(() => {
        scheduleOnRN(dismissComposer);
      });

    return Gesture.Simultaneous(composerPanGesture, composerFlingGesture);
  }, [composerDragOffset, dismissComposer]);

  return { composerAnimatedStyle, composerGesture };
}
