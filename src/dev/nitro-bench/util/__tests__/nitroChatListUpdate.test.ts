import { CHAT_BENCH_MESSAGES } from '@app/dev/nitro-bench/__fixtures__/chatBench.fixture';
import type { NitroChatRowFlags } from '@app/dev/nitro-bench/util/nitro-chat-row/toNitroChatRow';
import {
  EMPTY_NITRO_WINDOW,
  nextNitroWindow,
} from '@app/dev/nitro-bench/util/nitroChatListUpdate';
import type { NitroChatListUpdate } from '@modules/nitro-chat-list/src';

const FLAGS: NitroChatRowFlags = {
  fontScale: 'default',
  showAlternatingChatRows: false,
  showInlineReplyContext: true,
  showTimestamps: true,
};

const summarise = (update: NitroChatListUpdate) => ({
  seq: update.seq,
  reset: update.reset,
  trimFront: update.trimFront,
  ids: update.rows.map(row => row.id),
});

describe('nextNitroWindow', () => {
  const messages = CHAT_BENCH_MESSAGES.slice(0, 6);

  test('sends the whole window first', () => {
    const first = nextNitroWindow(
      EMPTY_NITRO_WINDOW,
      messages.slice(0, 3),
      FLAGS,
    );

    expect(summarise(first.update)).toEqual({
      seq: 1,
      reset: true,
      trimFront: 0,
      ids: ['bench-0', 'bench-1', 'bench-2'],
    });
  });

  test('sends only the appended rows and the trim count after that', () => {
    const first = nextNitroWindow(
      EMPTY_NITRO_WINDOW,
      messages.slice(0, 3),
      FLAGS,
    );
    const second = nextNitroWindow(first, messages.slice(2, 5), FLAGS);

    expect(summarise(second.update)).toEqual({
      seq: 2,
      reset: false,
      trimFront: 2,
      ids: ['bench-3', 'bench-4'],
    });
  });

  test('resets when the window does not continue', () => {
    const first = nextNitroWindow(
      EMPTY_NITRO_WINDOW,
      messages.slice(0, 3),
      FLAGS,
    );
    const second = nextNitroWindow(first, [messages[5]!, messages[1]!], FLAGS);

    expect(summarise(second.update)).toEqual({
      seq: 2,
      reset: true,
      trimFront: 0,
      ids: ['bench-5', 'bench-1'],
    });
  });
});

describe('toNitroChatRow over the bench fixture', () => {
  test('maps every message kind the fixture holds', () => {
    const window = nextNitroWindow(
      EMPTY_NITRO_WINDOW,
      CHAT_BENCH_MESSAGES,
      FLAGS,
    );
    const counts: Record<string, number> = {};

    for (const row of window.update.rows) {
      const key = `${row.bodyStyle}/${row.meta?.icon ?? '-'}`;
      counts[key] = (counts[key] ?? 0) + 1;
    }

    expect(counts).toEqual({
      'chat/-': 109,
      'chat/megaphone.fill': 2,
      'chat/sparkles': 5,
      'chat/text.bubble': 8,
      'moderated/-': 8,
      'notice/star.fill': 6,
      'raid/person.3.fill': 1,
      'system/-': 2,
    });
  });
});
