import { StyleSheet, type ViewStyle } from 'react-native';
import Animated, { type AnimatedStyle } from 'react-native-reanimated';

import { Button } from '@app/components/button/Button';
import { GlassButtonSurface } from '@app/components/glass-button-surface/GlassButtonSurface';
import { SymbolView } from '@app/components/ui/icon/Icon';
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
      <GlassButtonSurface>
        <Button
          label={isChatVisible ? 'Hide chat' : 'Show chat'}
          onPress={onToggleChat}
          style={styles.button}
        >
          <SymbolView
            tintColor={theme.colorWhite}
            name={isChatVisible ? 'eye.slash' : 'message'}
            size={18}
          />
        </Button>
      </GlassButtonSurface>

      <GlassButtonSurface>
        <Button
          label={isOverlay ? 'Use sidebar chat' : 'Use overlay chat'}
          onPress={onToggleMode}
          style={styles.button}
        >
          <SymbolView
            tintColor={theme.colorWhite}
            name={isOverlay ? 'sidebar.left' : 'rectangle.split.2x1'}
            size={18}
          />
        </Button>
      </GlassButtonSurface>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  controls: {
    flexDirection: 'row',
    gap: theme.space8,
    position: 'absolute',
    zIndex: 12,
  },
});
