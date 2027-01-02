import type { TwitchStream } from '@app/types/twitch/stream';

/**
 * Twitch accepts at most 100 ids in one `/users` request, and each tab holds an
 * avatar, so the bar takes the channels nearest to the open one.
 */
const MAX_CHANNELS = 40;

export function getChannelWindow(streams: TwitchStream[], login: string) {
  // Twitch gives a restarted stream a new id, so two cached pages can hold one channel twice.
  const channels = [
    ...new Map(streams.map(stream => [stream.user_login, stream])).values(),
  ];

  const index = channels.findIndex(channel => channel.user_login === login);
  const isListed = index !== -1;
  const size = isListed ? MAX_CHANNELS : MAX_CHANNELS - 1;
  const lastStart = Math.max(0, channels.length - size);

  const start = Math.min(Math.max(0, index - MAX_CHANNELS / 2), lastStart);

  return channels.slice(start, start + size);
}
