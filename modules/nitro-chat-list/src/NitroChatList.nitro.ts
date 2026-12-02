import type {
  HybridView,
  HybridViewMethods,
  HybridViewProps,
} from 'react-native-nitro-modules';

export type NitroChatTokenKind = 'text' | 'mention' | 'link' | 'emote';

export interface NitroChatToken {
  kind: NitroChatTokenKind;
  text: string;
  url?: string;
  width?: number;
  height?: number;
  color?: string;
}

export interface NitroChatRow {
  id: string;
  timestamp?: string;
  badges: string[];
  username: string;
  usernameColor: string;
  tokens: NitroChatToken[];
}

export interface NitroChatListProps extends HybridViewProps {
  rows: NitroChatRow[];
  /**
   * The id of the row the bench waits for. The view stamps the bench probe
   * once that row is laid out.
   */
  marker?: string;
}

export interface NitroChatListMethods extends HybridViewMethods {}

export type NitroChatListView = HybridView<
  NitroChatListProps,
  NitroChatListMethods,
  { ios: 'swift' }
>;
