import { useMemo, useState } from 'react';

import type { TwitchStream } from '@app/types/twitch/stream';

import type { LiveChannel } from '../types';

/**
 * One entry per live channel. The open channel comes first if its list does not
 * hold it, and it stays there after the viewer moves to another channel.
 */
export function useLiveChannels(
  streams: TwitchStream[],
  current: LiveChannel,
): LiveChannel[] {
  const [unlisted, setUnlisted] = useState<LiveChannel | null>(null);

  const isListed = streams.some(stream => stream.user_login === current.login);

  const isUnlistedStale =
    unlisted?.login !== current.login ||
    unlisted.name !== current.name ||
    unlisted.avatarUrl !== current.avatarUrl ||
    unlisted.stream !== current.stream;

  if (!isListed && isUnlistedStale) {
    setUnlisted(current);
  }

  return useMemo(() => {
    const listed = streams.map(stream => ({
      avatarUrl: stream.profilePicture,
      login: stream.user_login,
      name: stream.user_name,
      stream,
    }));

    return unlisted ? [unlisted, ...listed] : listed;
  }, [streams, unlisted]);
}
