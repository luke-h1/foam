import { StyleSheet, type ViewStyle } from 'react-native';
import Animated, { type AnimatedStyle } from 'react-native-reanimated';

import { GlassButton } from '@app/components/glass-button/GlassButton';
import { theme } from '@app/styles/themes';

import type { FullscreenChatMode } from '../types';

interface LandscapeChatControlsProps {
  animatedStyle: AnimatedStyle<ViewStyle>;
  fullscreenChatMode: FullscreenChatMode;
  isChatVisible: boolean;
  onToggleChat: () => void;
  onToggleMode: () => void;
  topOffset: number;
}

export function LandscapeChatControls({
  animatedStyle,
  fullscreenChatMode,
  isChatVisible,
  onToggleChat,
  onToggleMode,
  topOffset,
}: LandscapeChatControlsProps) {
  const isOverlay = fullscreenChatMode === 'overlay';

  return (
    <Animated.View
      pointerEvents='box-none'
      style={[styles.controls, { top: topOffset }, animatedStyle]}
    >
      <GlassButton
        icon={isChatVisible ? 'eye.slash' : 'message'}
        label={isChatVisible ? 'Hide chat' : 'Show chat'}
        onPress={onToggleChat}
      />
      <GlassButton
        icon={isOverlay ? 'sidebar.left' : 'rectangle.split.2x1'}
        label={isOverlay ? 'Use sidebar chat' : 'Use overlay chat'}
        onPress={onToggleMode}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  controls: {
    flexDirection: 'row',
    gap: theme.space12,
    position: 'absolute',
    zIndex: 12,
  },
});
