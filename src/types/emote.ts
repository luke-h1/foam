import type { StvUser } from '@app/types/seven-tv/users';

type SevenTvEmoteSetKind = 'GLOBAL' | 'NORMAL' | 'PERSONAL' | 'SPECIAL';

export interface SevenTvEmoteSetMetadata {
  setId: string;
  setName: string;
  capacity: number | null;
  ownerId: string | null;
  kind: SevenTvEmoteSetKind;
  updatedAt: string;
  totalCount: number;
}

export type ProviderId =
  | 'twitch'
  | '7tv'
  | 'bttv'
  | 'ffz'
  | 'chatterino'
  | 'streamelements';

export type EmoteProvider =
  | Exclude<ProviderId, 'chatterino' | 'streamelements'>
  | 'emoji';

export type EmoteImageScale = '1x' | '2x' | '3x' | '4x';
export type EmoteImageVariantKind = 'animated' | 'static';
export type EmoteImageVariantSet = Partial<Record<EmoteImageScale, string>>;

export type EmoteImageVariants = Partial<
  Record<EmoteImageVariantKind, EmoteImageVariantSet>
>;

interface SanitisedEmoteBase {
  id: string;
  name: string;
  url: string;
  static_url?: string;
  image_variants?: EmoteImageVariants;
  original_name: string;
  creator: string | null;
  emote_link: string;
  actor?: StvUser;
}

type SevenTvSite = '7TV Channel' | '7TV Global' | '7TV Personal';

export interface SevenTvSanitisedEmote extends SanitisedEmoteBase {
  provider: '7tv';
  site: SevenTvSite;
  frame_count: number;
  format: string;
  flags: number;
  aspect_ratio: number;
  zero_width: boolean;
  width: number;
  height: number;
  set_metadata: SevenTvEmoteSetMetadata;
}

interface OptionalMetadataEmote
  extends
    SanitisedEmoteBase,
    Partial<
      Pick<
        SevenTvSanitisedEmote,
        'aspect_ratio' | 'flags' | 'height' | 'width' | 'zero_width'
      >
    > {}

export interface BttvSanitisedEmote extends OptionalMetadataEmote {
  provider: 'bttv';
  site: 'BTTV' | 'Global BTTV';
}

export interface FfzSanitisedEmote extends OptionalMetadataEmote {
  provider: 'ffz';
  site: 'FFZ' | 'Global FFZ';
}

export interface TwitchSanitisedEmote extends OptionalMetadataEmote {
  provider: 'twitch';
  site: 'Twitch Channel' | 'Twitch Global' | 'Twitch Subscriber';
  owner_id?: string;
}

export interface EmojiSanitisedEmote extends OptionalMetadataEmote {
  provider: 'emoji';
  site: 'Emoji';
  emoji_hexcode?: string;
}

export type SanitisedEmote =
  | SevenTvSanitisedEmote
  | BttvSanitisedEmote
  | FfzSanitisedEmote
  | TwitchSanitisedEmote
  | EmojiSanitisedEmote;

export type EmoteSite = SanitisedEmote['site'];
