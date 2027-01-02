import { StyleSheet } from 'react-native';
import type { ReactNode } from 'react';
import Animated, {
  type SharedValue,
  useAnimatedStyle,
  useDerivedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

const LINGER_AFTER_LOAD_MS = 2200;

interface PlayerFooterProps {
  children: ReactNode;
  controlsOpacity: SharedValue<number>;
  coveredRight: number;
  isLoading: boolean;
  onTouchEnd: () => void;
  onTouchStart: () => void;
}

/**
 * Shows while the stream loads, a short time after that, and with the controls.
 */
export function PlayerFooter({
  children,
  controlsOpacity,
  coveredRight,
  isLoading,
  onTouchEnd,
  onTouchStart,
}: PlayerFooterProps) {
  const loadingOpacity = useDerivedValue(() =>
    isLoading
      ? 1
      : withDelay(LINGER_AFTER_LOAD_MS, withTiming(0, { duration: 160 })),
  );

  const animatedStyle = useAnimatedStyle(() => {
    const opacity = Math.max(loadingOpacity.get(), controlsOpacity.get());

    return { opacity, pointerEvents: opacity > 0.01 ? 'box-none' : 'none' };
  });

  return (
    <Animated.View
      onTouchCancel={onTouchEnd}
      onTouchEnd={onTouchEnd}
      onTouchStart={onTouchStart}
      style={[styles.footer, { right: coveredRight }, animatedStyle]}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  footer: {
    bottom: 0,
    left: 0,
    position: 'absolute',
  },
});
