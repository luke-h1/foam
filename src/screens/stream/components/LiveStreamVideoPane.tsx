import { StyleSheet } from 'react-native';
import type { ViewStyle } from 'react-native';
import { SystemBars } from 'react-native-edge-to-edge';
import Animated, { type AnimatedStyle } from 'react-native-reanimated';

import { Link } from 'expo-router';

import { StreamPlayer } from '@app/components/stream-player/StreamPlayer';
import type { StreamPlayerRef } from '@app/components/stream-player/types';
import { theme } from '@app/styles/themes';

import { PlayerFallbackBackButton } from './PlayerFallbackBackButton';
import { StreamUnavailablePanel } from './StreamUnavailablePanel';

const isAndroid = process.env.EXPO_OS === 'android';

type LiveStreamVideoPaneProps = {
  animatedStyle: AnimatedStyle<ViewStyle>;
  canCreateClip: boolean;
  displayName: string | undefined;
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
  onSharePress: () => void;
  onSleepTimerPress: () => void;
  onVideoAreaPress: () => void;
  playerRef: React.RefObject<StreamPlayerRef | null>;
  posterUrl: string | undefined;
  profileImageUrl: string | undefined;
  resolvedChannelLogin: string;
  shouldRenderStreamPlayer: boolean;
  sleepTimerActive: boolean;
  streamInfo: React.ComponentProps<typeof StreamPlayer>['streamInfo'];
};

const landscapeOnly = (isLandscape: boolean, handler: () => void) =>
  isLandscape ? handler : undefined;

export function LiveStreamVideoPane({
  animatedStyle,
  canCreateClip,
  displayName,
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
  onSharePress,
  onSleepTimerPress,
  onVideoAreaPress,
  playerRef,
  posterUrl,
  profileImageUrl,
  resolvedChannelLogin,
  shouldRenderStreamPlayer,
  sleepTimerActive,
  streamInfo,
}: LiveStreamVideoPaneProps) {
  const showsOwnBackButton = !isAndroid;

  return (
    <Link.AppleZoomTarget>
      <Animated.View
        collapsable={false}
        testID='stream-player-container'
        style={[styles.videoContainer, animatedStyle]}
      >
        {shouldRenderStreamPlayer ? (
          <StreamPlayer
            height='100%'
            width='100%'
            autoplay
            muted={false}
            {...{
              ref: playerRef,
              channel: resolvedChannelLogin,
              isLandscape,
              showOverlayControls: true,
              onBackPress: showsOwnBackButton ? onBackPress : undefined,
              onEnded: onPlaybackEnded,
              onPlay: onPlayerLoaded,
              onPlaybackLatencyChange,
              onReady: onPlayerLoaded,
              onCreateClipPress: canCreateClip ? onCreateClipPress : undefined,
              onSharePress: resolvedChannelLogin ? onSharePress : undefined,
              onSleepTimerPress,
              sleepTimerActive,
              onVideoAreaPress: landscapeOnly(isLandscape, onVideoAreaPress),
              onVideoAreaSwipeDown: landscapeOnly(isLandscape, onExitLandscape),
              onWebViewLoaded: onPlayerLoaded,
              posterUrl,
              streamInfo,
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

        {isLandscape ? (
          <SystemBars hidden={{ navigationBar: true, statusBar: true }} />
        ) : null}

        {showsOwnBackButton ? null : (
          <PlayerFallbackBackButton onPress={onBackPress} />
        )}
      </Animated.View>
    </Link.AppleZoomTarget>
  );
}

const styles = StyleSheet.create({
  videoContainer: {
    alignItems: 'center',
    backgroundColor: theme.color.background,
    justifyContent: 'center',
    position: 'absolute',
    zIndex: 2,
  },
});
