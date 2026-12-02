import type { FrameProbeSummary } from './benchProtocol';

/**
 * 60 Hz simulator frames are 16.7 ms apart. An interval past 25 ms means at
 * least one refresh was missed.
 */
const LONG_FRAME_MS = 25;

const DROPPED_FRAME_MS = 30;

export interface FrameProbe {
  stop: () => FrameProbeSummary;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function summariseFrameIntervals(
  intervals: number[],
  durationMs: number,
): FrameProbeSummary {
  // oxlint-disable-next-line react-doctor/js-tosorted-immutable -- Hermes lacks Array.prototype.toSorted
  const sorted = [...intervals].sort((a, b) => a - b);
  const longIntervals = intervals.filter(value => value > LONG_FRAME_MS);
  const sum = intervals.reduce((total, value) => total + value, 0);
  const p95Index = Math.min(
    sorted.length - 1,
    Math.floor(0.95 * sorted.length),
  );

  return {
    frames: intervals.length,
    durationMs: round2(durationMs),
    fps: round2(durationMs > 0 ? (intervals.length * 1000) / durationMs : 0),
    meanIntervalMs: round2(intervals.length ? sum / intervals.length : 0),
    p95IntervalMs: round2(sorted[p95Index] ?? 0),
    maxIntervalMs: round2(sorted.at(-1) ?? 0),
    longFrames: longIntervals.length,
    droppedFrames: intervals.filter(value => value > DROPPED_FRAME_MS).length,
    longFrameTimeMs: round2(
      longIntervals.reduce((total, value) => total + value, 0),
    ),
  };
}

/**
 * Samples requestAnimationFrame on the JavaScript thread. The native probe
 * in the driver samples the main thread's display link.
 */
export function startFrameProbe(): FrameProbe {
  const intervals: number[] = [];
  const startedAt = performance.now();
  let last = startedAt;
  let handle = 0;

  const loop = (now: number) => {
    intervals.push(now - last);
    last = now;
    handle = requestAnimationFrame(loop);
  };

  handle = requestAnimationFrame(loop);

  return {
    stop: () => {
      cancelAnimationFrame(handle);
      return summariseFrameIntervals(intervals, performance.now() - startedAt);
    },
  };
}
