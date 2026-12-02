import type { AnyChatMessageType } from '@app/types/chat/chatMessage';
import type { NitroChatListUpdate } from '@modules/nitro-chat-list/src';

import {
  type NitroChatRowFlags,
  toNitroChatRow,
} from './nitro-chat-row/toNitroChatRow';

export interface NitroWindowState {
  data: AnyChatMessageType[];
  update: NitroChatListUpdate;
}

export const EMPTY_NITRO_WINDOW: NitroWindowState = {
  data: [],
  update: { seq: 0, reset: true, trimFront: 0, rows: [] },
};

interface WindowDelta {
  trimFront: number;
  appended: AnyChatMessageType[];
}

/**
 * A chat window drops rows at the front and adds rows at the end. Any other
 * change has no delta, and the list gets the whole window.
 */
function diffWindow(
  previous: AnyChatMessageType[],
  next: AnyChatMessageType[],
): WindowDelta | null {
  if (previous.length === 0) {
    return null;
  }

  if (next.length === 0) {
    return { trimFront: previous.length, appended: [] };
  }

  const trimFront = previous.indexOf(next[0]!);
  const kept = previous.length - trimFront;

  if (trimFront < 0 || kept > next.length) {
    return null;
  }

  for (let i = 0; i < kept; i += 1) {
    if (previous[trimFront + i] !== next[i]) {
      return null;
    }
  }

  return { trimFront, appended: next.slice(kept) };
}

export function resetNitroWindow(
  data: AnyChatMessageType[],
  seq: number,
  flags: NitroChatRowFlags,
): NitroWindowState {
  return {
    data,
    update: {
      seq,
      reset: true,
      trimFront: 0,
      rows: data.map(message => toNitroChatRow(message, flags)),
    },
  };
}

/**
 * The next update for the native list: only the appended rows and the
 * number of rows to drop, with a sequence number one above the last.
 */
export function nextNitroWindow(
  previous: NitroWindowState,
  data: AnyChatMessageType[],
  flags: NitroChatRowFlags,
): NitroWindowState {
  const seq = previous.update.seq + 1;
  const delta = diffWindow(previous.data, data);

  if (!delta) {
    return resetNitroWindow(data, seq, flags);
  }

  return {
    data,
    update: {
      seq,
      reset: false,
      trimFront: delta.trimFront,
      rows: delta.appended.map(message => toNitroChatRow(message, flags)),
    },
  };
}
