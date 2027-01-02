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
import {
  router,
  Stack,
  useIsFocused,
  usePreventZoomTransitionDismissal,
} from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import type { ChatHandle } from '@app/components/chat/Chat';
import { MEDIA_THUMBNAIL_SIZE } from '@app/components/live-stream-card/util/thumbnailSizes';
import type { StreamPlayerRef } from '@app/components/stream-player/types';
import { useAuthContext } from '@app/context/AuthContext';
import { useChannelPoll } from '@app/hooks/use-channel-poll';
import { useChannelPrediction } from '@app/hooks/use-channel-prediction';
import { useSyncRef } from '@app/hooks/use-sync-ref';
import {
  streamQueryOptions,
  userQueryOptions,
} from '@app/lib/react-query/queries/twitch';
import { openChatSettingsSheet } from '@app/store/chat/actions/chat-overlays';
import { updatePreferences, usePreference } from '@app/store/preference-store';
import { subscribeLiveSync } from '@app/store/stream/live-sync-bus';
import { setMeasuredVideoLatencySeconds } from '@app/store/stream/video-latency';
import { theme } from '@app/styles/themes';
import { normaliseChatUsername } from '@app/utils/chat/chat-usernames/normaliseChatUsername';
import { getTwitchThumbnailUrl } from '@app/utils/twitch/getTwitchThumbnailUrl';

import { ChannelLabel } from './components/ChannelLabel';
import { ChannelSheet } from './components/ChannelSheet';
import { LandscapeChatControls } from './components/LandscapeChatControls';
import { LiveStreamChatPane } from './components/LiveStreamChatPane';
import { LiveStreamVideoPane } from './components/LiveStreamVideoPane';
import { StreamBar } from './components/StreamBar';
import { STREAM_BAR_HEIGHT } from './constants';
import { useChannelSelection } from './hooks/use-channel-selection';
import { useChatConnectionReadiness } from './hooks/use-chat-connection-readiness';
import { useLiveChannelStreams } from './hooks/use-live-channel-streams';
import { useLiveChannels } from './hooks/use-live-channels';
import { useLiveStreamActions } from './hooks/use-live-stream-actions';
import { useLiveStreamAnimatedLayout } from './hooks/use-live-stream-animated-layout';
import { useLiveStreamChatControls } from './hooks/use-live-stream-chat-controls';
import { useLiveStreamDimensions } from './hooks/use-live-stream-dimensions';
import { useLiveStreamOrientation } from './hooks/use-live-stream-orientation';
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
  /**
   * See `useLiveChannelStreams`.
   */
  from?: string;
  id: string;
}

const LANDSCAPE_CHAT_CONTROLS_TOP_OFFSET = 60;

function handlePlaybackLatencyChange(latencySeconds: number) {
  setMeasuredVideoLatencySeconds(latencySeconds);
}

