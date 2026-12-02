import {
  type BenchChatMessage,
  benchLog,
  type BenchScenarioResult,
  type FrameProbeSummary,
  summarise,
  WINDOW_SIZE,
} from './benchProtocol';
import { startFrameProbe, summariseFrameIntervals } from './frameProbe';

export interface BenchUpdateTiming {
  /**
   * Milliseconds from the data change until React committed the update, on
   * the JavaScript thread.
   */
  commitMs: number;
  /**
   * Milliseconds from the data change until the first JavaScript animation
   * frame after the commit.
   */
  frameMs: number;
  /**
   * Milliseconds from the data change until the main thread applied the
   * newest row's native props. A native marker view in the row stamps it.
   */
  mountMs: number;
  /**
   * Milliseconds from the data change until the first display refresh after
   * that native mount. This is the comparable "update to presented frame"
   * number on both hosts.
   */
  presentMs: number;
}

export interface BenchListDriver<TMessage extends BenchChatMessage> {
  /**
   * Replace the visible window in one update.
   */
  setWindow: (messages: TMessage[]) => Promise<BenchUpdateTiming>;
  /**
   * Tear the list down and mount a fresh one with these messages, in one
   * update.
   */
  remount: (messages: TMessage[]) => Promise<BenchUpdateTiming>;
  /**
   * Start a CADisplayLink on the main thread.
   */
  startNativeFrameProbe: () => Promise<void> | void;
  /**
   * Stop it and return the intervals between its ticks, in milliseconds.
   */
  stopNativeFrameProbe: () => Promise<number[]> | number[];
}

export interface RunBenchOptions<TMessage extends BenchChatMessage> {
  driver: BenchListDriver<TMessage>;
  fixture: TMessage[];
  onProgress: (status: string) => void;
}

const STREAM_TICK_MS = 100;
const STREAM_DURATION_MS = 10_000;

const sleep = (ms: number) =>
  new Promise<void>(resolve => setTimeout(() => resolve(), ms));

class MessageWindow<TMessage extends BenchChatMessage> {
  private seq = 0;
  private window: TMessage[] = [];
  private readonly fixture: TMessage[];

  constructor(fixture: TMessage[]) {
    this.fixture = fixture;
  }

  get current(): TMessage[] {
    return this.window;
  }

  private next(): TMessage {
    const base = this.fixture[this.seq % this.fixture.length]!;
    const seq = this.seq;
    this.seq += 1;

    return {
      ...base,
      id: `${base.message_id}-${seq}_n${seq}`,
      message_id: `${base.message_id}-${seq}`,
      message_nonce: `n${seq}`,
      seq,
    };
  }

  fill(count: number): TMessage[] {
    const messages: TMessage[] = [];

    for (let i = 0; i < count; i += 1) {
      messages.push(this.next());
    }

    this.window = messages;
    return messages;
  }

  slide(count: number): TMessage[] {
    const appended = [...this.window];

    for (let i = 0; i < count; i += 1) {
      appended.push(this.next());
    }

    this.window =
      appended.length > WINDOW_SIZE
        ? appended.slice(appended.length - WINDOW_SIZE)
        : appended;

    return this.window;
  }
}

interface ScenarioAccumulator {
  commit: number[];
  frame: number[];
  mount: number[];
  present: number[];
  startedAt: number;
}

function startScenario(): ScenarioAccumulator {
  return {
    commit: [],
    frame: [],
    mount: [],
    present: [],
    startedAt: performance.now(),
  };
}

function record(
  accumulator: ScenarioAccumulator,
  timing: BenchUpdateTiming,
): void {
  accumulator.commit.push(timing.commitMs);
  accumulator.frame.push(timing.frameMs);
  accumulator.mount.push(timing.mountMs);
  accumulator.present.push(timing.presentMs);
}

function finishScenario(
  scenario: string,
  accumulator: ScenarioAccumulator,
  extra: {
    frames?: FrameProbeSummary;
    nativeFrames?: FrameProbeSummary;
    messagesPerSecond?: number;
  } = {},
): BenchScenarioResult {
  const result: BenchScenarioResult = {
    scenario,
    updates: accumulator.present.length,
    commitMs: summarise(accumulator.commit),
    frameMs: summarise(accumulator.frame),
    mountMs: summarise(accumulator.mount),
    presentMs: summarise(accumulator.present),
    durationMs: Math.round(performance.now() - accumulator.startedAt),
    ...extra,
  };

  benchLog(
    `${scenario}: updates=${result.updates} present median=${result.presentMs.median}ms p95=${result.presentMs.p95}ms` +
      (extra.nativeFrames
        ? ` native fps=${extra.nativeFrames.fps} long=${extra.nativeFrames.longFrames}`
        : ''),
  );

  return result;
}

