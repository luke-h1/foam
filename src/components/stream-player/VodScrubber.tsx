import { useEffect, useState } from 'react';
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  type SharedValue,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Text } from '@app/components/ui/text/Text';
import { sizeStyles } from '@app/components/ui/text/Text.styles';
import { impact } from '@app/lib/haptics';
import { theme } from '@app/styles/themes';
import { formatClockDuration } from '@app/utils/date-time/formatClockDuration';

import type { VodSkipDirection } from './constants';
import type { VodPlayback } from './types';

const THUMB_SIZE = 14;
const SCRUB_LABEL_INTERVAL_MS = 100;

export interface VodScrubberProps extends VodPlayback {
  onScrubEnd: () => void;
  onScrubStart: () => void;
  onSeek: (seconds: number) => void;
  onSkip: (direction: VodSkipDirection) => void;
}

function clampFraction(value: number): number {
  'worklet';

  return Math.min(Math.max(value, 0), 1);
}

interface CreateScrubGestureOptions {
  cancelScrub: () => void;
  commitSeek: (fraction: number) => void;
  duration: number;
  lastScheduledScrubSecond: SharedValue<number>;
  lastScrubLabelAtMs: SharedValue<number>;
  onScrubStart: () => void;
  playbackFractionValue: SharedValue<number>;
  scrubFraction: SharedValue<number>;
  showScrubSeconds: (seconds: number) => void;
  trackWidth: SharedValue<number>;
}

/**
 * Module-level factory so the worklets are not render-scope closures, which
 * React Compiler would refuse to optimize as an impure render call.
 */
function createScrubGesture({
  cancelScrub,
  commitSeek,
  duration,
  lastScheduledScrubSecond,
  lastScrubLabelAtMs,
  onScrubStart,
  playbackFractionValue,
  scrubFraction,
  showScrubSeconds,
  trackWidth,
}: CreateScrubGestureOptions) {
  const moveScrub = (x: number) => {
    'worklet';

    const fraction = clampFraction(x / trackWidth.get());
    const second = Math.floor(fraction * duration);

    scrubFraction.set(fraction);

    const now = Date.now();
    const labelIsDue =
      second !== lastScheduledScrubSecond.get() &&
      now - lastScrubLabelAtMs.get() >= SCRUB_LABEL_INTERVAL_MS;

    if (labelIsDue) {
      lastScheduledScrubSecond.set(second);
      lastScrubLabelAtMs.set(now);
      scheduleOnRN(showScrubSeconds, second);
    }
  };

  const pan = Gesture.Pan()
    .minDistance(1)
    .onBegin(event => {
      'worklet';

      scheduleOnRN(onScrubStart);
      moveScrub(event.x);
    })
    .onUpdate(event => {
      'worklet';

      moveScrub(event.x);
    })
    .onFinalize((_event, success) => {
      'worklet';

      const fraction = scrubFraction.get();
      const shouldSeek = success && fraction >= 0;

      if (shouldSeek) {
        playbackFractionValue.set(fraction);
      }

      scrubFraction.set(-1);
      lastScheduledScrubSecond.set(-1);
      lastScrubLabelAtMs.set(0);

      if (shouldSeek) {
        scheduleOnRN(commitSeek, fraction);
      } else {
        scheduleOnRN(cancelScrub);
      }
    });

  const tap = Gesture.Tap().onEnd(event => {
    'worklet';

    const fraction = clampFraction(event.x / trackWidth.get());

    playbackFractionValue.set(fraction);
    scheduleOnRN(commitSeek, fraction);
  });

  return Gesture.Exclusive(pan, tap);
}

export function VodScrubber({
  currentTime,
  duration,
  onScrubEnd,
  onScrubStart,
  onSeek,
  onSkip,
}: VodScrubberProps) {
  const trackWidth = useSharedValue(0);
  const scrubFraction = useSharedValue(-1);
  const lastScheduledScrubSecond = useSharedValue(-1);
  const lastScrubLabelAtMs = useSharedValue(0);
  const [scrubSeconds, setScrubSeconds] = useState<number | null>(null);

  const playbackFraction = duration > 0 ? currentTime / duration : 0;
  const playbackFractionValue = useSharedValue(playbackFraction);
  const shownSeconds = scrubSeconds ?? Math.floor(currentTime);

  useEffect(() => {
    playbackFractionValue.set(playbackFraction);
  }, [playbackFraction, playbackFractionValue]);

  const commitSeek = (fraction: number) => {
    setScrubSeconds(null);
    impact('light');
    onSeek(fraction * duration);
    onScrubEnd();
  };

  const cancelScrub = () => {
    setScrubSeconds(null);
    onScrubEnd();
  };

  const gesture = createScrubGesture({
    cancelScrub,
    commitSeek,
    duration,
    lastScheduledScrubSecond,
    lastScrubLabelAtMs,
    onScrubStart,
    playbackFractionValue,
    scrubFraction,
    showScrubSeconds: setScrubSeconds,
    trackWidth,
  });

  const shownFraction = useDerivedValue(() => {
    const activeScrubFraction = scrubFraction.get();

    return activeScrubFraction >= 0
      ? activeScrubFraction
      : playbackFractionValue.get();
  });

  const fillStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: shownFraction.get() }],
  }));

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: shownFraction.get() * trackWidth.get() - THUMB_SIZE / 2 },
      { scale: scrubFraction.get() >= 0 ? 1.3 : 1 },
    ],
  }));

  const handleTrackLayout = (event: LayoutChangeEvent) => {
    trackWidth.set(event.nativeEvent.layout.width);
  };

  return (
    <View style={styles.row}>
      <Text style={styles.time} tabular>
        {formatClockDuration(shownSeconds)}
      </Text>

      <GestureDetector gesture={gesture}>
        <View
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          accessibilityLabel='Seek'
          accessibilityRole='adjustable'
          accessibilityValue={{
            max: Math.floor(duration),
            min: 0,
            now: shownSeconds,
            text: formatClockDuration(shownSeconds),
          }}
          hitSlop={{ bottom: theme.space12, top: theme.space12 }}
          onAccessibilityAction={event => {
            onSkip(
              event.nativeEvent.actionName === 'increment' ? 'forward' : 'back',
            );
          }}
          onLayout={handleTrackLayout}
          style={styles.trackHitArea}
        >
          <View style={styles.track}>
            <Animated.View style={[styles.fill, fillStyle]} />
          </View>
          <Animated.View style={[styles.thumb, thumbStyle]} />
        </View>
      </GestureDetector>

      <Text style={styles.time} tabular>
        {formatClockDuration(Math.floor(duration))}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    backgroundColor: theme.color.accent,
    height: '100%',
    transformOrigin: 'left',
    width: '100%',
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: theme.space8,
  },
  thumb: {
    backgroundColor: theme.color.text,
    borderRadius: theme.radius.full,
    boxShadow: theme.elevation.floating,
    height: THUMB_SIZE,
    position: 'absolute',
    width: THUMB_SIZE,
  },
  time: {
    color: theme.color.text,
    ...sizeStyles.caption,
    fontWeight: '600',
    opacity: 0.88,
  },
  track: {
    backgroundColor: 'rgba(255, 255, 255, 0.32)',
    borderRadius: theme.radius.full,
    height: 4,
    overflow: 'hidden',
    width: '100%',
  },
  trackHitArea: {
    flex: 1,
    height: 28,
    justifyContent: 'center',
  },
});
