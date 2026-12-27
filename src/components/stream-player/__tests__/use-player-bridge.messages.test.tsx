import { createRef } from 'react';
import type { WebViewMessageEvent } from 'react-native-webview';

import { act, renderHook } from '@testing-library/react-native';

import { silenceLogger } from '@app/test/silence-logger';
import { logger } from '@app/utils/logger';

import { usePlayerBridge } from '../hooks/use-player-bridge';
import type { StreamPlayerRef } from '../types';

silenceLogger();

const errorLog = jest.spyOn(logger.main, 'error').mockImplementation(() => {});

function messageEvent(data: string): WebViewMessageEvent {
  // SAFETY: the bridge reads only nativeEvent.data off the message event.
  return { nativeEvent: { data } } as WebViewMessageEvent;
}

function renderBridge(onReady?: () => void) {
  const resumeTimeRef = { current: 0 };
  const runJavaScript = jest.fn();
  const playerRef = createRef<StreamPlayerRef>();

  const { rerender, result } = renderHook(
    ({
      initialMuted,
      sourceKey,
    }: {
      initialMuted: boolean;
      sourceKey: string;
    }) =>
      usePlayerBridge({
        autoplay: true,
        channel: 'foo',
        contentKind: 'vod',
        deferOverlayUntilUserUnmute: false,
        enhancedStabilityEnabled: false,
        forceRefresh: jest.fn(),
        getContainerTag: () => 42,
        initialMuted,
        onReady,
        ref: playerRef,
        resumeTimeRef,
        runJavaScript,
        scheduleAuthCompletionReload: jest.fn(),
        sourceKey,
        webViewKey: 0,
      }),
    { initialProps: { initialMuted: true, sourceKey: 'foo' } },
  );

  return { playerRef, rerender, result, resumeTimeRef, runJavaScript };
}

function sendVodProgress(
  result: ReturnType<typeof renderBridge>['result'],
  payload: { currentTime: number; duration: number },
) {
  act(() => {
    result.current.handleMessage(
      messageEvent(JSON.stringify({ type: 'vodProgress', payload })),
    );
  });
}

describe('usePlayerBridge handleMessage', () => {
  test('stores the VOD position from a vodProgress message', () => {
    const { result, resumeTimeRef } = renderBridge();

    act(() => {
      result.current.handleMessage(
        messageEvent('{"type":"vodProgress","payload":{"currentTime":61}}'),
      );
    });

    expect(resumeTimeRef.current).toBe(61);
  });

  test('a report the page posted before a seek does not move the resume position', () => {
    const { result, resumeTimeRef } = renderBridge();

    sendVodProgress(result, { currentTime: 101, duration: 3600 });

    act(() => {
      result.current.seekTo(0);
    });

    sendVodProgress(result, { currentTime: 101, duration: 3600 });

    expect(resumeTimeRef.current).toBe(0);
  });

  test('a skip while the page still reports zero counts from the pending resume position', () => {
    const { result, resumeTimeRef, runJavaScript } = renderBridge();

    sendVodProgress(result, { currentTime: 7200, duration: 9000 });
    sendVodProgress(result, { currentTime: 0, duration: 9000 });

    act(() => {
      result.current.skip('forward');
    });

    expect(resumeTimeRef.current).toBe(7210);

    expect(runJavaScript.mock.calls).toEqual([
      [
        'try { if (window.__foamSeekTo) { window.__foamSeekTo(7210); } } catch(e) {}; true;',
      ],
    ]);
  });

  test('getMuted keeps the choice of the user when the page mutes itself', () => {
    const { playerRef, result } = renderBridge();

    act(() => {
      result.current.setMuted(false);
    });

    act(() => {
      result.current.handleMessage(
        messageEvent(
          '{"type":"muteState","payload":{"muted":true,"volume":1}}',
        ),
      );
    });

    expect(result.current.playerState.muted).toBe(true);

    expect(playerRef.current?.getMuted()).toBe(false);
  });

  test('getMuted starts again from initialMuted when the source changes', () => {
    const { playerRef, rerender } = renderBridge();

    act(() => {
      rerender({ initialMuted: false, sourceKey: 'bar' });
    });

    expect(playerRef.current?.getMuted()).toBe(false);
  });

  test('ignores a message that is not JSON', () => {
    const { result } = renderBridge();

    act(() => {
      result.current.handleMessage(messageEvent('not json'));
    });

    expect(errorLog).not.toHaveBeenCalled();
  });

  test('logs an action that throws instead of dropping it', () => {
    const failure = new Error('onReady failed');

    const { result } = renderBridge(() => {
      throw failure;
    });

    act(() => {
      result.current.handleMessage(messageEvent('{"type":"ready"}'));
    });

    expect(errorLog.mock.calls).toEqual([
      ['Failed to run player bridge action', { error: failure, type: 'ready' }],
    ]);
  });
});
