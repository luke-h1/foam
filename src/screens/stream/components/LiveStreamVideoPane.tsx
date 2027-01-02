import { type ReactNode, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { ViewStyle } from 'react-native';
import { SystemBars } from 'react-native-edge-to-edge';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { type AnimatedStyle } from 'react-native-reanimated';

import { Link } from 'expo-router';

import { StreamPlayer } from '@app/components/stream-player/StreamPlayer';
import type { StreamPlayerRef } from '@app/components/stream-player/types';
import { theme } from '@app/styles/themes';

import { useChannelSwipe } from '../hooks/use-channel-swipe';
import type { LiveChannel } from '../types';
import { ChannelSlide } from './ChannelSlide';
import { PlayerFallbackBackButton } from './PlayerFallbackBackButton';
import { StreamUnavailablePanel } from './StreamUnavailablePanel';

const isAndroid = process.env.EXPO_OS === 'android';

interface LiveStreamVideoPaneProps {
  animatedStyle: AnimatedStyle<ViewStyle>;
  canCreateClip: boolean;
  channelIndex: number;
  channels: LiveChannel[];
  coveredRight: number;
  displayName: string | undefined;
  footer: ReactNode;
  isChannelOffline: boolean;
  isLandscape: boolean;
  isStreamUnavailable: boolean;
  onBackPress: () => void;
  onCreateClipPress: () => void;
  onExitLandscape: () => void;
  onPlaybackEnded: () => void;
  onPlaybackLatencyChange: (latencySeconds: number) => void;
  onPlayerLoaded: () => void;
  onRetry: () => void;
  onSettleSwipe: (from: string, to: string) => void;
  onSharePress: () => void;
  onSleepTimerPress: () => void;
  onVideoAreaPress: () => void;
  playerRef: React.RefObject<StreamPlayerRef | null>;
  posterUrl: string | undefined;
  profileImageUrl: string | undefined;
  resolvedChannelLogin: string;
  shouldRenderStreamPlayer: boolean;
  sleepTimerActive: boolean;
  swipeExclusion: number;
  videoWidth: number;
}

const landscapeOnly = (isLandscape: boolean, handler: () => void) =>
  isLandscape ? handler : undefined;

export function LiveStreamVideoPane({
  animatedStyle,
  canCreateClip,
  channelIndex,
  channels,
  coveredRight,
  displayName,
  footer,
  isChannelOffline,
  isLandscape,
  isStreamUnavailable,
  onBackPress,
  onCreateClipPress,
  onExitLandscape,
  onPlaybackEnded,
  onPlaybackLatencyChange,
  onPlayerLoaded,
  onRetry,
  onSettleSwipe,
  onSharePress,
  onSleepTimerPress,
  onVideoAreaPress,
  playerRef,
  posterUrl,
  profileImageUrl,
  resolvedChannelLogin,
  shouldRenderStreamPlayer,
  sleepTimerActive,
  swipeExclusion,
  videoWidth,
}: LiveStreamVideoPaneProps) {
  const [isMuted, setIsMuted] = useState(false);

  const { playerStyle, position, swipeGesture } = useChannelSwipe({
    bottomExclusion: swipeExclusion,
    channelCount: channels.length,
    index: channelIndex,
    onSettle: index => {
      const from = channels[channelIndex];
      const to = channels[index];

      if (from && to) {
        onSettleSwipe(from.login, to.login);
      }
    },
    width: videoWidth,
  });

  return (
    <Link.AppleZoomTarget>
      <Animated.View
        collapsable={false}
        testID='stream-player-container'
        style={[styles.videoContainer, animatedStyle]}
      >
        <GestureDetector gesture={swipeGesture}>
          <View style={styles.pages}>
            {channels.map((channel, index) =>
              Math.abs(index - channelIndex) <= 1 ? (
                <ChannelSlide
                  key={channel.login}
                  channel={channel}
                  index={index}
                  position={position}
                  width={videoWidth}
                />
              ) : null,
            )}

            <Animated.View style={[styles.player, playerStyle]}>
              {shouldRenderStreamPlayer ? (
                <StreamPlayer
                  muted={isMuted}
                  onMutedChange={setIsMuted}
                  {...{
                    ref: playerRef,
                    channel: resolvedChannelLogin,
                    coveredRight,
                    isLandscape,
                    showOverlayControls: true,
                    onBackPress: isAndroid ? undefined : onBackPress,
                    onEnded: onPlaybackEnded,
                    onPlay: onPlayerLoaded,
                    onPlaybackLatencyChange,
                    onReady: onPlayerLoaded,
                    onCreateClipPress: canCreateClip
                      ? onCreateClipPress
                      : undefined,
                    onSharePress: resolvedChannelLogin
                      ? onSharePress
                      : undefined,
                    onSleepTimerPress,
                    sleepTimerActive,
                    onVideoAreaPress: landscapeOnly(
                      isLandscape,
                      onVideoAreaPress,
                    ),
                    onVideoAreaSwipeDown: landscapeOnly(
                      isLandscape,
                      onExitLandscape,
                    ),
                    onWebViewLoaded: onPlayerLoaded,
                    posterUrl,
                    footer,
                  }}
                />
              ) : null}

              {isStreamUnavailable ? (
                <StreamUnavailablePanel
                  {...{
                    channelLogin: resolvedChannelLogin,
                    displayName,
                    onRetry,
                    profileImageUrl,
                    reason: isChannelOffline ? 'offline' : 'error',
                  }}
                />
              ) : null}

              {isLandscape && !shouldRenderStreamPlayer ? (
                <View style={[styles.footer, { right: coveredRight }]}>
                  {footer}
                </View>
              ) : null}
            </Animated.View>
          </View>
        </GestureDetector>

        {isLandscape ? (
          <SystemBars hidden={{ navigationBar: true, statusBar: true }} />
        ) : null}

        {isAndroid || isStreamUnavailable ? (
          <PlayerFallbackBackButton onPress={onBackPress} />
        ) : null}
      </Animated.View>
    </Link.AppleZoomTarget>
  );
}

const styles = StyleSheet.create({
  footer: {
    bottom: 0,
    left: 0,
    position: 'absolute',
  },
  pages: {
    height: '100%',
    overflow: 'hidden',
    width: '100%',
  },
  player: {
    ...StyleSheet.absoluteFill,
    backgroundColor: theme.color.background,
  },
  videoContainer: {
    alignItems: 'center',
    backgroundColor: theme.color.background,
    justifyContent: 'center',
    position: 'absolute',
    zIndex: 2,
  },
});
