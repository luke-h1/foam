/**
 * Shared between the React Native bench (this file) and the Nitro UI bench
 * (FoamNitro/src/bench/benchProtocol.ts). Keep both copies identical.
 */

export const DEFAULT_BENCH_SERVER = 'http://localhost:4567';

let benchServer = DEFAULT_BENCH_SERVER;

/**
 * A physical device cannot reach the Mac on `localhost`, so a device run
 * points the bench at the Mac's LAN address.
 */
export function setBenchServer(origin: string): void {
  benchServer = origin;
}

export const WINDOW_SIZE = 150;

export interface BenchBadge {
  url: string;
  title: string;
}

export interface BenchToken {
  type: string;
  content?: string;
  url?: string;
  width?: number;
  height?: number;
  /**
   * Present on an emote whose file is animated.
   */
  image_variants?: { animated?: Record<string, string> };
}

export interface BenchChatMessage {
  id: string;
  message_id: string;
  message_nonce: string;
  seq?: number;
  sender: string;
  timestamp?: string;
  cachedSenderColor?: string;
  badges: BenchBadge[];
  userstate: {
    username?: string;
    'display-name'?: string;
    color?: string;
  };
  message: BenchToken[];
}

export interface BenchSummary {
  n: number;
  mean: number;
  median: number;
  p90: number;
  p95: number;
  min: number;
  max: number;
}

export interface FrameProbeSummary {
  frames: number;
  durationMs: number;
  fps: number;
  meanIntervalMs: number;
  p95IntervalMs: number;
  maxIntervalMs: number;
  longFrames: number;
  longFrameTimeMs: number;
  /**
   * Intervals of two 60 Hz refreshes or more. A long frame at 25 ms can be
   * a display link tick that lands one 120 Hz refresh late on a ProMotion
   * panel; a dropped frame is a whole 60 Hz refresh missed.
   */
  droppedFrames?: number;
}

export interface BenchScenarioResult {
  scenario: string;
  updates: number;
  commitMs: BenchSummary;
  frameMs: BenchSummary;
  mountMs: BenchSummary;
  presentMs: BenchSummary;
  /**
   * JavaScript thread requestAnimationFrame cadence.
   */
  frames?: FrameProbeSummary;
  /**
   * Main thread CADisplayLink cadence.
   */
  nativeFrames?: FrameProbeSummary;
  messagesPerSecond?: number;
  durationMs: number;
}

export interface BenchRun {
  host: 'react-native' | 'nitro-ui';
  variant: string;
  layoutEngine: string;
  device: string;
  startedAt: number;
  scenarios: BenchScenarioResult[];
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function percentile(sorted: number[], q: number): number {
  if (sorted.length === 0) {
    return 0;
  }

  const index = Math.min(sorted.length - 1, Math.floor(q * sorted.length));
  return sorted[index] ?? 0;
}

export function summarise(samples: number[]): BenchSummary {
  if (samples.length === 0) {
    return { n: 0, mean: 0, median: 0, p90: 0, p95: 0, min: 0, max: 0 };
  }

  // oxlint-disable-next-line react-doctor/js-tosorted-immutable -- Hermes lacks Array.prototype.toSorted
  const sorted = [...samples].sort((a, b) => a - b);
  const sum = samples.reduce((total, value) => total + value, 0);

  return {
    n: samples.length,
    mean: round2(sum / samples.length),
    median: round2(percentile(sorted, 0.5)),
    p90: round2(percentile(sorted, 0.9)),
    p95: round2(percentile(sorted, 0.95)),
    min: round2(sorted[0] ?? 0),
    max: round2(sorted.at(-1) ?? 0),
  };
}

export async function postBenchRun(run: BenchRun): Promise<string> {
  const response = await fetch(`${benchServer}/results`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(run),
  });

  if (!response.ok) {
    throw new Error(`bench server rejected the run: HTTP ${response.status}`);
  }

  // SAFETY: bench/server.ts answers POST /results with { saved: <path> }.
  const body = (await response.json()) as { saved: string };
  return body.saved;
}

export function benchLog(line: string): void {
  // oxlint-disable-next-line no-console -- the native log is the only output when the bench server is down
  console.log(`[bench] ${line}`);

  fetch(`${benchServer}/log`, { method: 'POST', body: line }).catch(() => {
    /* The bench server is optional for logging. */
  });
}
