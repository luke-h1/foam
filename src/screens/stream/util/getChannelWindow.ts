import type { TwitchStream } from '@app/types/twitch/stream';

/**
 * Twitch accepts at most 100 ids in one `/users` request, and each tab holds an
 * avatar, so the bar takes the channels nearest to the open one.
 */
const MAX_CHANNELS = 40;

export function getChannelWindow(streams: TwitchStream[], login: string) {
  const index = streams.findIndex(stream => stream.user_login === login);
  const lastStart = Math.max(0, streams.length - MAX_CHANNELS);

  const start = Math.min(Math.max(0, index - MAX_CHANNELS / 2), lastStart);

  return streams.slice(start, start + MAX_CHANNELS);
}
