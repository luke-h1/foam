import {
  memo,
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
} from 'react';
import { StyleSheet, View } from 'react-native';

import { useQuery } from '@tanstack/react-query';
import { Stack, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import type { StreamPlayerRef } from '@app/components/stream-player/types';
import { useAuthContext } from '@app/context/AuthContext';
import { useChannelPoll } from '@app/hooks/use-channel-poll';
import { useChannelPrediction } from '@app/hooks/use-channel-prediction';
import { useSyncRef } from '@app/hooks/use-sync-ref';
import {
  streamQueryOptions,
  userQueryOptions,
} from '@app/lib/react-query/queries/twitch';
import { updatePreferences, usePreference } from '@app/store/preference-store';
import { subscribeLiveSync } from '@app/store/stream/live-sync-bus';
import { setMeasuredVideoLatencySeconds } from '@app/store/stream/video-latency';
import { theme } from '@app/styles/themes';
import { normaliseChatUsername } from '@app/utils/chat/chat-usernames/normaliseChatUsername';

import { LandscapeChatControls } from './components/LandscapeChatControls';
import { LiveStreamChatPane } from './components/LiveStreamChatPane';
import { LiveStreamDetails } from './components/LiveStreamDetails';
import { LiveStreamVideoPane } from './components/LiveStreamVideoPane';
import { useChatConnectionReadiness } from './hooks/use-chat-connection-readiness';
import { useLiveStreamActions } from './hooks/use-live-stream-actions';
import { useLiveStreamAnimatedLayout } from './hooks/use-live-stream-animated-layout';
import { useLiveStreamChatControls } from './hooks/use-live-stream-chat-controls';
import { useLiveStreamDimensions } from './hooks/use-live-stream-dimensions';
import { useLiveStreamOrientation } from './hooks/use-live-stream-orientation';
import { useLiveStreamPlayerProps } from './hooks/use-live-stream-player-props';
import { useReleaseAndGoBack } from './hooks/use-release-and-go-back';
import { useSleepTimer } from './hooks/use-sleep-timer';
import { useStreamPlayerScreenLifecycle } from './hooks/use-stream-player-screen-lifecycle';
import { getBackgroundAudioArtworkUrl } from './util/getBackgroundAudioArtworkUrl';
import { getLiveStreamVisibility } from './util/getLiveStreamVisibility';
import {
  initialLiveStreamScreenState,
  liveStreamScreenReducer,
} from './util/liveStreamScreenReducer';
import { resolveChannelIdentity } from './util/resolveChannelIdentity';
import { showSleepTimerMenu } from './util/showSleepTimerMenu';

interface LiveStreamScreenProps {
  id: string;
}

const LANDSCAPE_CHAT_CONTROLS_TOP_OFFSET = 60;

function handlePlaybackLatencyChange(latencySeconds: number) {
  setMeasuredVideoLatencySeconds(latencySeconds);
}

export const LiveStreamScreen = memo(function LiveStreamScreen({
  id,
}: LiveStreamScreenProps) {
  const isFocused = useIsFocused();

  const [screenOrientation, setScreenOrientation] = useState<
    'default' | 'portrait_up'
  >('default');

  const { authState } = useAuthContext();
  const streamPlayerRef = useRef<StreamPlayerRef>(null);

  useEffect(
    () => subscribeLiveSync(() => streamPlayerRef.current?.syncToLive()),
    [],
  );

  const handleBack = useReleaseAndGoBack(streamPlayerRef);

  const sleepTimer = useSleepTimer({ onExpire: handleBack });

  const handleSleepTimerPress = useCallback(() => {
    showSleepTimerMenu(sleepTimer);
  }, [sleepTimer]);

  const normalizedLogin = normaliseChatUsername(id);
  const disableChat = usePreference('disableChat');
  const disableStream = usePreference('disableStream');
  const persistedLandscapeChatWidth = usePreference('landscapeChatWidth');

  const {
    contentWidth,
    insets,
    isLandscape,
    landscapeInsetLeft,
    landscapeInsetRight,
    layoutHeight,
    portraitTopInset,
  } = useLiveStreamOrientation();

  const isChatEnabled = !disableChat;
  const isStreamEnabled = !disableStream;

  const [uiState, dispatchUi] = useReducer(
    liveStreamScreenReducer,
    persistedLandscapeChatWidth,
    seedWidth => ({
      ...initialLiveStreamScreenState,
      landscapeChatWidth: seedWidth,
    }),
  );

  const {
    fullscreenChatMode,
    isChatConnectionReady,
    isChatVisible,
    landscapeChatCycleAction,
    landscapeChatWidth,
  } = uiState;

  const isChatVisibleForLayout = isChatVisible || !isStreamEnabled;

  const shouldRenderChat =
    isChatEnabled && (!isLandscape || isChatVisibleForLayout);

  const previousIsLandscapeRef = useRef(isLandscape);
  const isStreamEnabledRef = useSyncRef(isStreamEnabled);

  const handleChatConnectionLost = useCallback(() => {
    if (isStreamEnabledRef.current) {
      dispatchUi({
        type: 'setChatConnectionReady',
        isChatConnectionReady: false,
      });
    }
  }, [dispatchUi, isStreamEnabledRef]);

  const handlePlayerBlur = useCallback(() => {
    setMeasuredVideoLatencySeconds(null);
    handleChatConnectionLost();
  }, [handleChatConnectionLost]);

  const {
    closeLandscapeChatBySwipe,
    commitLandscapeChatWidth,
    cycleLandscapeChatMode,
    handleExitLandscape,
    landscapeChatContainerStyle,
    toggleChat,
    toggleFullscreenChatMode,
  } = useLiveStreamChatControls({
    contentWidth,
    dispatchUi,
    fullscreenChatMode,
    isChatVisible,
    isLandscape,
    landscapeChatCycleAction,
    updatePreferences,
  });

  const exitLandscape = useCallback(() => {
    setScreenOrientation('portrait_up');
    handleExitLandscape();
  }, [handleExitLandscape]);

  if (screenOrientation === 'portrait_up' && !isLandscape) {
    setScreenOrientation('default');
  }

  const handlePlayerLoaded = useChatConnectionReadiness({
    dispatchUi,
    isStreamEnabled,
    normalizedLogin,
  });

  const shouldResolveChannelIdentity = isChatEnabled || isStreamEnabled;
  const shouldFetchChannelMetadata = isFocused && normalizedLogin.length > 0;

  const {
    data: streamData,
    isError: isStreamRequestError,
    isSuccess: isStreamRequestSuccess,
    refetch: refetchStream,
  } = useQuery({
    ...streamQueryOptions(normalizedLogin),
    enabled: isStreamEnabled && shouldFetchChannelMetadata,
  });

  const stream = streamData ?? undefined;

  const { data: user } = useQuery({
    ...userQueryOptions(normalizedLogin),
    enabled: shouldResolveChannelIdentity && shouldFetchChannelMetadata,
  });

  const {
    chatDimensions,
    effectiveChatHeight,
    effectiveChatWidth,
    isLandscapeChatHidden,
    videoDimensions,
  } = useLiveStreamDimensions({
    contentWidth,
    fullscreenChatMode,
    isChatEnabled,
    isChatVisible,
    isChatVisibleForLayout,
    isLandscape,
    isStreamEnabled,
    landscapeChatWidth,
    layoutHeight,
  });

  const {
    animatedChatStyle,
    animatedFullscreenControlsStyle,
    animatedResizeHandleStyle,
    animatedVideoStyle,
    resizeChatGesture,
  } = useLiveStreamAnimatedLayout({
    chatDimensions,
    closeLandscapeChatBySwipe,
    commitLandscapeChatWidth,
    contentWidth,
    effectiveChatHeight,
    effectiveChatWidth,
    fullscreenChatMode,
    isChatVisibleForLayout,
    isLandscape,
    isLandscapeChatHidden,
    landscapeInsetLeft,
    landscapeInsetRight,
    portraitTopInset,
    previousIsLandscapeRef,
    videoDimensions,
  });

  const {
    broadcasterName,
    displayName,
    profileImageUrl,
    resolvedChannelId,
    resolvedChannelLogin,
  } = resolveChannelIdentity({ normalizedLogin, stream, user });

  const { onPlaybackEnded } = useStreamPlayerScreenLifecycle({
    backgroundAudioOptions: {
      artworkUrl:
        getBackgroundAudioArtworkUrl(stream?.thumbnail_url) ?? profileImageUrl,
      isLive: true,
      subtitle: stream?.title,
      title: broadcasterName || 'Foam',
    },
    keepAwakeTag: 'live-stream',
    onBlur: handlePlayerBlur,
    streamPlayerRef,
  });

  const {
    isChannelOffline,
    isStreamUnavailable,
    predictionChannelId,
    shouldMountChat,
    shouldRenderChatPanel,
    shouldRenderStreamPlayer,
    shouldShowChatConnectionNotice,
  } = getLiveStreamVisibility({
    isChatConnectionReady,
    isChatEnabled,
    isFocused,
    isStreamEnabled,
    isStreamRequestError,
    isStreamRequestSuccess,
    resolvedChannelId,
    resolvedChannelLogin,
    shouldRenderChat,
    stream,
  });

  const shouldRenderLandscapeChatControls =
    isStreamEnabled && isChatEnabled && isLandscape;

  const { prediction } = useChannelPrediction(predictionChannelId);
  const { poll } = useChannelPoll(predictionChannelId);

  const { posterUrl, streamInfo } = useLiveStreamPlayerProps({
    isStreamEnabled,
    resolvedChannelLogin,
    stream,
    user,
  });

  const { canCreateClip, handleCreateClipPress, handleSharePress } =
    useLiveStreamActions({
      authState,
      broadcasterName,
      resolvedChannelId,
      resolvedChannelLogin,
    });

  const details =
    stream && isStreamEnabled && !isLandscape ? (
      <LiveStreamDetails
        category={stream.game_name}
        login={resolvedChannelLogin}
        name={stream.user_name}
        profileImageUrl={profileImageUrl ?? stream.profilePicture}
        title={stream.title}
      />
    ) : null;

  return (
    <View style={styles.contentContainer}>
      <StatusBar verticalBarBehaviorIOS='disabled' />
      <Stack.Screen
        options={{
          autoHideHomeIndicator: isLandscape,
          orientation: screenOrientation,
        }}
      />
      <LiveStreamVideoPane
        onRetry={() => void refetchStream()}
        {...{
          animatedStyle: animatedVideoStyle,
          canCreateClip,
          displayName,
          isChannelOffline,
          isLandscape,
          isStreamUnavailable,
          onBackPress: handleBack,
          onCreateClipPress: handleCreateClipPress,
          onExitLandscape: exitLandscape,
          onPlaybackEnded,
          onPlaybackLatencyChange: handlePlaybackLatencyChange,
          onPlayerLoaded: handlePlayerLoaded,
          onSharePress: handleSharePress,
          onSleepTimerPress: handleSleepTimerPress,
          onVideoAreaPress: cycleLandscapeChatMode,
          playerRef: streamPlayerRef,
          posterUrl,
          profileImageUrl,
          resolvedChannelLogin,
          shouldRenderStreamPlayer,
          sleepTimerActive: sleepTimer.isActive,
          streamInfo,
        }}
      />

      {shouldRenderChatPanel ? (
        <LiveStreamChatPane
          animatedResizeHandleStyle={animatedResizeHandleStyle}
          poll={poll}
          prediction={prediction}
          animatedStyle={animatedChatStyle}
          containerStyle={landscapeChatContainerStyle}
          details={details}
          fullscreenChatMode={fullscreenChatMode}
          isLandscape={isLandscape}
          isStreamEnabled={isStreamEnabled}
          resizeChatGesture={resizeChatGesture}
          resolvedChannelId={resolvedChannelId}
          resolvedChannelLogin={resolvedChannelLogin}
          shouldMountChat={shouldMountChat}
          shouldShowChatConnectionNotice={shouldShowChatConnectionNotice}
        />
      ) : (
        <View
          style={[
            styles.detailsWithoutChat,
            { top: portraitTopInset + videoDimensions.height },
          ]}
        >
          {details}
        </View>
      )}

      {shouldRenderLandscapeChatControls ? (
        <LandscapeChatControls
          animatedStyle={animatedFullscreenControlsStyle}
          fullscreenChatMode={fullscreenChatMode}
          isChatVisible={isChatVisible}
          onToggleChat={toggleChat}
          onToggleMode={toggleFullscreenChatMode}
          topOffset={insets.top + LANDSCAPE_CHAT_CONTROLS_TOP_OFFSET}
        />
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  contentContainer: {
    backgroundColor: theme.color.background,
    flex: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  detailsWithoutChat: {
    left: 0,
    position: 'absolute',
    right: 0,
  },
});
