import {
  CHANNEL_SLICE_KEYS,
  type ChatResourceSliceKey,
  type ChatResourceSliceRecord,
  GLOBAL_SLICE_KEYS,
  mapSlices,
} from './chat-resource-slices';

export type ChatLoadingState =
  | 'IDLE'
  | 'RESTORING_FROM_CACHE'
  | 'RESTORED_FROM_CACHE'
  | 'LOADING'
  | 'COMPLETED'
  | 'ERROR';

export interface SubscriberChannelProfile {
  name: string;
  profileImageUrl: string;
}

export interface ChannelCacheType extends ChatResourceSliceRecord<
  ChatResourceSliceKey<'channel'>
> {
  lastUpdated: number;
  twitchSubscriberEmotesUserId?: string;
  twitchSubscriberChannelProfiles?: Record<string, SubscriberChannelProfile>;
  sevenTvEmoteSetId?: string;
  badgesLastUpdated?: number;
  sevenTvUpdatedAt?: number;
}

export interface GlobalCacheType extends ChatResourceSliceRecord<
  ChatResourceSliceKey<'global'>
> {
  lastUpdated: number;
}

/**
 * Factories, not shared constants: legend-state's hydration merge writes
 * through a shared object, so "clear cache" would return hydrated data.
 */
export const makeEmptyEmoteData = (): ChannelCacheType => ({
  ...mapSlices(CHANNEL_SLICE_KEYS, () => []),
  twitchSubscriberChannelProfiles: {},
  lastUpdated: 0,
  badgesLastUpdated: 0,
});

export const makeEmptyGlobalCacheData = (): GlobalCacheType => ({
  ...mapSlices(GLOBAL_SLICE_KEYS, () => []),
  lastUpdated: 0,
});
