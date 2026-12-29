import {
  Component,
  createRef,
  isValidElement,
  useEffect,
  useImperativeHandle,
} from 'react';
import { AppState, StyleSheet } from 'react-native';
import { Text } from 'react-native';
import type { PropsWithChildren, Ref } from 'react';
import type { ReactTestRendererJSON } from 'react-test-renderer';
import type { AppStateStatus, ViewStyle } from 'react-native';
import type { WebViewNavigation, WebViewProps } from 'react-native-webview';
import * as RNWebView from 'react-native-webview';

import { act, fireEvent } from '@testing-library/react-native';

import type { LogMetadata } from '@app/lib/sentry';
import render from '@app/test/render';
import { logger } from '@app/utils/logger';
import * as RunWhenIdle from '@app/utils/runWhenIdle';
import BackgroundAudio from '@modules/background-audio/src/BackgroundAudioModule';

/**
 * `require`, not `import * as`: babel's ES-interop wrapper copies the module,
 * and jest.spyOn would patch the copy instead of what the component reads.
 */
// SAFETY: `require` erases module typing; this reattaches the real type.
const ReactNative = require('react-native') as typeof import('react-native');

jest.mock('@modules/background-audio/src/BackgroundAudioModule', () => ({
  __esModule: true,
  default: {
    evaluateJavascript: jest.fn(() => Promise.resolve(true)),
    hasMediaSession: true,
  },
}));

const mockInjectJavaScript = jest.fn();
const mockWebViewProps: WebViewProps[] = [];
let mockWebViewMountCount = 0;

interface MockWebViewHandle {
  injectJavaScript: (script: string) => void;
}

/**
 * `jest.restoreAllMocks()` in `afterEach` also reverts module-scope spies,
 * so reinstall these fresh before every test.
 */
function installModuleSpies() {
  // Swap the native WebView for a View that captures props/ref; untyped
  // requireActual dodges WebView's class-instance render signature.
  jest.spyOn(RNWebView, 'WebView').mockImplementation(rawProps => {
    const ReactActual = jest.requireActual('react');

    const { View: RNView } = jest.requireActual('react-native');

    // SAFETY: the mocked component only ever receives WebViewProps plus a ref.
    const { ref, ...props } = rawProps as WebViewProps & {
      ref?: Ref<MockWebViewHandle>;
    };

    mockWebViewProps.push(props);

    useEffect(() => {
      mockWebViewMountCount += 1;
    }, []);

    useImperativeHandle(ref, () => ({
      injectJavaScript: mockInjectJavaScript,
    }));

    return ReactActual.createElement(RNView, { testID: 'stream-webview' });
  });

  jest.spyOn(RunWhenIdle, 'runWhenIdle').mockImplementation(task => {
    task();
    return {
      cancel: jest.fn(),
    };
  });
}

import { StreamPlayer } from '../StreamPlayer';
import type { PlayerMessage, StreamPlayerRef } from '../types';

function latestWebViewProps() {
  const props = mockWebViewProps.at(-1);

  if (!props) {
    throw new Error('WebView was not rendered');
  }

  return props;
}

function sendPlayerMessage(message: PlayerMessage) {
  const props = latestWebViewProps();

  act(() => {
    // SAFETY: the player bridge's onMessage only reads event.nativeEvent.data.
    (props.onMessage as (event: { nativeEvent: { data: string } }) => void)({
      nativeEvent: {
        data: JSON.stringify(message),
      },
    });
  });
}

function injectedScripts(name: string) {
  return mockInjectJavaScript.mock.calls
    .map(([script]: [string]) => script)
    .filter(script => script.includes(name));
}

function webViewNavigation(url: string): WebViewNavigation {
  return {
    canGoBack: false,
    canGoForward: false,
    loading: false,
    lockIdentifier: 0,
    navigationType: 'other',
    title: '',
    url,
  };
}