async function warmUp<TMessage extends BenchChatMessage>(
  options: RunBenchOptions<TMessage>,
  window: MessageWindow<TMessage>,
): Promise<void> {
  options.onProgress('warm up');
  await options.driver.remount(window.fill(WINDOW_SIZE));
  await sleep(2500);

  const steps = Math.ceil(options.fixture.length / 10) + 2;

  for (let i = 0; i < steps; i += 1) {
    // oxlint-disable-next-line react-doctor/async-await-in-loop -- each update is measured on its own
    await options.driver.setWindow(window.slide(10));
    await sleep(120);
  }

  await sleep(1500);
}

async function mountScenario<TMessage extends BenchChatMessage>(
  options: RunBenchOptions<TMessage>,
  window: MessageWindow<TMessage>,
): Promise<BenchScenarioResult> {
  options.onProgress('mount 150 rows');
  const accumulator = startScenario();

  for (let i = 0; i < 5; i += 1) {
    // oxlint-disable-next-line react-doctor/async-await-in-loop -- each update is measured on its own
    await options.driver.remount([]);
    await sleep(400);
    record(accumulator, await options.driver.remount(window.fill(WINDOW_SIZE)));
    await sleep(600);
  }

  return finishScenario('mount-150', accumulator);
}

async function slideScenario<TMessage extends BenchChatMessage>(
  options: RunBenchOptions<TMessage>,
  window: MessageWindow<TMessage>,
  scenario: string,
  count: number,
  repetitions: number,
  gapMs: number,
): Promise<BenchScenarioResult> {
  options.onProgress(scenario);
  const accumulator = startScenario();

  for (let i = 0; i < repetitions; i += 1) {
    // oxlint-disable-next-line react-doctor/async-await-in-loop -- each update is measured on its own
    record(accumulator, await options.driver.setWindow(window.slide(count)));
    await sleep(gapMs);
  }

  return finishScenario(scenario, accumulator);
}

async function streamScenario<TMessage extends BenchChatMessage>(
  options: RunBenchOptions<TMessage>,
  window: MessageWindow<TMessage>,
  scenario: string,
  perSecond: number,
  burst: { everyMs: number; size: number } | null,
): Promise<BenchScenarioResult> {
  options.onProgress(scenario);
  const accumulator = startScenario();
  await options.driver.startNativeFrameProbe();
  const probe = startFrameProbe();
  const startedAt = performance.now();
  let sent = 0;

  /**
   * Messages are due by wall clock, so a host that renders slowly gets
   * bigger batches instead of fewer messages. Both hosts deliver the same
   * total, which is what a chat flush cadence does under load.
   */
  const dueBy = (elapsedMs: number) => {
    const steady = Math.floor((elapsedMs / 1000) * perSecond);
    const bursts =
      burst === null ? 0 : Math.floor(elapsedMs / burst.everyMs) * burst.size;

    return steady + bursts;
  };

  while (performance.now() - startedAt < STREAM_DURATION_MS) {
    const elapsed = performance.now() - startedAt;
    const count = dueBy(elapsed) - sent;

    if (count > 0) {
      // oxlint-disable-next-line react-doctor/async-await-in-loop -- each update is measured on its own
      record(accumulator, await options.driver.setWindow(window.slide(count)));
      sent += count;
    }

    const sinceTick = (performance.now() - startedAt) % STREAM_TICK_MS;
    // oxlint-disable-next-line react-doctor/async-await-in-loop -- the cadence is sequential by design
    await sleep(Math.max(1, STREAM_TICK_MS - sinceTick));
  }

  const frames = probe.stop();
  const durationMs = performance.now() - startedAt;
  const nativeFrames = summariseFrameIntervals(
    await options.driver.stopNativeFrameProbe(),
    durationMs,
  );

  return finishScenario(scenario, accumulator, {
    frames,
    nativeFrames,
    messagesPerSecond: Math.round((sent * 1000) / durationMs),
  });
}

/**
 * The same scenario list on both hosts. The window stays at WINDOW_SIZE rows,
 * which is Foam's committed chat window, and new rows always enter at the end.
 */
export async function runBenchScenarios<TMessage extends BenchChatMessage>(
  options: RunBenchOptions<TMessage>,
): Promise<BenchScenarioResult[]> {
  const window = new MessageWindow(options.fixture);

  await warmUp(options, window);

  const results: BenchScenarioResult[] = [];

  results.push(await mountScenario(options, window));
  results.push(await slideScenario(options, window, 'append-1', 1, 40, 60));
  results.push(await slideScenario(options, window, 'burst-20', 20, 15, 200));
  results.push(await streamScenario(options, window, 'stream-60', 60, null));
  await sleep(1500);
  results.push(
    await streamScenario(options, window, 'raid-120-plus-80-burst', 120, {
      everyMs: 1000,
      size: 80,
    }),
  );

  options.onProgress('done');
  return results;
}
