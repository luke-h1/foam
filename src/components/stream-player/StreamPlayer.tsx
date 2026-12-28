import {
  memo,
  use,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import {
  AppState,
  findNodeHandle,
  StyleSheet,
  View,
  type ViewInstance,
} from 'react-native';
import { WebView } from 'react-native-webview';

import { NavigationContext } from 'expo-router/react-navigation';

import { useWatchTimeTracking } from '@app/hooks/use-watch-time-tracking';
import { usePreference } from '@app/store/preference-store';
import { theme } from '@app/styles/themes';
import { runWhenIdle } from '@app/utils/runWhenIdle';
import BackgroundAudio from '@modules/background-audio/src/BackgroundAudioModule';

import { Image } from '../image/Image';
import type { VodPlaybackRate, VodSkipDirection } from './constants';
import type { VodControls } from './ControlsOverlay';
import { usePlayerBridge } from './hooks/use-player-bridge';
import {
  useStreamPlayerControls,
  type VideoTapSide,
} from './hooks/use-stream-player-controls';
import { useStreamPlayerLifecycle } from './hooks/use-stream-player-lifecycle';
import { useStreamPlayerSource } from './hooks/use-stream-player-source';
import { PlayerFooter } from './PlayerFooter';
import { StreamPlayerOverlayStack } from './StreamPlayerOverlayStack';
import { StreamPlayerPoster } from './StreamPlayerPoster';
import { StreamPlayerWebView } from './StreamPlayerWebView';
import type { PlayerHttpError, StreamPlayerProps } from './types';
import { buildStreamSourceKey } from './util/buildStreamSourceKey';
import { getStreamPlayerVisibility } from './util/getStreamPlayerVisibility';

export type { StreamInfo, StreamPlayerProps, StreamPlayerRef } from './types';

const WEBVIEW_MOUNT_SETTLE_MS = 500;
const WEBVIEW_MOUNT_END_WATCHDOG_MS = 800;

export const StreamPlayer = memo(function StreamPlayer({
  autoplay = true,
  channel,
  clip,
  coveredRight = 0,
  deferOverlayUntilUserUnmute = false,
  isLandscape = false,
  footer,
  muted = false,
  onBackPress,
  onCreateClipPress,
  onEnded,
  onPlaybackLatencyChange,
  onPlay,
  onReady,
  onSharePress,
  onSleepTimerPress,
  onVideoAreaPress,
  onVideoAreaSwipeDown,
  onWebViewLoaded,
  posterUrl,
  showOverlayControls = false,
  sleepTimerActive,
  streamInfo,
  video,
  ref,
}: StreamPlayerProps) {
  // Twitch always accepts its own domain as embed `parent`; a blank or invalid
  // value renders "this embed is misconfigured" and breaks every stream.
  const embedParent = 'www.twitch.tv';

  const [userMuted, setUserMuted] = useState(muted);
  const [session, setSession] = useState({ channel, initialMuted: muted });

  if (session.channel !== channel) {
    setSession({ channel, initialMuted: userMuted });
  }

  const { initialMuted } = session;

  const webViewRef = useRef<WebView>(null);
  const webViewContainerRef = useRef<ViewInstance>(null);

  const [lastHttpError, setLastHttpError] = useState<PlayerHttpError | null>(
    null,
  );

  /**
   * Mount after the JS thread is idle and the native screen transition has
   * finished. A mid-transition WKWebView start can leave the AVPlayer layer
   * detached (audio advances, picture black). `runWhenIdle` alone is not
   * enough: it does not wait for the navigator transition.
   */
  const navigation = use(NavigationContext);
  const [canMountWebView, setCanMountWebView] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let idleReady = false;
    let transitionReady = navigation == null;
    let sawTransitionStart = false;
    const pendingTimers = new Set<ReturnType<typeof setTimeout>>();

    const tryMount = () => {
      if (!cancelled && idleReady && transitionReady) {
        setCanMountWebView(true);
      }
    };

    const markTransitionReady = () => {
      transitionReady = true;
      tryMount();
    };

    const scheduleTimer = (callback: () => void, delayMs: number) => {
      const timer = setTimeout(() => {
        pendingTimers.delete(timer);

        if (cancelled) {
          return;
        }

        callback();
      }, delayMs);

      pendingTimers.add(timer);
    };

    const clearPendingTimers = () => {
      for (const timer of pendingTimers) {
        clearTimeout(timer);
      }

      pendingTimers.clear();
    };

    const idleTask = runWhenIdle(() => {
      idleReady = true;
      tryMount();
    });

    if (navigation == null) {
      return () => {
        cancelled = true;
        idleTask.cancel();
        clearPendingTimers();
      };
    }

    // SAFETY: native-stack/stack emit transitionStart/End; the base EventMap does not list them.
    const stackNavigation = navigation as typeof navigation & {
      addListener(event: 'transitionStart', callback: () => void): () => void;
      addListener(
        event: 'transitionEnd',
        callback: (event: { data?: { closing?: boolean } }) => void,
      ): () => void;
    };

    scheduleTimer(() => {
      if (sawTransitionStart) {
        return;
      }

      markTransitionReady();
    }, WEBVIEW_MOUNT_SETTLE_MS);

    const unsubscribeStart = stackNavigation.addListener(
      'transitionStart',
      () => {
        sawTransitionStart = true;
        clearPendingTimers();

        scheduleTimer(() => {
          markTransitionReady();
        }, WEBVIEW_MOUNT_END_WATCHDOG_MS);
      },
    );

    const unsubscribeEnd = stackNavigation.addListener(
      'transitionEnd',
      event => {
        if (event.data?.closing) {
          return;
        }

        clearPendingTimers();
        markTransitionReady();
      },
    );

    return () => {
      cancelled = true;
      idleTask.cancel();
      clearPendingTimers();
      unsubscribeStart();
      unsubscribeEnd();
    };
  }, [navigation]);

  const sourceKey = buildStreamSourceKey({
    autoplay,
    channel,
    clip,
    deferOverlayUntilUserUnmute,
    embedParent,
    initialMuted,
    video,
  });

  const {
    handleBridgePlaying,
    handlePlayerLayout,
    isPlayerLoading,
    layoutNudge,
    remountEmbedWebView,
    resumeTimeRef,
    scheduleAuthCompletionReload,
    webViewKey,
  } = useStreamPlayerLifecycle({ channel, sourceKey });

  const {
    contentKind,
    injectedJavaScript,
    injectedJavaScriptBeforeContentLoaded,
    webViewSource,
  } = useStreamPlayerSource({
    autoplay,
    channel,
    clip,
    embedParent,
    initialMuted,
    resumeTimeRef,
    showOverlayControls,
    video,
    webViewKey,
  });

  useWatchTimeTracking();

  const getContainerTag = useCallback(
    () => findNodeHandle(webViewContainerRef.current) ?? undefined,
    [],
  );

  const runJavaScript = (script: string) => {
    const isInBackground =
      BackgroundAudio.hasMediaSession && AppState.currentState !== 'active';

    const containerTag = isInBackground ? getContainerTag() : undefined;

    if (containerTag === undefined) {
      webViewRef.current?.injectJavaScript(script);
      return;
    }

    void BackgroundAudio.evaluateJavascript(containerTag, script).then(
      didRun => {
        if (!didRun) {
          webViewRef.current?.injectJavaScript(script);
        }
      },
    );
  };

  const enhancedVideoStability = usePreference('enhancedVideoStability');

  const {
    handleMessage,
    hasContentGate,
    noteWebViewLoadFailed,
    noteWebViewPlaybackStarted,
    overlayUnlocked,
    pause,
    pipActive,
    play,
    playbackRate,
    playerState,
    playerStatus,
    seekTo,
    setMuted,
    setPlaybackRate,
    setVodControlsVisible,
    skip,
    togglePictureInPicture,
    vodPlayback,
  } = usePlayerBridge({
    autoplay,
    channel,
    clip,
    contentKind,
    deferOverlayUntilUserUnmute,
    enhancedStabilityEnabled: enhancedVideoStability,
    forceRefresh: remountEmbedWebView,
    getContainerTag,
    initialMuted,
    onEnded,
    onPlaybackLatencyChange,
    onPlay: () => {
      handleBridgePlaying();
      onPlay?.();
    },
    onReady,
    ref,
    resumeTimeRef,
    runJavaScript,
    scheduleAuthCompletionReload,
    sourceKey,
    video,
    webViewKey,
  });

  const handleWebViewHttpError = useCallback((error: PlayerHttpError) => {
    setLastHttpError(error);
  }, []);

  const handleVideoAreaDoubleTap = useCallback(
    (side: VideoTapSide) => {
      skip(side === 'left' ? 'back' : 'forward');
    },
    [skip],
  );

  const {
    controlsOpacity,
    controlsVisible,
    handlePlayPause,
    handleVideoAreaLayout,
    holdControls,
    revealControls,
    videoTapGesture,
  } = useStreamPlayerControls({
    onVideoAreaDoubleTap: vodPlayback ? handleVideoAreaDoubleTap : undefined,
    onVideoAreaPress,
    onVideoAreaSwipeDown,
    pause,
    play,
    playerIsPaused: playerState.isPaused,
  });

  const handleSkip = useCallback(
    (direction: VodSkipDirection) => {
      skip(direction);
      revealControls();
    },
    [revealControls, skip],
  );

  const handlePlaybackRateChange = useCallback(
    (rate: VodPlaybackRate) => {
      setPlaybackRate(rate);
      revealControls();
    },
    [revealControls, setPlaybackRate],
  );

  const vodControls: VodControls | undefined = vodPlayback
    ? {
        currentTime: vodPlayback.currentTime,
        duration: vodPlayback.duration,
        onPlaybackRateChange: handlePlaybackRateChange,
        onScrubEnd: revealControls,
        onScrubStart: holdControls,
        onSeek: seekTo,
        onSkip: handleSkip,
        playbackRate,
      }
    : undefined;

  const handleMutePress = useCallback(() => {
    setUserMuted(!playerState.muted);
    setMuted(!playerState.muted);
  }, [playerState.muted, setMuted]);

  const {
    allowsTwitchInteraction,
    awaitBridgePlaybackStart,
    showBehindThumbnail,
    showNativeControls,
  } = getStreamPlayerVisibility({
    clip,
    deferOverlayUntilUserUnmute,
    hasContentGate,
    isPlayerReady: playerStatus.isReady,
    overlayUnlocked,
    posterUrl,
    showOverlayControls,
    video,
  });

  const vodControlsVisible = controlsVisible && showNativeControls;

  useLayoutEffect(() => {
    setVodControlsVisible(vodControlsVisible);
  }, [setVodControlsVisible, vodControlsVisible]);

  const handleWebViewLoaded = () => {
    if (!awaitBridgePlaybackStart) {
      noteWebViewPlaybackStarted();
    }

    handleBridgePlaying();

    if (autoplay && !clip) {
      runJavaScript(
        'window.__foamEnsurePlaying && window.__foamEnsurePlaying(); true;',
      );
    }

    onWebViewLoaded?.();
  };

  return (
    <View
      collapsable={false}
      onLayout={handlePlayerLayout}
      style={[
        styles.container,
        layoutNudge !== 0 && { paddingBottom: layoutNudge },
        hasContentGate && styles.containerScrollable,
      ]}
    >
      {showBehindThumbnail ? (
        <Image
          contentFit='cover'
          {...{
            source: posterUrl,
            containerStyle: StyleSheet.absoluteFill,
            style: styles.behindThumbnail,
          }}
        />
      ) : null}

      {canMountWebView ? (
        <StreamPlayerWebView
          opaque={!showBehindThumbnail}
          {...{
            allowsTwitchInteraction,
            channel,
            clip,
            injectedJavaScript,
            injectedJavaScriptBeforeContentLoaded,
            onHttpError: handleWebViewHttpError,
            onLoadFailed: noteWebViewLoadFailed,
            onMessage: handleMessage,
            onWebViewLoaded: handleWebViewLoaded,
            remountWebView: remountEmbedWebView,
            scheduleAuthCompletionReload,
            source: webViewSource,
            video,
            webViewKey,
            webViewContainerRef,
            webViewRef,
          }}
        />
      ) : null}

      <StreamPlayerPoster {...{ posterUrl, visible: isPlayerLoading }} />

      <StreamPlayerOverlayStack
        clip={clip}
        controlsOpacity={controlsOpacity}
        coveredRight={coveredRight}
        isLandscape={isLandscape}
        isVod={contentKind === 'vod'}
        lastHttpError={lastHttpError}
        muted={playerState.muted}
        onBackPress={onBackPress}
        onCreateClipPress={onCreateClipPress}
        onDismissHttpError={() => setLastHttpError(null)}
        onMutePress={handleMutePress}
        onPlayPausePress={handlePlayPause}
        onSharePress={onSharePress}
        onSleepTimerPress={onSleepTimerPress}
        onVideoAreaLayout={handleVideoAreaLayout}
        paused={playerState.isPaused}
        pipActive={pipActive}
        showNativeControls={showNativeControls}
        showStandaloneBackButton={
          showOverlayControls && !clip && !showNativeControls
        }
        sleepTimerActive={sleepTimerActive}
        streamInfo={streamInfo}
        togglePictureInPicture={togglePictureInPicture}
        videoTapGesture={videoTapGesture}
        vodControls={vodControls}
      />

      {footer && !hasContentGate ? (
        <PlayerFooter
          controlsOpacity={controlsOpacity}
          coveredRight={coveredRight}
          isLoading={!showNativeControls}
          onTouchEnd={revealControls}
          onTouchStart={holdControls}
        >
          {footer}
        </PlayerFooter>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  behindThumbnail: {
    height: '100%',
    width: '100%',
  },
  container: {
    backgroundColor: theme.color.background,
    height: '100%',
    overflow: 'hidden',
    position: 'relative',
    width: '100%',
  },
  containerScrollable: {
    overflow: 'visible',
  },
});
