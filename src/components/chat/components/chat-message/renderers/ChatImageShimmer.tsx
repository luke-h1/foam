import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { theme } from '@app/styles/themes';

const PULSE_DURATION_MS = 750;
const PULSE_MIN = 0.35;
const PULSE_MAX = 0.85;

export function ChatImageShimmer({ animate = true }: { animate?: boolean }) {
  const opacity = useSharedValue(PULSE_MIN);

  useEffect(() => {
    if (!animate) {
      cancelAnimation(opacity);
      opacity.set(PULSE_MIN);
      return;
    }

    opacity.set(
      withRepeat(
        withTiming(PULSE_MAX, {
          duration: PULSE_DURATION_MS,
          easing: Easing.inOut(Easing.ease),
        }),
        -1,
        true,
      ),
    );

    return () => {
      cancelAnimation(opacity);
    };
  }, [animate, opacity]);

  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.get() }));

  return (
    <Animated.View
      pointerEvents='none'
      style={[StyleSheet.absoluteFill, styles.fill, animatedStyle]}
      testID='chat-image-shimmer'
    />
  );
}

const styles = StyleSheet.create({
  fill: {
    backgroundColor: theme.color.border,
    borderRadius: theme.radius.sm,
    borderCurve: 'continuous',
  },
});
