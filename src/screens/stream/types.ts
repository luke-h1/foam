import type { StreamElementsChatStats } from '@app/types/streamelements/stats';
import type { TwitchClip } from '@app/types/twitch/clip';
import type { TwitchStream } from '@app/types/twitch/stream';
import type { TwitchVideo } from '@app/types/twitch/video';

export type FullscreenChatMode = 'sidebar' | 'overlay';

export type ProfileTab = 'vods' | 'clips';

export type ProfileListItem =
  | { kind: 'chatStats'; stats: StreamElementsChatStats }
  | { kind: 'clip'; clip: TwitchClip }
  | { kind: 'vod'; vod: TwitchVideo };

export interface LiveChannel {
  avatarUrl: string | undefined;
  login: string;
  name: string;
  stream: TwitchStream | undefined;
}
