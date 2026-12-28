import { Platform } from 'react-native';

import { type Href, router } from 'expo-router';
import type { SFSymbol } from 'sf-symbols-typescript';

import type { Preferences } from '@app/store/preference-store';
import type { UserInfoResponse } from '@app/types/twitch/user';
import { openLinkInBrowser } from '@app/utils/browser/openLinkInBrowser';
import { isDevToolsEnabled } from '@app/utils/dev-tools/isDevToolsEnabled';
import BackgroundAudio from '@modules/background-audio/src/BackgroundAudioModule';

export interface SettingsMenuRow {
  label: string;
  icon: SFSymbol;
  onPress: () => void;
  opensPage: boolean;
}

function pushRow(label: string, icon: SFSymbol, href: Href): SettingsMenuRow {
  return { label, icon, onPress: () => router.push(href), opensPage: true };
}

const CHAT_MENU_ROWS: SettingsMenuRow[] = [
  pushRow(
    'Chat',
    'bubble.left.and.bubble.right',
    '/tabs/settings/chat-preferences',
  ),
  pushRow('Blocked terms', 'nosign', '/tabs/settings/blocked-terms'),
  pushRow('Saved phrases', 'text.bubble', '/tabs/settings/saved-phrases'),
  pushRow(
    'Emotes and badges',
    'square.grid.2x2',
    '/tabs/settings/emotes-and-badges',
  ),
];

const APP_MENU_ROWS: SettingsMenuRow[] = [
  ...(BackgroundAudio.isAvailable
    ? [pushRow('Audio', 'speaker.wave.2', '/tabs/settings/audio')]
    : []),
  pushRow(
    'Haptics and privacy',
    'hand.raised',
    '/tabs/settings/haptics-and-privacy',
  ),
  pushRow('Storage', 'externaldrive', '/tabs/settings/cache'),
];

const HELP_MENU_ROWS: SettingsMenuRow[] = [
  pushRow('About Foam', 'info.circle', '/tabs/settings/about'),
  {
    label: 'FAQ',
    icon: 'questionmark.circle',
    onPress: () => openLinkInBrowser('https://foam-app.com/faq'),
    opensPage: true,
  },
  {
    label: 'Send feedback',
    icon: 'paperplane',
    onPress: () => router.push('/feedback'),
    opensPage: true,
  },
];

export const PROFILE_ROW: SettingsMenuRow = pushRow(
  'Profile',
  'person.crop.circle',
  '/tabs/settings/profile',
);

export const SIGNED_IN_MENU_ROWS: SettingsMenuRow[] = [
  pushRow('My clips', 'scissors', '/tabs/settings/my-clips'),
];

export const SIGN_IN_ROW: SettingsMenuRow = {
  label: 'Sign in with Twitch',
  icon: 'person.crop.circle',
  onPress: () => router.push('/auth-sheet'),
  opensPage: false,
};

const DEVELOPER_MENU_ROWS: SettingsMenuRow[] = [
  pushRow('Dev tools', 'hammer', '/tabs/settings/dev-tools'),
];

interface GetUpdateMenuRowsOptions {
  canSeeUpdateAppButton: boolean;
  bundleButtonEnabled: boolean;
  openStore: () => void;
  updateBundle: () => void;
}

export function getUpdateMenuRows({
  canSeeUpdateAppButton,
  bundleButtonEnabled,
  openStore,
  updateBundle,
}: GetUpdateMenuRowsOptions): SettingsMenuRow[] {
  const showsBundleRow = Platform.OS !== 'ios' || bundleButtonEnabled;

  return [
    ...(canSeeUpdateAppButton
      ? [
          {
            label: 'Update app',
            icon: 'arrow.down.app',
            onPress: openStore,
            opensPage: false,
          } satisfies SettingsMenuRow,
        ]
      : []),
    ...(showsBundleRow
      ? [
          {
            label: 'Update bundle',
            icon: 'arrow.triangle.2.circlepath',
            onPress: updateBundle,
            opensPage: false,
          } satisfies SettingsMenuRow,
        ]
      : []),
  ];
}

export interface SettingsIndexListProps {
  user: UserInfoResponse | undefined;
  sections: SettingsMenuRow[][];
}

interface GetSettingsMenuSectionsOptions {
  updateRows: SettingsMenuRow[];
  shouldShowDevTools: boolean;
}

export function getSettingsMenuSections({
  updateRows,
  shouldShowDevTools,
}: GetSettingsMenuSectionsOptions): SettingsMenuRow[][] {
  return [
    CHAT_MENU_ROWS,
    APP_MENU_ROWS,
    updateRows,
    HELP_MENU_ROWS,
    shouldShowDevTools ? DEVELOPER_MENU_ROWS : [],
  ].filter(rows => rows.length > 0);
}

export const DEVTOOLS_DIAGNOSTICS_ROUTES: SettingsMenuRow[] = [
  pushRow('Diagnostics', 'stethoscope', '/tabs/settings/diagnostics'),
  pushRow('Remote config', 'cloud', '/tabs/settings/remote-config'),
];

export const DEVTOOLS_ROUTES: SettingsMenuRow[] = [
  pushRow('Debug', 'ladybug', '/tabs/settings/debug'),
  pushRow('Cached images', 'photo.stack', '/tabs/settings/cached-images'),
  pushRow('Changelog', 'list.bullet.rectangle', '/dev-tools/changelog'),
  pushRow('Sentry test', 'exclamationmark.triangle', '/dev-tools/sentry-demo'),
  pushRow('Image benchmark', 'speedometer', '/dev-tools/image-benchmark'),
  pushRow('Chat burst test', 'bolt.horizontal', '/dev-tools/chat-perf'),
  pushRow('Environment variables', 'doc.text', '/dev-tools/env-vars'),
  pushRow('Synced emotes', 'metronome', '/dev-tools/synced-emotes'),
  pushRow(
    'Channel surfing',
    'antenna.radiowaves.left.and.right',
    '/tabs/settings/channel-surfing',
  ),
  ...(isDevToolsEnabled
    ? [pushRow('Storybook', 'book.closed', '/tabs/settings/storybook')]
    : []),
];

export type DevtoolsToggleKey = keyof Pick<
  Preferences,
  | 'disableStream'
  | 'disableChat'
  | 'sharedChatEnabled'
  | 'enhancedVideoStability'
  | 'chatDebugTools'
>;

interface DevtoolsToggle {
  key: DevtoolsToggleKey;
  label: string;
}

interface DevtoolsToggleSection {
  title: string;
  toggles: DevtoolsToggle[];
}

export const DEVTOOLS_TOGGLE_SECTIONS: DevtoolsToggleSection[] = [
  {
    title: 'Stream',
    toggles: [
      {
        key: 'disableStream',
        label: 'Disable stream',
      },
      {
        key: 'disableChat',
        label: 'Disable chat',
      },
    ],
  },
  {
    title: 'Feature flags',
    toggles: [
      {
        key: 'sharedChatEnabled',
        label: 'Shared chat',
      },
      {
        key: 'enhancedVideoStability',
        label: 'Enhanced video stability',
      },
      ...(isDevToolsEnabled
        ? [
            {
              key: 'chatDebugTools',
              label: 'Chat debug tools',
            } satisfies DevtoolsToggle,
          ]
        : []),
    ],
  },
];
