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

/**
 * How the row draws its body. `chat` is a user message, `system` a Twitch
 * system notice, `raid` the raid notice text, `notice` the user message under
 * a subscription notice and `moderated` a deleted or timed-out message.
 */
export type NitroChatBodyStyle =
  | 'chat'
  | 'system'
  | 'raid'
  | 'notice'
  | 'moderated';

/**
 * `meta` is a bold label, `reply` one truncated line of reply context and
 * `description` a subscription description after a bold lead.
 */
export type NitroChatMetaStyle = 'meta' | 'reply' | 'description';

export interface NitroChatMeta {
  style: NitroChatMetaStyle;
  /**
   * SF Symbol name.
   */
  icon: string;
  iconColor: string;
  label: string;
  labelColor: string;
  lead?: string;
  /**
   * Points between the meta line and the body.
   */
  spacing: number;
}

export interface NitroChatSurface {
  accent: string;
  alpha: number;
}

export interface NitroChatRow {
  id: string;
  timestamp?: string;
  badges: string[];
  username?: string;
  usernameColor: string;
  bodyStyle: NitroChatBodyStyle;
  tokens: NitroChatToken[];
  meta?: NitroChatMeta;
  surface?: NitroChatSurface;
  alternate: boolean;
}

/**
 * One change to the row window. `seq` goes up by one per update. A `reset`
 * update carries the whole window, oldest first. Any other update drops
 * `trimFront` rows from the front and appends `rows` at the end.
 */
export interface NitroChatListUpdate {
  seq: number;
  reset: boolean;
  trimFront: number;
  rows: NitroChatRow[];
}

export interface NitroChatListProps extends HybridViewProps {
  update: NitroChatListUpdate;
  /**
   * The id of the row the bench waits for. The view stamps the bench probe
   * once that row is laid out.
   */
  marker?: string;
  /**
   * Called with the last applied `seq` when an update skips a sequence
   * number. The next update must be a reset.
   */
  onResync?: (lastSeq: number) => void;
}

export interface NitroChatListMethods extends HybridViewMethods {}

export type NitroChatListView = HybridView<
  NitroChatListProps,
  NitroChatListMethods,
  { ios: 'swift' }
>;
