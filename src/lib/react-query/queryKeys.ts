import type { TwitchClipsRequestParams } from '@app/types/twitch/clip';
import type { TwitchVideosRequestParams } from '@app/types/twitch/video';

export const twitchKeys = {
  all: ['twitch'] as const,
  stream: (userLogin: string) =>
    [...twitchKeys.all, 'stream', userLogin] as const,
  user: (userId: string) => [...twitchKeys.all, 'user', userId] as const,
  usersByIds: (userIds: string[]) =>
    [...twitchKeys.all, 'usersByIds', userIds.join(',')] as const,
  category: (categoryId: string) =>
    [...twitchKeys.all, 'category', categoryId] as const,
  followedStreams: (userId: string) =>
    [...twitchKeys.all, 'followedStreams', userId] as const,
  followedChannels: (userId: string) =>
    [...twitchKeys.all, 'followedChannels', userId] as const,
  followedChannelProfileImages: (broadcasterIds: string[]) =>
    [
      ...twitchKeys.all,
      'followedChannelProfileImages',
      broadcasterIds.join(','),
    ] as const,
  topStreams: () => [...twitchKeys.all, 'topStreams'] as const,
  topCategories: () => [...twitchKeys.all, 'topCategories'] as const,
  streamsByCategory: (categoryId: string) =>
    [...twitchKeys.all, 'streamsByCategory', categoryId] as const,
  clips: () => [...twitchKeys.all, 'clips'] as const,
  clipsByIds: (ids: string[]) =>
    [...twitchKeys.clips(), 'byIds', ids.join(',')] as const,
  clip: (clipId: string) => [...twitchKeys.clips(), 'byId', clipId] as const,
  clipsInfinite: (params: Omit<TwitchClipsRequestParams, 'after'>) =>
    [
      ...twitchKeys.clips(),
      params.broadcasterId,
      params.startedAt,
      params.endedAt,
      params.first ?? 20,
    ] as const,
  videos: () => [...twitchKeys.all, 'videos'] as const,
  video: (id: string) => [...twitchKeys.videos(), 'byId', id] as const,
  videosInfinite: (params: Omit<TwitchVideosRequestParams, 'after'>) =>
    [
      ...twitchKeys.videos(),
      params.userId,
      params.type ?? 'archive',
      params.first ?? 20,
    ] as const,
  blockList: (broadcasterId: string) =>
    [...twitchKeys.all, 'blockList', broadcasterId] as const,
};

export const streamElementsKeys = {
  all: ['streamElements'] as const,
  chatStats: (channelName: string) =>
    [...streamElementsKeys.all, 'chatStats', channelName] as const,
};

export const emoteKeys = {
  all: ['emotes'] as const,
  sevenTvBadges: () => [...emoteKeys.all, 'sevenTvBadges'] as const,
  sevenTvEmote: (emoteId: string) =>
    [...emoteKeys.all, 'sevenTvEmote', emoteId] as const,
  channelResources: (channelId: string | undefined) =>
    [...emoteKeys.all, 'channelResources', channelId ?? ''] as const,
};

export const remoteConfigKeys = {
  all: ['remoteConfig'] as const,
};
