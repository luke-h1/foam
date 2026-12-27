import type { SFSymbol } from 'sf-symbols-typescript';

import type { AndroidSymbol } from '@app/components/ui/icon/Icon';
import type { SanitisedEmote } from '@app/types/emote';
import type { SanitisedBadgeSet } from '@app/types/twitch/badge';

type ProviderPreviewKey =
  | 'show7TvEmotes'
  | 'show7tvBadges'
  | 'showBttvEmotes'
  | 'showBttvBadges'
  | 'showFFzEmotes'
  | 'showFFzBadges'
  | 'showTwitchEmotes'
  | 'showTwitchBadges';

export type PreviewProvider = '7tv' | 'bttv' | 'ffz' | 'twitch';

export interface ProviderPreviewFixtures {
  badges: SanitisedBadgeSet[];
  emotes: SanitisedEmote[];
}

export type ProviderPreviewVariant = keyof ProviderPreviewFixtures;

export interface PreferenceRowCopy {
  title: string;
  subtitle?: string;
  icon: SFSymbol;
  androidIcon?: AndroidSymbol;
}

interface ProviderToggle {
  key: ProviderPreviewKey;
  subtitle: string;
}

export interface ProviderPreferenceSection {
  title: string;
  provider: PreviewProvider;
  emotes: ProviderToggle;
  badges: ProviderToggle;
}
