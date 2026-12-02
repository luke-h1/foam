import { act, renderHook } from '@testing-library/react-native';

import { useVodPlayback } from '../hooks/use-vod-playback';
import type { VodPlayback } from '../types';

function seekScript(seconds: number) {
  return `if (window.__foamSeekTo) { window.__foamSeekTo(${seconds}); }`;
}

function rateScript(rate: number) {
  return `if (window.__foamSetPlaybackRate) { window.__foamSetPlaybackRate(${rate}); }`;
}

function setup() {
  const scripts: string[] = [];
  const resumeTimeRef = { current: 0 };

  const { result, rerender } = renderHook(
    ({ sourceKey }: { sourceKey: string }) =>
      useVodPlayback({
        injectJS: script => {
          scripts.push(script);
        },
        resumeTimeRef,
        sourceKey,
      }),
    { initialProps: { sourceKey: '2946314423' } },
  );

  const report = (playback: VodPlayback) => {
    act(() => {
      result.current.reportPlayback(playback);
    });
  };

  return { report, rerender, result, resumeTimeRef, scripts };
}

describe('useVodPlayback', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  describe('reportPlayback', () => {
    test('the first report', () => {
      const { report, result } = setup();

      report({ currentTime: 65, duration: 3600 });

      expect(result.current.vodPlayback).toEqual<VodPlayback>({
        currentTime: 65,
        duration: 3600,
      });
    });

    test('a later report while the controls are hidden', () => {
      const { report, result } = setup();

      report({ currentTime: 65, duration: 3600 });
      report({ currentTime: 66, duration: 3600 });

      expect(result.current.vodPlayback).toEqual<VodPlayback>({
        currentTime: 65,
        duration: 3600,
      });
    });

    test('a later report with a new duration while the controls are hidden', () => {
      const { report, result } = setup();

      report({ currentTime: 65, duration: 3600 });
      report({ currentTime: 66, duration: 3700 });

      expect(result.current.vodPlayback).toEqual<VodPlayback>({
        currentTime: 66,
        duration: 3700,
      });
    });

    test('a later report while the controls are visible', () => {
      const { report, result } = setup();

      report({ currentTime: 65, duration: 3600 });

      act(() => {
        result.current.setControlsVisible(true);
      });

      report({ currentTime: 66, duration: 3600 });

      expect(result.current.vodPlayback).toEqual<VodPlayback>({
        currentTime: 66,
        duration: 3600,
      });
    });
  });

  describe('setControlsVisible', () => {
    test('shown after a report the hidden controls held back', () => {
      const { report, result } = setup();

      report({ currentTime: 65, duration: 3600 });
      report({ currentTime: 66, duration: 3600 });

      act(() => {
        result.current.setControlsVisible(true);
      });

      expect(result.current.vodPlayback).toEqual<VodPlayback>({
        currentTime: 66,
        duration: 3600,
      });
    });

    test('shown before any report', () => {
      const { result } = setup();

      act(() => {
        result.current.setControlsVisible(true);
      });

      expect(result.current.vodPlayback).toEqual(null);
    });

    test('hidden after a report the hidden controls held back', () => {
      const { report, result } = setup();

      report({ currentTime: 65, duration: 3600 });
      report({ currentTime: 66, duration: 3600 });

      act(() => {
        result.current.setControlsVisible(false);
      });

      expect(result.current.vodPlayback).toEqual<VodPlayback>({
        currentTime: 65,
        duration: 3600,
      });
    });
  });

  describe('seekTo', () => {
    test('a position inside the video', () => {
      const { report, result, resumeTimeRef, scripts } = setup();

      report({ currentTime: 65, duration: 3600 });

      act(() => {
        result.current.seekTo(1200);
      });

      expect(result.current.vodPlayback).toEqual<VodPlayback>({
        currentTime: 1200,
        duration: 3600,
      });

      expect(resumeTimeRef.current).toEqual(1200);

      expect(scripts).toEqual([seekScript(1200)]);
    });

    test('the start', () => {
      const { report, result, resumeTimeRef, scripts } = setup();

      resumeTimeRef.current = 65;
      report({ currentTime: 65, duration: 3600 });

      act(() => {
        result.current.seekTo(0);
      });

      expect(result.current.vodPlayback).toEqual<VodPlayback>({
        currentTime: 0,
        duration: 3600,
      });

      expect(resumeTimeRef.current).toEqual(0);

      expect(scripts).toEqual([seekScript(0)]);
    });

    test('a position past the end', () => {
      const { report, result, resumeTimeRef, scripts } = setup();

      report({ currentTime: 65, duration: 3600 });

      act(() => {
        result.current.seekTo(5000);
      });

      expect(result.current.vodPlayback).toEqual<VodPlayback>({
        currentTime: 3600,
        duration: 3600,
      });

      expect(resumeTimeRef.current).toEqual(3600);

      expect(scripts).toEqual([seekScript(3600)]);
    });

    test('a position that is not a number', () => {
      const { report, result, resumeTimeRef, scripts } = setup();

      report({ currentTime: 65, duration: 3600 });

      act(() => {
        result.current.seekTo(Number.NaN);
      });

      expect(result.current.vodPlayback).toEqual<VodPlayback>({
        currentTime: 65,
        duration: 3600,
      });

      expect(resumeTimeRef.current).toEqual(0);

      expect(scripts).toEqual([]);
    });

    test('before any report', () => {
      const { result, resumeTimeRef, scripts } = setup();

      act(() => {
        result.current.seekTo(1200);
      });

      expect(result.current.vodPlayback).toEqual(null);

      expect(resumeTimeRef.current).toEqual(0);

      expect(scripts).toEqual([]);
    });
  });

  describe('a report that arrives after a seek', () => {
    test('one the page posted before the seek', () => {
      const { report, result, scripts } = setup();

      report({ currentTime: 100, duration: 3600 });

      act(() => {
        result.current.seekTo(200);
      });

      report({ currentTime: 101, duration: 3600 });

      act(() => {
        result.current.skip('forward');
      });

      expect(scripts).toEqual([seekScript(200), seekScript(210)]);
    });

    test('one near the target', () => {
      const { report, result, scripts } = setup();

      report({ currentTime: 100, duration: 3600 });

      act(() => {
        result.current.seekTo(200);
      });

      report({ currentTime: 200.4, duration: 3600 });

      act(() => {
        result.current.skip('forward');
      });

      expect(scripts).toEqual([seekScript(200), seekScript(210.4)]);
    });

    test('one far from the target once the settle window has passed', () => {
      jest.useFakeTimers();

      const { report, result, scripts } = setup();

      report({ currentTime: 100, duration: 3600 });

      act(() => {
        result.current.seekTo(200);
      });

      jest.advanceTimersByTime(1600);
      report({ currentTime: 150, duration: 3600 });

      act(() => {
        result.current.skip('forward');
      });

      expect(scripts).toEqual([seekScript(200), seekScript(160)]);
    });
  });

  describe('skip', () => {
    test('forward from the latest report while the controls are hidden', () => {
      const { report, result, resumeTimeRef, scripts } = setup();

      report({ currentTime: 65, duration: 3600 });
      report({ currentTime: 66, duration: 3600 });

      act(() => {
        result.current.skip('forward');
      });

      expect(result.current.vodPlayback).toEqual<VodPlayback>({
        currentTime: 76,
        duration: 3600,
      });

      expect(resumeTimeRef.current).toEqual(76);

      expect(scripts).toEqual([seekScript(76)]);
    });

    test('back', () => {
      const { report, result, resumeTimeRef, scripts } = setup();

      report({ currentTime: 65, duration: 3600 });

      act(() => {
        result.current.skip('back');
      });

      expect(result.current.vodPlayback).toEqual<VodPlayback>({
        currentTime: 55,
        duration: 3600,
      });

      expect(resumeTimeRef.current).toEqual(55);

      expect(scripts).toEqual([seekScript(55)]);
    });

    test('back from less than ten seconds in', () => {
      const { report, result, scripts } = setup();

      report({ currentTime: 4, duration: 3600 });

      act(() => {
        result.current.skip('back');
      });

      expect(scripts).toEqual([seekScript(0)]);
    });

    test('forward from less than ten seconds before the end', () => {
      const { report, result, scripts } = setup();

      report({ currentTime: 3595, duration: 3600 });

      act(() => {
        result.current.skip('forward');
      });

      expect(scripts).toEqual([seekScript(3600)]);
    });

    test('before any report', () => {
      const { result, resumeTimeRef, scripts } = setup();

      act(() => {
        result.current.skip('forward');
      });

      expect(resumeTimeRef.current).toEqual(0);

      expect(scripts).toEqual([]);
    });
  });

  describe('setPlaybackRate', () => {
    test('a new rate', () => {
      const { result, scripts } = setup();

      act(() => {
        result.current.setPlaybackRate(2);
      });

      expect(result.current.playbackRate).toEqual(2);

      expect(scripts).toEqual([rateScript(2)]);
    });

    test('the rate already set', () => {
      const { result, scripts } = setup();

      act(() => {
        result.current.setPlaybackRate(1);
      });

      expect(result.current.playbackRate).toEqual(1);

      expect(scripts).toEqual([rateScript(1)]);
    });
  });

  describe('restorePlaybackRate', () => {
    test('at normal speed', () => {
      const { result, scripts } = setup();

      act(() => {
        result.current.restorePlaybackRate();
      });

      expect(scripts).toEqual([]);
    });

    test('at a chosen speed', () => {
      const { result, scripts } = setup();

      act(() => {
        result.current.setPlaybackRate(1.5);
      });

      scripts.length = 0;

      act(() => {
        result.current.restorePlaybackRate();
      });

      expect(scripts).toEqual([rateScript(1.5)]);
    });
  });

  describe('a new source', () => {
    test('forgets the position and the speed', () => {
      const { rerender, report, result } = setup();

      report({ currentTime: 65, duration: 3600 });

      act(() => {
        result.current.setPlaybackRate(2);
      });

      rerender({ sourceKey: '1111111111' });

      expect({
        playbackRate: result.current.playbackRate,
        vodPlayback: result.current.vodPlayback,
      }).toEqual({ playbackRate: 1, vodPlayback: null });
    });

    test('ignores a seek until the new source reports', () => {
      const { rerender, report, result, scripts } = setup();

      report({ currentTime: 65, duration: 3600 });
      rerender({ sourceKey: '1111111111' });

      act(() => {
        result.current.seekTo(1200);
      });

      expect(scripts).toEqual([]);
    });
  });
});
