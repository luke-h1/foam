import { useState } from 'react';

import { type QueryClient, useQueryClient } from '@tanstack/react-query';

import { useAuthContext } from '@app/context/AuthContext';
import { useStreamProfilePictures } from '@app/hooks/queries/use-stream-profile-pictures';
import {
  followedStreamsQueryOptions,
  streamsByCategoryInfiniteQueryOptions,
  topStreamsInfiniteQueryOptions,
} from '@app/lib/react-query/queries/twitch';
import type { TwitchStream } from '@app/types/twitch/stream';
import { flattenInfiniteQueryPages } from '@app/utils/pagination/flattenInfiniteQueryPages';

import { getChannelWindow } from '../util/getChannelWindow';

interface ReadCachedStreamsOptions {
  from: string | undefined;
  queryClient: QueryClient;
  userId: string | undefined;
}

function readCachedStreams({
  from,
  queryClient,
  userId,
}: ReadCachedStreamsOptions): TwitchStream[] {
  const followed =
    !from && userId
      ? queryClient.getQueryData(followedStreamsQueryOptions(userId).queryKey)
      : undefined;

  if (followed && followed.length > 0) {
    return followed;
  }

  const { queryKey } =
    from && from !== 'top'
      ? streamsByCategoryInfiniteQueryOptions(from)
      : topStreamsInfiniteQueryOptions();

  return flattenInfiniteQueryPages(queryClient.getQueryData(queryKey)?.pages);
}

/**
 * The live channels of the list the viewer came from. `from` is `top` or a
 * category id. Without it this is the followed list, or the top list if that is
 * empty. The order is fixed when the screen opens, so a background refetch never
 * moves a tab under a finger.
 */
export function useLiveChannelStreams(from: string | undefined, login: string) {
  const queryClient = useQueryClient();
  const { user } = useAuthContext();

  const [streams] = useState(() =>
    getChannelWindow(
      readCachedStreams({ from, queryClient, userId: user?.id }),
      login,
    ),
  );

  return useStreamProfilePictures(streams, true);
}