export const LiveStreamScreen = memo(function LiveStreamScreen({
  from,
  id,
}: LiveStreamScreenProps) {
  const isFocused = useIsFocused();

  const [screenOrientation, setScreenOrientation] = useState<
    'default' | 'portrait_up'
  >('default');

  const { authState } = useAuthContext();
  const streamPlayerRef = useRef<StreamPlayerRef>(null);
  const chatRef = useRef<ChatHandle>(null);
  const [isWriting, setIsWriting] = useState(false);
  const [isChannelSheetOpen, setIsChannelSheetOpen] = useState(false);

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

  const channelStreams = useLiveChannelStreams(from, normalizedLogin);
  const { selectChannel, settleSwipe } = useChannelSelection(normalizedLogin);

  const {
    data: streamData,
    isError: isStreamRequestError,
    isSuccess: isStreamRequestSuccess,
    refetch: refetchStream,
  } = useQuery({
    ...streamQueryOptions(normalizedLogin),
    enabled: isStreamEnabled && shouldFetchChannelMetadata,
    placeholderData: channelStreams.find(
      channel => channel.user_login === normalizedLogin,
    ),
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

  const currentChannel = {
    avatarUrl: profileImageUrl ?? stream?.profilePicture,
    login: normalizedLogin,
    name: broadcasterName ?? normalizedLogin,
    stream,
  };

  const channels = useLiveChannels(channelStreams, currentChannel);

  /**
   * A swipe on the video changes the channel, so the back gesture starts on
   * chat, or at the left edge in landscape.
   */
  const videoOwnsSwipe = channels.length > 1;

  const backGestureTop =
    videoOwnsSwipe && !isLandscape
      ? portraitTopInset + videoDimensions.height
      : undefined;

  const backGestureEnd =
    videoOwnsSwipe && isLandscape ? theme.space16 : undefined;

  usePreventZoomTransitionDismissal({
    unstable_dismissalBoundsRect: {
      maxX: backGestureEnd,
      minY: backGestureTop,
    },
  });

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

  const posterUrl = stream?.thumbnail_url
    ? getTwitchThumbnailUrl(stream.thumbnail_url, MEDIA_THUMBNAIL_SIZE)
    : undefined;

  const { canCreateClip, handleCreateClipPress, handleSharePress } =
    useLiveStreamActions({
      authState,
      broadcasterName,
      resolvedChannelId,
      resolvedChannelLogin,
    });

  const isBarOnVideo = isLandscape && isStreamEnabled;
  const barPaddingBottom = Math.max(insets.bottom, theme.space8);

  const barAreaHeight = STREAM_BAR_HEIGHT + theme.space8 + barPaddingBottom;

  const isSignedIn = Boolean(authState?.isLoggedIn);

  const bar = (
    <StreamBar
      canWrite={!isSignedIn || shouldMountChat}
      channels={channels}
      currentLogin={normalizedLogin}
      isSignedIn={isSignedIn}
      onOpenDetails={() => setIsChannelSheetOpen(true)}
      onSelect={selectChannel}
      onWrite={() => {
        if (isSignedIn) {
          chatRef.current?.startWriting();
          return;
        }

        router.push('/auth-sheet');
      }}
      showWriteButton={shouldRenderChat}
    />
  );

  return (
    <View style={styles.contentContainer}>
      <StatusBar verticalBarBehaviorIOS='disabled' />
      <Stack.Screen
        options={{
          autoHideHomeIndicator: isLandscape,
          gestureResponseDistance: {
            end: backGestureEnd,
            top: backGestureTop,
          },
          orientation: screenOrientation,
        }}
      />
      <LiveStreamVideoPane
        onRetry={() => void refetchStream()}
        {...{
          animatedStyle: animatedVideoStyle,
          canCreateClip,
          channelIndex: channels.findIndex(
            channel => channel.login === normalizedLogin,
          ),
          channels,
          coveredRight:
            isLandscape && fullscreenChatMode === 'overlay'
              ? effectiveChatWidth
              : 0,
          displayName,
          footer: (
            <>
              <ChannelLabel channel={currentChannel} />
              {isBarOnVideo ? (
                <View
                  style={[
                    styles.barOnVideo,
                    { paddingBottom: barPaddingBottom },
                  ]}
                >
                  {bar}
                </View>
              ) : null}
            </>
          ),
          isChannelOffline,
          isLandscape,
          isStreamUnavailable,
          onBackPress: handleBack,
          onCreateClipPress: handleCreateClipPress,
          onExitLandscape: exitLandscape,
          onPlaybackEnded,
          onPlaybackLatencyChange: handlePlaybackLatencyChange,
          onPlayerLoaded: handlePlayerLoaded,
          onSettleSwipe: settleSwipe,
          onSharePress: handleSharePress,
          onSleepTimerPress: handleSleepTimerPress,
          onVideoAreaPress: cycleLandscapeChatMode,
          playerRef: streamPlayerRef,
          posterUrl,
          profileImageUrl,
          resolvedChannelLogin,
          shouldRenderStreamPlayer,
          sleepTimerActive: sleepTimer.isActive,
          swipeExclusion: isBarOnVideo ? barAreaHeight : 0,
          videoWidth: videoDimensions.width,
        }}
      />

      {shouldRenderChatPanel ? (
        <LiveStreamChatPane
          animatedResizeHandleStyle={animatedResizeHandleStyle}
          poll={poll}
          prediction={prediction}
          animatedStyle={animatedChatStyle}
          chatRef={chatRef}
          containerStyle={landscapeChatContainerStyle}
          fullscreenChatMode={fullscreenChatMode}
          idleComposerHeight={
            isBarOnVideo ? insets.bottom + theme.space8 : barAreaHeight
          }
          isLandscape={isLandscape}
          isStreamEnabled={isStreamEnabled}
          onWritingChange={setIsWriting}
          resizeChatGesture={resizeChatGesture}
          resolvedChannelId={resolvedChannelId}
          resolvedChannelLogin={resolvedChannelLogin}
          shouldMountChat={shouldMountChat}
          shouldShowChatConnectionNotice={shouldShowChatConnectionNotice}
        />
      ) : null}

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

      {isBarOnVideo ? null : (
        <View
          accessibilityElementsHidden={isWriting}
          importantForAccessibility={isWriting ? 'no-hide-descendants' : 'auto'}
          pointerEvents={isWriting ? 'none' : 'auto'}
          style={[
            styles.bar,
            {
              opacity: isWriting ? 0 : 1,
              paddingBottom: barPaddingBottom,
              paddingLeft: insets.left + theme.space12,
              paddingRight: insets.right + theme.space12,
            },
          ]}
        >
          {bar}
        </View>
      )}

      {isChannelSheetOpen ? (
        <ChannelSheet
          channels={channels}
          current={currentChannel}
          height={
            isLandscape
              ? layoutHeight * 0.9
              : layoutHeight - portraitTopInset - videoDimensions.height
          }
          onDismiss={() => setIsChannelSheetOpen(false)}
          onOpenChatSettings={
            shouldMountChat && resolvedChannelId
              ? () => openChatSettingsSheet(resolvedChannelId)
              : undefined
          }
          onOpenProfile={() =>
            router.push(`/streams/streamer-profile/${normalizedLogin}`)
          }
          onSelect={selectChannel}
        />
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  bar: {
    backgroundColor: theme.color.background,
    bottom: 0,
    left: 0,
    paddingTop: theme.space8,
    position: 'absolute',
    right: 0,
    zIndex: 2,
  },
  barOnVideo: {
    backgroundColor: theme.color.scrim,
    paddingHorizontal: theme.space16,
  },
  contentContainer: {
    backgroundColor: theme.color.background,
    flex: 1,
    overflow: 'hidden',
    position: 'relative',
  },
});
