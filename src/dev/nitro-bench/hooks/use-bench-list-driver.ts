import {
  type RefObject,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import type { ChatListRef } from '@app/components/chat/components/ChatList';
import type { AnyChatMessageType } from '@app/types/chat/chatMessage';
import { benchProbe } from '@modules/bench-probe/src/BenchProbeModule';

import type { BenchListDriver, BenchUpdateTiming } from '../benchRunner';

interface BenchListState {
  data: AnyChatMessageType[];
  listKey: number;
}

interface PendingUpdate {
  startedAt: number;
  startedAtWall: number;
  marker: string;
  resolve: (timing: BenchUpdateTiming) => void;
}

/**
 * An empty window mounts no row, so nothing stamps the probe.
 */
const EMPTY_MARKER = 'empty';

/**
 * A row that never mounts (scrolled out of the window) never stamps, so the
 * wait gives up instead of hanging the run.
 */
const NATIVE_WAIT_TIMEOUT_MS = 3000;

const NO_STAMP = { mountMs: -1, presentMs: -1 };

const afterFrame = () =>
  new Promise<void>(resolve => requestAnimationFrame(() => resolve()));

async function waitForNativeMount(
  pending: PendingUpdate,
): Promise<Pick<BenchUpdateTiming, 'mountMs' | 'presentMs'>> {
  if (!benchProbe || pending.marker === EMPTY_MARKER) {
    return NO_STAMP;
  }

  const timeout = new Promise<null>(resolve =>
    setTimeout(() => resolve(null), NATIVE_WAIT_TIMEOUT_MS),
  );

  const stamp = await Promise.race([
    benchProbe.waitForMarker(pending.marker),
    timeout,
  ]);

  if (stamp === null) {
    return NO_STAMP;
  }

  return {
    mountMs: stamp.mountMs - pending.startedAtWall,
    presentMs: stamp.presentMs - pending.startedAtWall,
  };
}

/**
 * The layout effect runs once React has committed the list update, so it
 * marks the commit. The native probe marks when the main thread applied the
 * newest row's props and the display refresh after that.
 */
export function useBenchListDriver(listRef: RefObject<ChatListRef | null>) {
  const [state, setState] = useState<BenchListState>({ data: [], listKey: 0 });
  const pendingRef = useRef<PendingUpdate | null>(null);
  const mountedKeyRef = useRef(0);

  useLayoutEffect(() => {
    const pending = pendingRef.current;

    /**
     * A fresh list starts at the top. Opening a chat shows the newest row,
     * and the Nitro UI list anchors there, so a remount scrolls to the end.
     */
    if (mountedKeyRef.current !== state.listKey) {
      mountedKeyRef.current = state.listKey;
      listRef.current?.scrollToEnd({ animated: false });
    }

    if (!pending) {
      return;
    }

    pendingRef.current = null;
    const commitMs = performance.now() - pending.startedAt;

    void Promise.all([afterFrame(), waitForNativeMount(pending)]).then(
      ([, native]) => {
        pending.resolve({
          commitMs,
          frameMs: performance.now() - pending.startedAt,
          ...native,
        });
      },
    );
  }, [listRef, state]);

  const driver = useMemo<BenchListDriver<AnyChatMessageType>>(() => {
    const update = async (
      messages: AnyChatMessageType[],
      next: (current: BenchListState) => BenchListState,
    ): Promise<BenchUpdateTiming> => {
      const marker = messages.at(-1)?.message_id ?? EMPTY_MARKER;
      await benchProbe?.expect(marker);

      return new Promise(resolve => {
        pendingRef.current = {
          startedAt: performance.now(),
          startedAtWall: Date.now(),
          marker,
          resolve,
        };

        setState(next);
      });
    };

    return {
      setWindow: messages =>
        update(messages, current => ({
          data: messages,
          listKey: current.listKey,
        })),
      remount: messages =>
        update(messages, current => ({
          data: messages,
          listKey: current.listKey + 1,
        })),
      startNativeFrameProbe: () => benchProbe?.startFrameProbe(),
      stopNativeFrameProbe: async () =>
        (await benchProbe?.stopFrameProbe()) ?? [],
    };
  }, []);

  return { driver, ...state };
}
