import { StyleSheet, View, type ViewStyle } from 'react-native';
import type { RefObject } from 'react';
import type { StyleProp } from 'react-native';
import {
  GestureDetector,
  type GestureType,
} from 'react-native-gesture-handler';
import Animated, { type AnimatedStyle } from 'react-native-reanimated';

import { ChannelPollCard } from '@app/components/channel-activity-card/ChannelPollCard';
import { ChannelPredictionCard } from '@app/components/channel-activity-card/ChannelPredictionCard';
import { Chat, type ChatHandle } from '@app/components/chat/Chat';
import { Text } from '@app/components/ui/text/Text';
import { theme } from '@app/styles/themes';

import type { FullscreenChatMode } from '../types';

interface ChatPaneContentProps {
  chatRef: RefObject<ChatHandle | null>;
  idleComposerHeight: number;
  isLandscape: boolean;
  isOverlayChat: boolean;
  isStreamEnabled: boolean;
  onWritingChange: (isWriting: boolean) => void;
  poll: React.ComponentProps<typeof ChannelPollCard>['poll'] | null;
  prediction:
    | React.ComponentProps<typeof ChannelPredictionCard>['prediction']
    | null;
  resolvedChannelId: string | undefined;
  resolvedChannelLogin: string;
  shouldMountChat: boolean;
}

function ChatPaneContent({
  chatRef,
  idleComposerHeight,
  isLandscape,
  isOverlayChat,
  isStreamEnabled,
  onWritingChange,
  poll,
  prediction,
  resolvedChannelId,
  resolvedChannelLogin,
  shouldMountChat,
}: ChatPaneContentProps) {
  return (
    <View
      style={[
        styles.chatContent,
        isOverlayChat ? styles.overlayChatContent : null,
      ]}
    >
      {isStreamEnabled && prediction ? (
        <ChannelPredictionCard
          channelLogin={resolvedChannelLogin}
          prediction={prediction}
        />
      ) : null}
      {isStreamEnabled && poll ? (
        <ChannelPollCard channelLogin={resolvedChannelLogin} poll={poll} />
      ) : null}
      {shouldMountChat ? (
        <Chat
          key={resolvedChannelId}
          ref={chatRef}
          applyTopInset={isLandscape && isStreamEnabled}
          channelId={resolvedChannelId ?? ''}
          channelName={resolvedChannelLogin}
          idleComposerHeight={idleComposerHeight}
          onWritingChange={onWritingChange}
          transparent={isOverlayChat}
          includeHorizontalSafeArea={!isLandscape}
        />
      ) : (
        <View style={styles.chatConnectionNotice}>
          <Text type='subhead' color='textSecondary'>
            Connecting to chat…
          </Text>
        </View>
      )}
    </View>
  );
}

interface LiveStreamChatPaneProps extends Omit<
  ChatPaneContentProps,
  'isOverlayChat'
> {
  animatedResizeHandleStyle: AnimatedStyle<ViewStyle>;
  animatedStyle: AnimatedStyle<ViewStyle>;
  containerStyle: StyleProp<ViewStyle>;
  fullscreenChatMode: FullscreenChatMode;
  resizeChatGesture: GestureType;
  shouldShowChatConnectionNotice: boolean;
}

export function LiveStreamChatPane({
  animatedResizeHandleStyle,
  animatedStyle,
  chatRef,
  containerStyle,
  fullscreenChatMode,
  idleComposerHeight,
  isLandscape,
  isStreamEnabled,
  onWritingChange,
  poll,
  prediction,
  resizeChatGesture,
  resolvedChannelId,
  resolvedChannelLogin,
  shouldMountChat,
  shouldShowChatConnectionNotice,
}: LiveStreamChatPaneProps) {
  const isOverlayChat =
    isStreamEnabled && isLandscape && fullscreenChatMode === 'overlay';

  const hasChatContent = shouldMountChat || shouldShowChatConnectionNotice;

  return (
    <Animated.View
      style={[styles.chatContainer, animatedStyle, containerStyle]}
    >
      {hasChatContent ? (
        <ChatPaneContent
          chatRef={chatRef}
          idleComposerHeight={idleComposerHeight}
          isLandscape={isLandscape}
          isOverlayChat={isOverlayChat}
          isStreamEnabled={isStreamEnabled}
          onWritingChange={onWritingChange}
          poll={poll}
          prediction={prediction}
          resolvedChannelId={resolvedChannelId}
          resolvedChannelLogin={resolvedChannelLogin}
          shouldMountChat={shouldMountChat}
        />
      ) : null}
      {isStreamEnabled && isLandscape && hasChatContent ? (
        <GestureDetector gesture={resizeChatGesture}>
          <Animated.View
            accessibilityLabel='Resize chat'
            accessibilityRole='adjustable'
            style={[styles.chatResizeHandle, animatedResizeHandleStyle]}
          >
            <View style={styles.chatResizeIndicator} />
          </Animated.View>
        </GestureDetector>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  chatConnectionNotice: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  chatContainer: {
    backgroundColor: theme.color.background,
    overflow: 'hidden',
    position: 'absolute',
    zIndex: 1,
  },
  chatContent: {
    flex: 1,
    overflow: 'hidden',
    width: '100%',
  },
  chatResizeHandle: {
    alignItems: 'center',
    bottom: 0,
    justifyContent: 'center',
    left: 0,
    position: 'absolute',
    top: 0,
    width: theme.touchTarget,
    zIndex: 8,
  },
  chatResizeIndicator: {
    backgroundColor: theme.color.textSecondary,
    borderRadius: theme.radius.full,
    height: 36,
    width: 4,
  },
  overlayChatContent: {
    backgroundColor: theme.color.scrim,
  },
});
