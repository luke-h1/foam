import type { Preferences } from '@app/store/preference-store';

export interface PreferenceOption<Value> {
  label: string;
  value: Value;
}

interface MessageToggle {
  key: keyof Pick<
    Preferences,
    | 'chatTimestamps'
    | 'highlightOwnMentions'
    | 'showInlineReplyContext'
    | 'showUnreadJumpPill'
  >;
  label: string;
}

export const DENSITY_OPTIONS = [
  { label: 'Comfortable', value: 'comfortable' },
  { label: 'Compact', value: 'compact' },
] as const satisfies readonly PreferenceOption<Preferences['chatDensity']>[];

export const MESSAGE_TOGGLES = [
  { key: 'chatTimestamps', label: 'Timestamps' },
  { key: 'highlightOwnMentions', label: 'Highlight my mentions' },
  { key: 'showInlineReplyContext', label: 'Show replied-to message' },
  { key: 'showUnreadJumpPill', label: 'Jump to latest button' },
] as const satisfies readonly MessageToggle[];