function emitWebViewLoadEnd(url: string) {
  const { onLoadEnd } = latestWebViewProps();
  act(() => {
    // SAFETY: StreamPlayerWebView's onLoadEnd only reads event.nativeEvent.url.
    (onLoadEnd as (event: { nativeEvent: { url: string } }) => void)({
      nativeEvent: { url },
    });
  });
}

function emitWebViewNavigationStateChange(url: string) {
  const { onNavigationStateChange } = latestWebViewProps();

  if (!onNavigationStateChange) {
    throw new Error('WebView was rendered without onNavigationStateChange');
  }

  act(() => {
    onNavigationStateChange(webViewNavigation(url));
  });
}

type FindNodeHandle = typeof ReactNative.findNodeHandle;

function findWebViewContainerTag(
  view: Parameters<FindNodeHandle>[0],
): ReturnType<FindNodeHandle> {
  if (!(view instanceof Component)) {
    return undefined;
  }

  // SAFETY: every React component accepts optional `children`.
  const { children } = view.props as PropsWithChildren;

  const holdsWebView =
    isValidElement(children) && children.type === RNWebView.WebView;

  return holdsWebView ? 42 : undefined;
}

type RenderedTree = ReturnType<ReturnType<typeof render>['toJSON']>;

function isRenderedElement(
  node: ReactTestRendererJSON | string,
): node is ReactTestRendererJSON {
  return node instanceof Object;
}

function containerStyle(tree: RenderedTree): ViewStyle {
  const container =
    tree && !Array.isArray(tree)
      ? tree.children?.find(isRenderedElement)
      : undefined;

  if (!container) {
    throw new Error('expected a single player container element');
  }

  return StyleSheet.flatten(container.props['style']);
}

function containerPaddingBottom(tree: RenderedTree) {
  return containerStyle(tree).paddingBottom;
}

