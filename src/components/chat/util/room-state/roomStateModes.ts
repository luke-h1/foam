import type { RoomStateModeDefinition } from '@app/components/chat/util/room-state/types';

export const ROOM_STATE_MODES = {
  emote: {
    getStatus: state => ({ active: state.emoteOnly }),
    activeSummary: () => 'emote-only',
    enabledNotice: () => 'Emote-only mode on',
    disabledNotice: 'Emote-only mode off',
    noticeIds: ['emote_only_on', 'emote_only_off'],
  },
  subs: {
    getStatus: state => ({ active: state.subsOnly }),
    activeSummary: () => 'subscribers-only',
    enabledNotice: () => 'Subscribers-only mode on',
    disabledNotice: 'Subscribers-only mode off',
    noticeIds: ['subs_on', 'subs_off'],
  },
  unique: {
    getStatus: state => ({ active: state.r9k }),
    activeSummary: () => 'unique-chat',
    enabledNotice: () => 'Unique-chat mode on',
    disabledNotice: 'Unique-chat mode off',
    noticeIds: ['r9k_on', 'r9k_off'],
  },
  slow: {
    getStatus: state => ({
      active: state.slowSeconds > 0,
      value: state.slowSeconds > 0 ? state.slowSeconds : undefined,
    }),
    activeSummary: value => `slow mode (${value}s)`,
    enabledNotice: value => `Slow mode on (${value}s)`,
    disabledNotice: 'Slow mode off',
    noticeIds: ['slow_on', 'slow_off'],
  },
  followers: {
    getStatus: state => ({
      active: state.followersOnlyMinutes >= 0,
      value:
        state.followersOnlyMinutes > 0 ? state.followersOnlyMinutes : undefined,
    }),
    activeSummary: value =>
      value === undefined ? 'followers-only' : `followers-only (${value}m)`,
    enabledNotice: value =>
      value === undefined
        ? 'Followers-only mode on'
        : `Followers-only mode on (${value}m)`,
    disabledNotice: 'Followers-only mode off',
    noticeIds: ['followers_on', 'followers_on_zero', 'followers_off'],
  },
} satisfies Record<string, RoomStateModeDefinition>;

export type RoomStateModeKey = keyof typeof ROOM_STATE_MODES;
