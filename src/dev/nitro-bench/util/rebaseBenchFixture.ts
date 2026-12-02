import { DEFAULT_BENCH_SERVER } from '@app/dev/nitro-bench/benchProtocol';
import type { AnyChatMessageType } from '@app/types/chat/chatMessage';

export function rebaseBenchFixture(
  messages: AnyChatMessageType[],
  server: string,
): AnyChatMessageType[] {
  if (server === DEFAULT_BENCH_SERVER) {
    return messages;
  }

  const json = JSON.stringify(messages).replaceAll(
    DEFAULT_BENCH_SERVER,
    server,
  );

  // SAFETY: the fixture is plain JSON data and only its URL strings change.
  return JSON.parse(json) as AnyChatMessageType[];
}
