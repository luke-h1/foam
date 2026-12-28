import { memo, useEffect, useRef, useState } from 'react';
import {
  type AccessibilityActionInfo,
  type GestureResponderEvent,
  View,
} from 'react-native';

import {
  CHAT_PRESS_HIT_SLOP,
  chatPressedStyle,
} from './ChatMessagePressable.styles';
import type { ChatMessagePressableProps } from './ChatMessagePressable.types';

/**
 * A touch that moves further than this from where it landed is a scroll or
 * a drag, not a tap. Close to Pressable's press rectangle for a badge-sized
 * target once its hit slop and 20pt press retention are added.
 */
const PRESS_MOVE_TOLERANCE_DP = 24;

/**
 * Pressable's default `minPressDuration`: a quick tap still shows the pressed
 * highlight for this long, so the press reads as feedback.
 */
const MIN_PRESSED_MS = 130;

interface ActiveTouch {
  grantedAt: number;
  originX: number;
  originY: number;
}

const alwaysRespond = () => true;
const ACTIVATE_ACTION: AccessibilityActionInfo[] = [{ name: 'activate' }];

/**
 * A press target for chat rows that uses the responder system directly.
 * `Pressable` creates a `Pressability` object with many handlers for each
 * target, and a busy chat screen has hundreds of targets.
 *
 * This keeps only what chat uses: the pressed highlight, hit slop, the button
 * role and label, and press. Web uses
 * `ChatMessagePressable.web.tsx`, which keeps `Pressable` for the keyboard.
 */
function ChatMessagePressableComponent({
  accessibilityLabel,
  children,
  onPress,
  style,
  testID,
}: ChatMessagePressableProps) {
  const [pressed, setPressed] = useState(false);

  const touchRef = useRef<ActiveTouch | null>(null);
  const unpressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearUnpressTimer = () => {
    if (unpressTimerRef.current) {
      clearTimeout(unpressTimerRef.current);
      unpressTimerRef.current = null;
    }
  };

  useEffect(() => clearUnpressTimer, []);

  if (!onPress) {
    return (
      <View style={style} testID={testID}>
        {children}
      </View>
    );
  }

  const handleGrant = (event: GestureResponderEvent) => {
    clearUnpressTimer();

    touchRef.current = {
      grantedAt: Date.now(),
      originX: event.nativeEvent.pageX,
      originY: event.nativeEvent.pageY,
    };

    setPressed(true);
  };

  const handleMove = (event: GestureResponderEvent) => {
    const touch = touchRef.current;

    if (!touch) {
      return;
    }

    const { pageX, pageY } = event.nativeEvent;

    if (
      Math.abs(pageX - touch.originX) > PRESS_MOVE_TOLERANCE_DP ||
      Math.abs(pageY - touch.originY) > PRESS_MOVE_TOLERANCE_DP
    ) {
      touchRef.current = null;
      setPressed(false);
    }
  };

  const handleRelease = () => {
    const touch = touchRef.current;
    touchRef.current = null;

    const remainingPressedMs = touch
      ? MIN_PRESSED_MS - (Date.now() - touch.grantedAt)
      : 0;

    if (remainingPressedMs > 0) {
      unpressTimerRef.current = setTimeout(() => {
        unpressTimerRef.current = null;
        setPressed(false);
      }, remainingPressedMs);
    } else {
      setPressed(false);
    }

    if (touch) {
      onPress();
    }
  };

  const handleTerminate = () => {
    touchRef.current = null;
    setPressed(false);
  };

  return (
    <View
      accessible
      accessibilityLabel={accessibilityLabel}
      accessibilityRole='button'
      accessibilityActions={ACTIVATE_ACTION}
      onAccessibilityAction={() => onPress()}
      hitSlop={CHAT_PRESS_HIT_SLOP}
      onResponderGrant={handleGrant}
      onResponderMove={handleMove}
      onResponderRelease={handleRelease}
      onResponderTerminate={handleTerminate}
      onResponderTerminationRequest={alwaysRespond}
      onStartShouldSetResponder={alwaysRespond}
      style={pressed ? [style, chatPressedStyle] : style}
      testID={testID}
    >
      {children}
    </View>
  );
}

export const ChatMessagePressable = memo(ChatMessagePressableComponent);
