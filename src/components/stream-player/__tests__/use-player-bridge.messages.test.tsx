import type { WebViewMessageEvent } from 'react-native-webview';

import { act, renderHook } from '@testing-library/react-native';

import { silenceLogger } from '@app/test/silence-logger';
import { logger } from '@app/utils/logger';

import { usePlayerBridge } from '../hooks/use-player-bridge';

silenceLogger();

const errorLog = jest.spyOn(logger.main, 'error').mockImplementation(() => {});

function messageEvent(data: string): WebViewMessageEvent {
  // SAFETY: the bridge reads only nativeEvent.data off the message event.
  return { nativeEvent: { data } } as WebViewMessageEvent;
}

function renderBridge(onReady?: () => void) {
  const resumeTimeRef = { current: 0 };
  const runJavaScript = jest.fn();

  const { result } = renderHook(() =>
    usePlayerBridge({
      autoplay: true,
      channel: 'foo',
      controlsVisibleRef: { current: true },
      contentKind: 'vod',
      deferOverlayUntilUserUnmute: false,
      enhancedStabilityEnabled: false,
      forceRefresh: jest.fn(),
      initialMuted: true,
      onReady,
      resumeTimeRef,
      runJavaScript,
      scheduleAuthCompletionReload: jest.fn(),
      sourceKey: 'foo',
      webViewKey: 0,
    }),
  );

  return { result, resumeTimeRef, runJavaScript };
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

  test('a seek back to the start resumes from the start', () => {
    const { result, resumeTimeRef } = renderBridge();

    act(() => {
      result.current.handleMessage(
        messageEvent(
          '{"type":"vodProgress","payload":{"currentTime":61,"duration":3600}}',
        ),
      );
    });

    act(() => {
      result.current.seekTo(0);
    });

    expect(resumeTimeRef.current).toBe(0);
  });

  test('ignores a seek that is not a number', () => {
    const { result, resumeTimeRef, runJavaScript } = renderBridge();

    sendVodProgress(result, { currentTime: 61, duration: 3600 });

    act(() => {
      result.current.seekTo(Number.NaN);
    });

    expect(resumeTimeRef.current).toBe(61);

    expect(runJavaScript.mock.calls).toEqual([]);
  });

  test('a skip after a remount counts from the pending resume position', () => {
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

  test('a seek past the end resumes from the end', () => {
    const { result, resumeTimeRef } = renderBridge();

    act(() => {
      result.current.handleMessage(
        messageEvent(
          '{"type":"vodProgress","payload":{"currentTime":61,"duration":3600}}',
        ),
      );
    });

    act(() => {
      result.current.seekTo(5000);
    });

    expect(resumeTimeRef.current).toBe(3600);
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
