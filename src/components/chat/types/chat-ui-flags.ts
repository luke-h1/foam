import type { ChatFontScale, Preferences } from '@app/store/preference-store';

export type ChatPaneFlags = {
  canModerateChat: boolean;
  connected: boolean;
  shouldMaintainScrollAtEnd: boolean;
  showOnlyMentions: boolean;
};

export type ChatMessageDisplayFlags = {
  disableEmoteAnimations?: boolean;
  isAlternatingRow?: boolean;
  isChannelPointRedemption?: boolean;
  isAnnouncement?: boolean;
  isHighlightedMessage?: boolean;
  isSharedChatDuplicated?: boolean;
  isHighlightedMessageTarget?: boolean;
  isTwitchSystemNotice?: boolean;
  showInlineReplyContext?: boolean;
  showTimestamp?: boolean;
};

export type ChatModerationAccessFlags = {
  canModerateChat: boolean;
  canModerateUser?: boolean;
};

export type UserActionVisibilityFlags = {
  isHidden: boolean;
  isHighlighted: boolean;
};

export interface ChatRowDisplayFlags extends Pick<
  Preferences,
  | 'animate'
  | 'disableEmoteAnimations'
  | 'showAlternatingChatRows'
  | 'showInlineReplyContext'
> {
  fontScale?: ChatFontScale;
  showTimestamps: boolean;
}
