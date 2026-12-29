import type { PreferenceOption } from '@app/constants/chat-preferences';
import type {
  ChatDelaySetting,
  ChatFontScale,
  ChatScrollbackLength,
  DeletedMessageStyle,
} from '@app/store/preference-store';
import type { ChatTimestampFormat } from '@app/types/chat/chatTimestampFormat';

export const FONT_SCALE_OPTIONS = [
  { label: 'Small', value: 'small' },
  { label: 'Default', value: 'default' },
  { label: 'Large', value: 'large' },
] as const satisfies readonly PreferenceOption<ChatFontScale>[];

export const TIMESTAMP_FORMAT_OPTIONS = [
  { label: '24-hour', value: '24h' },
  { label: '12-hour', value: '12h' },
] as const satisfies readonly PreferenceOption<ChatTimestampFormat>[];

export const DELETED_STYLE_OPTIONS = [
  { label: 'Notice', value: 'notice' },
  { label: 'Hide', value: 'hidden' },
] as const satisfies readonly PreferenceOption<DeletedMessageStyle>[];

export const SCROLLBACK_OPTIONS = [
  { label: '150', value: 150 },
  { label: '200', value: 200 },
  { label: '250', value: 250 },
] as const satisfies readonly PreferenceOption<ChatScrollbackLength>[];

export const CHAT_DELAY_OPTIONS = [
  { label: 'Auto', value: 'auto' },
  { label: 'Off', value: 'off' },
  { label: '2s', value: 2 },
  { label: '5s', value: 5 },
  { label: '8s', value: 8 },
  { label: '12s', value: 12 },
  { label: '15s', value: 15 },
] as const satisfies readonly PreferenceOption<ChatDelaySetting>[];

export const CHAT_PREFERENCE_SECTION_TITLES = {
  appearance: 'Appearance',
  messages: 'Messages',
  highlights: 'Highlights',
  moderation: 'Moderation',
  media: 'Media',
} as const;

export const CHAT_PREFERENCE_FOOTERS = {
  messages:
    'Recent messages load from recent-messages.robotty.de. Auto chat delay matches the measured stream latency. More scrollback uses more memory.',
  media: 'GIFs load from third-party sites.',
} as const;

export const CHAT_PREFERENCE_LABELS = {
  density: 'Density',
  fontScale: 'Text size',
  alternatingRows: 'Alternating rows',
  animate: 'Animate new messages',
  emojiSet: 'Emoji',
  recentMessages: 'Load recent messages',
  timestampFormat: 'Timestamp format',
  chatDelay: 'Chat delay',
  scrollback: 'Scrollback',
  highlightedPhrases: 'Highlighted phrases',
  mentionFeedback: 'Vibrate on mentions and highlights',
  deletedMessages: 'Deleted messages',
  keepHistoryOnClear: 'Keep messages when chat is cleared',
  disableEmoteAnimations: 'Disable emote animations',
  showChatGifs: 'Show GIFs',
} as const;

export const PROVIDER_PREFERENCE_SECTIONS = [
  { title: '7TV', emotes: 'show7TvEmotes', badges: 'show7tvBadges' },
  { title: 'BTTV', emotes: 'showBttvEmotes', badges: 'showBttvBadges' },
  { title: 'FFZ', emotes: 'showFFzEmotes', badges: 'showFFzBadges' },
  { title: 'Twitch', emotes: 'showTwitchEmotes', badges: 'showTwitchBadges' },
] as const;