describe('StreamPlayer component messaging', () => {
  let emitAppState: (nextState: AppStateStatus) => void;

  beforeEach(() => {
    installModuleSpies();
    mockInjectJavaScript.mockClear();
    mockWebViewProps.length = 0;
    mockWebViewMountCount = 0;

    emitAppState = () => {
      throw new Error('no AppState change handler registered');
    };

    AppState.currentState = 'active';

    jest
      .spyOn(AppState, 'addEventListener')
      .mockImplementation((_type, handler) => {
        emitAppState = handler;
        return { remove: jest.fn() };
      });
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  // Playback start pulses the layout nudge on a timer; without fake timers the
  // pulse lands after the test ends and warns about an unwrapped state update.
  test('maps player bridge messages to callbacks and state updates', () => {
    jest.useFakeTimers();
    const onPlaybackLatencyChange = jest.fn();
    const onPlay = jest.fn();
    const onReady = jest.fn();
    const errorSpy = jest.spyOn(logger.main, 'error').mockImplementation();

    const { toJSON } = render(
      <StreamPlayer
        autoplay={false}
        channel='cohhcarnage'
        muted
        onPlaybackLatencyChange={onPlaybackLatencyChange}
        onPlay={onPlay}
        onReady={onReady}
        showOverlayControls={false}
      />,
    );

    act(() => {
      jest.advanceTimersByTime(1500);
    });

    sendPlayerMessage({ type: 'ready' });

    sendPlayerMessage({
      type: 'embedMisconfigured',
      payload: { message: 'embed failed', parent: 'www.twitch.tv' },
    });

    sendPlayerMessage({ type: 'playing' });
    sendPlayerMessage({ type: 'pause' });

    sendPlayerMessage({
      type: 'contentGateDetected',
      payload: { hasContentGate: true },
    });

    sendPlayerMessage({
      type: 'playbackStats',
      payload: { hlsLatencyBroadcaster: 3.4 },
    });

    expect(onReady).toHaveBeenCalledTimes(1);

    expect(onPlay).toHaveBeenCalledTimes(1);

    expect(containerStyle(toJSON()).overflow).toEqual('visible');

    expect(onPlaybackLatencyChange).toHaveBeenCalledWith(3.4);

    expect(errorSpy.mock.calls).toEqual<[string, LogMetadata][]>([
      [
        '[StreamPlayer:embed MISCONFIGURED] embed failed',
        {
          name: 'twitch_player_error',
          exceptionName: 'StreamPlayerEmbedMisconfigured',
          fingerprint: ['stream-player-embed-misconfigured'],
          channel: 'cohhcarnage',
          embedParent: 'www.twitch.tv',
          message: 'embed failed',
          elapsedMs: 1500,
          autoplay: false,
          content_kind: 'live',
          elapsed_ms: 1500,
          outcome: 'failed',
          reason: 'embed_misconfigured',
        },
      ],
    ]);
  });

  test('resumes autoplay after a transient player pause', () => {
    jest.useFakeTimers();

    render(
      <StreamPlayer channel='cohhcarnage' muted showOverlayControls={false} />,
    );

    sendPlayerMessage({ type: 'pause' });

    expect(mockInjectJavaScript).not.toHaveBeenCalled();

    act(() => {
      jest.advanceTimersByTime(250);
    });

    expect(mockInjectJavaScript).toHaveBeenCalledWith(
      expect.stringContaining('window.__foamEnsurePlaying()'),
    );
  });

  test('does not resume after an explicit native pause', () => {
    jest.useFakeTimers();
    const playerRef = createRef<StreamPlayerRef>();

    render(
      <StreamPlayer
        ref={playerRef}
        channel='cohhcarnage'
        muted
        showOverlayControls={false}
      />,
    );

    act(() => {
      playerRef.current?.pause();
    });

    mockInjectJavaScript.mockClear();

    sendPlayerMessage({ type: 'pause' });

    act(() => {
      jest.advanceTimersByTime(250);
    });

    expect(mockInjectJavaScript).not.toHaveBeenCalled();
  });

  test('remounts the WebView after Twitch auth completes', () => {
    jest.useFakeTimers();
    const onWebViewLoaded = jest.fn();

    render(
      <StreamPlayer
        channel='cohhcarnage'
        muted
        onWebViewLoaded={onWebViewLoaded}
        showOverlayControls={false}
      />,
    );

    const initialSource = latestWebViewProps().source;

    sendPlayerMessage({ type: 'twitchAuthComplete' });
    sendPlayerMessage({ type: 'twitchAuthComplete' });

    act(() => {
      jest.advanceTimersByTime(750);
    });

    expect(latestWebViewProps().source).toStrictEqual(initialSource);

    expect(mockWebViewMountCount).toBe(2);

    emitWebViewNavigationStateChange(
      'https://www.twitch.tv/passport-callback#access_token=abc',
    );

    act(() => {
      jest.advanceTimersByTime(750);
    });

    emitWebViewLoadEnd(
      'https://www.twitch.tv/passport-callback#access_token=abc',
    );

    act(() => {
      jest.advanceTimersByTime(750);
    });

    expect(onWebViewLoaded).toHaveBeenCalledTimes(1);

    expect(mockWebViewMountCount).toBe(4);
  });

  test('a mute applies from the next channel and does not reload this one', () => {
    jest.useFakeTimers();
    const onMutedChange = jest.fn();

    const renderPlayer = (channel: string, muted: boolean) => (
      <StreamPlayer
        channel={channel}
        footer={<Text>Footer</Text>}
        muted={muted}
        onMutedChange={onMutedChange}
        showOverlayControls
      />
    );

    const { getByLabelText, getByText, rerender } = render(
      renderPlayer('cohhcarnage', false),
    );

    fireEvent(getByText('Footer'), 'touchStart');
    sendPlayerMessage({ type: 'ready' });
    sendPlayerMessage({ type: 'playing' });
    fireEvent.press(getByLabelText('Mute'));

    expect(onMutedChange.mock.calls).toEqual([[true]]);

    const mountCount = mockWebViewMountCount;

    rerender(renderPlayer('cohhcarnage', true));

    expect(mockWebViewMountCount).toBe(mountCount);

    expect(latestWebViewProps().source).toEqual({
      uri: 'https://player.twitch.tv/?channel=cohhcarnage&muted=false&parent=www.twitch.tv',
    });

    rerender(renderPlayer('summit1g', true));

    expect(latestWebViewProps().source).toEqual({
      uri: 'https://player.twitch.tv/?channel=summit1g&muted=true&parent=www.twitch.tv',
    });
  });

  test('loads the stock raw Twitch player URL without the control bootstrap', () => {
    jest.useFakeTimers();
    const onWebViewLoaded = jest.fn();

    render(
      <StreamPlayer
        channel='cohhcarnage'
        muted={false}
        onWebViewLoaded={onWebViewLoaded}
      />,
    );

    expect(latestWebViewProps().source).toEqual({
      uri: 'https://player.twitch.tv/?channel=cohhcarnage&muted=false&parent=www.twitch.tv',
    });

    const { injectedJavaScript } = latestWebViewProps();

    if (injectedJavaScript === undefined) {
      throw new Error('Expected injectedJavaScript to be a string');
    }

    expect(injectedJavaScript).toContain('twitchAuthComplete');

    expect(injectedJavaScript).not.toContain('window.playerControls');

    expect(injectedJavaScript).not.toContain('foam-twitch-control-hide-style');

    expect(injectedJavaScript).toContain('__foamAutoplayEnsureInstalled');

    emitWebViewLoadEnd(
      'https://player.twitch.tv/?channel=cohhcarnage&muted=false&parent=www.twitch.tv',
    );

    expect(onWebViewLoaded).toHaveBeenCalledTimes(1);

    const beforeContentScript =
      latestWebViewProps().injectedJavaScriptBeforeContentLoaded ?? '';

    expect(beforeContentScript).toContain(
      "window.localStorage.getItem('video-quality')",
    );

    expect(beforeContentScript).toContain('"720p60"');

    expect(mockInjectJavaScript).toHaveBeenCalledWith(
      expect.stringContaining('window.__foamEnsurePlaying'),
    );
  });

  test('uses the Twitch clip embed URL for clips', () => {
    jest.useFakeTimers();
    const onWebViewLoaded = jest.fn();

    render(
      <StreamPlayer
        clip='AnimatedOptimisticWasabiVoteNay'
        muted={false}
        onWebViewLoaded={onWebViewLoaded}
      />,
    );

    expect(latestWebViewProps().source).toEqual({
      uri: 'https://clips.twitch.tv/embed?clip=AnimatedOptimisticWasabiVoteNay&parent=www.twitch.tv&autoplay=true&muted=false&preload=metadata',
    });

    const clipInjectedJavaScript =
      latestWebViewProps().injectedJavaScript ?? '';

    expect(clipInjectedJavaScript).not.toContain(
      '__foamAutoplayEnsureInstalled',
    );

    emitWebViewLoadEnd(
      'https://clips.twitch.tv/embed?clip=AnimatedOptimisticWasabiVoteNay&parent=www.twitch.tv&autoplay=true&muted=false&preload=metadata',
    );

    expect(onWebViewLoaded).toHaveBeenCalledTimes(1);

    expect(mockInjectJavaScript).not.toHaveBeenCalled();
  });

  describe('in the background', () => {
    beforeEach(() => {
      AppState.currentState = 'background';

      jest
        .spyOn(ReactNative, 'findNodeHandle')
        .mockImplementation(findWebViewContainerTag);

      jest.mocked(BackgroundAudio.evaluateJavascript).mockClear();
    });

    test('runs scripts on the WebView directly, because injectJavaScript waits for a frame', () => {
      const playerRef = createRef<StreamPlayerRef>();

      render(
        <StreamPlayer
          ref={playerRef}
          channel='cohhcarnage'
          muted
          showOverlayControls={false}
        />,
      );

      mockInjectJavaScript.mockClear();

      act(() => {
        playerRef.current?.pause();
      });

      const [[containerTag, script] = []] = jest.mocked(
        BackgroundAudio.evaluateJavascript,
      ).mock.calls;

      expect(containerTag).toBe(42);

      expect(script).toContain('v.pause()');

      expect(mockInjectJavaScript).not.toHaveBeenCalled();
    });

    test('gives the tag of the view that holds the WebView', () => {
      const playerRef = createRef<StreamPlayerRef>();

      render(<StreamPlayer ref={playerRef} channel='cohhcarnage' />);

      expect(playerRef.current?.getContainerTag()).toBe(42);
    });

    test('falls back to injectJavaScript when the native path finds no WebView', async () => {
      jest
        .mocked(BackgroundAudio.evaluateJavascript)
        .mockResolvedValueOnce(false);

      const playerRef = createRef<StreamPlayerRef>();

      render(
        <StreamPlayer
          ref={playerRef}
          channel='cohhcarnage'
          muted
          showOverlayControls={false}
        />,
      );

      mockInjectJavaScript.mockClear();

      await act(async () => {
        playerRef.current?.pause();
      });

      expect(injectedScripts('v.pause()')).toHaveLength(1);
    });
  });

  test('pulses the player frame again when the app returns to the foreground', () => {
    jest.useFakeTimers();

    const { toJSON } = render(
      <StreamPlayer channel='cohhcarnage' muted showOverlayControls={false} />,
    );

    emitWebViewLoadEnd('https://player.twitch.tv/?channel=cohhcarnage');

    act(() => {
      jest.advanceTimersByTime(3000);
    });

    expect(containerPaddingBottom(toJSON())).toEqual(undefined);

    act(() => {
      emitAppState('background');
      emitAppState('active');
      jest.advanceTimersByTime(0);
    });

    expect(containerPaddingBottom(toJSON())).toEqual(1);

    act(() => {
      jest.advanceTimersByTime(3000);
    });

    expect(containerPaddingBottom(toJSON())).toEqual(undefined);
  });

  test('keeps external auth windows inside the current WebView', () => {
    render(
      <StreamPlayer channel='cohhcarnage' muted showOverlayControls={false} />,
    );

    expect(latestWebViewProps().setSupportMultipleWindows).toEqual(false);

    expect(latestWebViewProps().onOpenWindow).toEqual(undefined);
  });

  test('blocks only the app deep-link scheme, allowing all web navigation', () => {
    render(
      <StreamPlayer channel='cohhcarnage' muted showOverlayControls={false} />,
    );

    const { onShouldStartLoadWithRequest } = latestWebViewProps();

    if (!onShouldStartLoadWithRequest) {
      throw new Error(
        'WebView was rendered without onShouldStartLoadWithRequest',
      );
    }

    const shouldStart = (url: string, isTopFrame = false) =>
      onShouldStartLoadWithRequest({ ...webViewNavigation(url), isTopFrame });

    expect(shouldStart('foam://stream/cohhcarnage')).toBe(false);

    expect(shouldStart('exp+foam://stream/cohhcarnage')).toBe(false);

    expect(shouldStart('https://www.twitch.tv/cohhcarnage', true)).toBe(true);

    expect(shouldStart('https://id.twitch.tv/oauth2', true)).toBe(true);

    expect(shouldStart('https://evil.example/frame', false)).toBe(true);
  });

  test('never shows the live rail on a VOD, even before the first progress report', () => {
    jest.useFakeTimers();

    const { getByLabelText, queryByText } = render(
      <StreamPlayer muted showOverlayControls video='2946314423' />,
    );

    sendPlayerMessage({ type: 'ready' });

    expect(getByLabelText('Pause')).toBeTruthy();

    expect(queryByText('LIVE')).toBeNull();
  });

  test('shows the VOD seek bar once the embed reports a duration', () => {
    jest.useFakeTimers();

    const { getByLabelText, queryByLabelText } = render(
      <StreamPlayer muted showOverlayControls video='2946314423' />,
    );

    sendPlayerMessage({ type: 'ready' });

    expect(queryByLabelText('Seek')).toBeNull();

    sendPlayerMessage({
      type: 'vodProgress',
      payload: { currentTime: 65, duration: 3600 },
    });

    expect(getByLabelText('Seek').props['accessibilityValue']).toEqual({
      max: 3600,
      min: 0,
      now: 65,
      text: '1:05',
    });
  });

  test('drops the seek bar when the player loads another VOD', () => {
    jest.useFakeTimers();

    const { queryByLabelText, rerender } = render(
      <StreamPlayer muted showOverlayControls video='2946314423' />,
    );

    sendPlayerMessage({ type: 'ready' });
    sendPlayerMessage({
      type: 'vodProgress',
      payload: { currentTime: 65, duration: 3600 },
    });

    rerender(<StreamPlayer muted showOverlayControls video='1111111111' />);

    sendPlayerMessage({ type: 'ready' });

    expect(queryByLabelText('Seek')).toBeNull();
  });

  test('sends the chosen speed again when a remounted WebView becomes ready', () => {
    jest.useFakeTimers();

    const { getByLabelText } = render(
      <StreamPlayer muted showOverlayControls video='2946314423' />,
    );

    sendPlayerMessage({ type: 'ready' });
    sendPlayerMessage({
      type: 'vodProgress',
      payload: { currentTime: 65, duration: 3600 },
    });

    fireEvent(getByLabelText('More'), 'pressAction', {
      nativeEvent: { event: 'speed-2' },
    });

    expect(injectedScripts('__foamSetPlaybackRate')).toEqual([
      'try { if (window.__foamSetPlaybackRate) { window.__foamSetPlaybackRate(2); } } catch(e) {}; true;',
    ]);

    sendPlayerMessage({ type: 'twitchAuthComplete' });
    sendPlayerMessage({ type: 'twitchAuthComplete' });

    act(() => {
      jest.advanceTimersByTime(750);
    });

    expect(mockWebViewMountCount).toBe(2);

    mockInjectJavaScript.mockClear();
    sendPlayerMessage({ type: 'ready' });

    expect(injectedScripts('__foamSetPlaybackRate')).toEqual([
      'try { if (window.__foamSetPlaybackRate) { window.__foamSetPlaybackRate(2); } } catch(e) {}; true;',
    ]);
  });

  test('keeps the hidden overlay at its last shown position and skips from the live one', () => {
    const { getByLabelText } = render(
      <StreamPlayer muted showOverlayControls video='2946314423' />,
    );

    sendPlayerMessage({ type: 'ready' });
    sendPlayerMessage({
      type: 'vodProgress',
      payload: { currentTime: 65, duration: 3600 },
    });
    sendPlayerMessage({
      type: 'vodProgress',
      payload: { currentTime: 66, duration: 3600 },
    });

    expect(getByLabelText('Seek').props['accessibilityValue']).toEqual({
      max: 3600,
      min: 0,
      now: 65,
      text: '1:05',
    });

    fireEvent(getByLabelText('Seek'), 'accessibilityAction', {
      nativeEvent: { actionName: 'increment' },
    });

    expect(injectedScripts('__foamSeekTo')).toEqual([
      'try { if (window.__foamSeekTo) { window.__foamSeekTo(76); } } catch(e) {}; true;',
    ]);

    expect(getByLabelText('Seek').props['accessibilityValue']).toEqual({
      max: 3600,
      min: 0,
      now: 76,
      text: '1:16',
    });
  });
});
