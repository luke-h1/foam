import { getChatScale } from '@app/components/chat/components/chat-message/util/chatScale';
import { parseMessageText } from '@app/components/chat/components/chat-message/util/parseMessageText';
import type { ChatRowDisplayFlags } from '@app/components/chat/types/chat-ui-flags';
import { getAnnouncementColorParam } from '@app/components/chat/util/chat-row/getAnnouncementColorParam';
import { getChatBodyPresentation } from '@app/components/chat/util/chat-row/getChatBodyPresentation';
import { getReplyFlags } from '@app/components/chat/util/chat-row/getReplyFlags';
import { CHAT_NOTICE_ACCENTS } from '@app/components/chat/util/chatNoticeAccents';
import { getAnnouncementAccentColor } from '@app/components/chat/util/getAnnouncementAccentColor';
import { getUserMessageColor } from '@app/store/chat/actions/message-color-index';
import type { AnyChatMessageType } from '@app/types/chat/chatMessage';
import { channelPointsRewardTitleFromUserstate } from '@app/utils/chat/channel-points-reward-title/channelPointsRewardTitleFromUserstate';
import { normaliseChatUsername } from '@app/utils/chat/chat-usernames/normaliseChatUsername';
import { deriveChatBody } from '@app/utils/chat/derive-chat-body/deriveChatBody';
import { resolveCachedSenderColor } from '@app/utils/chat/resolve-cached-sender-color/resolveCachedSenderColor';
import { isSubscriptionNoticeToken } from '@app/utils/chat/subscription-notice-token-types';
import { normalizeSevenTvBadge } from '@app/utils/seven-tv/cosmetics/normalizeSevenTvBadge';
import type {
  NitroChatMeta,
  NitroChatRow,
  NitroChatSurface,
} from '@modules/nitro-chat-list/src';

import { describeSubscription } from './describeSubscription';
import { toNitroChatTokens } from './toNitroChatTokens';

export type NitroChatRowFlags = Pick<
  ChatRowDisplayFlags,
  | 'fontScale'
  | 'showAlternatingChatRows'
  | 'showInlineReplyContext'
  | 'showTimestamps'
>;

const MUTED = '#ADADB8';

type ChatScale = ReturnType<typeof getChatScale>;

type BodyPresentation = ReturnType<typeof getChatBodyPresentation>;

function noticeSurface(accent: string): NitroChatSurface {
  return { accent, alpha: 0.06 };
}

function metaLine(
  icon: string,
  label: string,
  color: string,
  spacing: number,
): NitroChatMeta {
  return {
    style: 'meta',
    icon,
    iconColor: color,
    label,
    labelColor: color,
    spacing,
  };
}

function getBadgeUrls(message: AnyChatMessageType): string[] {
  const urls: string[] = [];

  for (const badge of message.badges) {
    const url = normalizeSevenTvBadge(badge).url?.trim();

    if (url) {
      urls.push(url);
    }
  }

  return urls;
}

function getUsernameColor(message: AnyChatMessageType): string {
  const cachedSenderColor =
    message.cachedSenderColor ??
    resolveCachedSenderColor(message, getUserMessageColor);

  return (
    resolveCachedSenderColor({
      cachedSenderColor,
      sender: message.userstate.username ?? '',
      userstate: { color: message.userstate.color },
    }) ?? MUTED
  );
}

function getPresentation(message: AnyChatMessageType): BodyPresentation {
  const { variant } = deriveChatBody(message.message, {
    isAnnouncement: message.isAnnouncement,
    isTwitchSystemNotice: message.isTwitchSystemNotice,
    sender: message.sender,
  });

  const noticeTags = message.notice_tags;

  return getChatBodyPresentation({
    customHighlights: undefined,
    detectedBodyVariant: variant,
    isChannelPointRedemption: Boolean(message.isChannelPointRedemption),
    isHighlightedMessage: Boolean(message.isHighlightedMessage),
    isModerated: Boolean(message.moderationNotice),
    message: message.message,
    noticeMsgId:
      noticeTags && 'msg-id' in noticeTags ? noticeTags['msg-id'] : undefined,
    userstate: message.userstate,
  });
}

function replyMeta(
  parentDisplayName: string,
  replyBody: string,
  scale: ChatScale,
): NitroChatMeta {
  const prefix = `Replying to @${parentDisplayName}`;
  const body = parseMessageText(replyBody).map(token =>
    token.type === 'text' ? token.content : '',
  );

  return {
    style: 'reply',
    icon: 'text.bubble',
    iconColor: MUTED,
    label: body.length > 0 ? `${prefix}: ${body.join('')}` : prefix,
    labelColor: MUTED,
    spacing: scale.gap,
  };
}

function rewardMeta(
  message: AnyChatMessageType,
  scale: ChatScale,
): NitroChatMeta {
  const title =
    channelPointsRewardTitleFromUserstate(message.userstate) ??
    'Channel Points reward';

  if (message.isHighlightedMessage) {
    return metaLine(
      'sparkles',
      title,
      CHAT_NOTICE_ACCENTS.highlight,
      scale.gap,
    );
  }

  return metaLine(
    'gift.fill',
    `${message.userstate.username ?? ''} redeemed ${title}`,
    CHAT_NOTICE_ACCENTS.channelPoints,
    scale.gap,
  );
}

/**
 * `ChatRowMetaHeader` first, then `ChannelPointsRewardMetaRow`. The native
 * row draws one meta line, and the bench fixture never needs both.
 */
function userChatMeta(
  message: AnyChatMessageType,
  presentation: BodyPresentation,
  replyFlags: ReturnType<typeof getReplyFlags>,
  scale: ChatScale,
): NitroChatMeta | undefined {
  if (replyFlags.shouldRenderInlineReply && message.parentDisplayName) {
    return replyMeta(message.parentDisplayName, message.replyBody, scale);
  }

  if (replyFlags.isFirstMessage) {
    return metaLine(
      'sparkles',
      'First message',
      CHAT_NOTICE_ACCENTS.firstMessage,
      scale.gap,
    );
  }

  if (replyFlags.isReturningChatter) {
    return metaLine(
      'arrow.uturn.left',
      'Returning chatter',
      CHAT_NOTICE_ACCENTS.returningChatter,
      scale.gap,
    );
  }

  return presentation.showChannelPointsRewardChrome
    ? rewardMeta(message, scale)
    : undefined;
}

/**
 * The same order as `buildVariantStyle`: a later surface wins.
 */
function userChatSurface(
  message: AnyChatMessageType,
  replyFlags: ReturnType<typeof getReplyFlags>,
): NitroChatSurface | undefined {
  const candidates: (string | false)[] = [
    replyFlags.isFirstMessage && CHAT_NOTICE_ACCENTS.firstMessage,
    replyFlags.isReturningChatter && CHAT_NOTICE_ACCENTS.returningChatter,
    Boolean(message.isHighlightedMessage) && CHAT_NOTICE_ACCENTS.highlight,
    Boolean(
      message.isChannelPointRedemption && !message.isHighlightedMessage,
    ) && CHAT_NOTICE_ACCENTS.channelPoints,
  ];

  const accent = candidates.reduce<string | false>(
    (winner, candidate) => candidate || winner,
    false,
  );

  return accent ? noticeSurface(accent) : undefined;
}

function userChatRow(
  message: AnyChatMessageType,
  presentation: BodyPresentation,
  flags: NitroChatRowFlags,
  scale: ChatScale,
): Omit<NitroChatRow, 'id' | 'alternate'> {
  const replyFlags = getReplyFlags({
    normalisedCurrentUsername: '',
    onReplyContextPress: undefined,
    parentDisplayName: message.parentDisplayName,
    replyParentLogin: message.replyParentLogin,
    showInlineReplyContext: flags.showInlineReplyContext,
    userstate: message.userstate,
  });

  const replyTarget = replyFlags.shouldRenderInlineReply
    ? normaliseChatUsername(message.parentDisplayName)
    : undefined;

  return {
    timestamp: flags.showTimestamps ? message.timestamp : undefined,
    badges: getBadgeUrls(message),
    username: message.userstate.username,
    usernameColor: getUsernameColor(message),
    bodyStyle: message.moderationNotice ? 'moderated' : 'chat',
    tokens: toNitroChatTokens(message.message, replyTarget),
    meta: userChatMeta(message, presentation, replyFlags, scale),
    surface: userChatSurface(message, replyFlags),
  };
}

function announcementRow(
  message: AnyChatMessageType,
  flags: NitroChatRowFlags,
  scale: ChatScale,
): Omit<NitroChatRow, 'id' | 'alternate'> {
  const accent = getAnnouncementAccentColor(
    getAnnouncementColorParam(message.notice_tags),
  );

  return {
    timestamp: flags.showTimestamps ? message.timestamp : undefined,
    badges: getBadgeUrls(message),
    username: message.userstate.username,
    usernameColor: getUsernameColor(message),
    bodyStyle: 'chat',
    tokens: toNitroChatTokens(message.message),
    meta: metaLine('megaphone.fill', 'Announcement', accent, scale.gap * 2),
    surface: noticeSurface(accent),
  };
}

function subscriptionRow(
  message: AnyChatMessageType,
  scale: ChatScale,
): Omit<NitroChatRow, 'id' | 'alternate'> {
  const token = message.message.find(isSubscriptionNoticeToken);
  const event = token?.subscriptionEvent;
  const tokens = toNitroChatTokens(parseMessageText(event?.message));

  return {
    badges: [],
    usernameColor: MUTED,
    bodyStyle: 'notice',
    tokens,
    meta: {
      style: 'description',
      icon: 'star.fill',
      iconColor: CHAT_NOTICE_ACCENTS.subscription,
      label: event ? describeSubscription(event) : '',
      labelColor: MUTED,
      lead: event?.displayName,
      spacing: tokens.length > 0 ? scale.gap * 2 : scale.gap,
    },
    surface: noticeSurface(CHAT_NOTICE_ACCENTS.subscription),
  };
}

function raidRow(
  message: AnyChatMessageType,
  flags: NitroChatRowFlags,
  scale: ChatScale,
): Omit<NitroChatRow, 'id' | 'alternate'> {
  const noticeTags = message.notice_tags;
  const isUnraid =
    noticeTags !== undefined &&
    'msg-id' in noticeTags &&
    noticeTags['msg-id'] === 'unraid';

  return {
    timestamp: flags.showTimestamps ? message.timestamp : undefined,
    badges: [],
    usernameColor: MUTED,
    bodyStyle: 'raid',
    tokens: toNitroChatTokens(message.message),
    meta: metaLine(
      isUnraid ? 'xmark.circle.fill' : 'person.3.fill',
      isUnraid ? 'Raid cancelled' : 'Raid',
      CHAT_NOTICE_ACCENTS.raid,
      scale.gap,
    ),
    surface: noticeSurface(CHAT_NOTICE_ACCENTS.raid),
  };
}

function systemRow(
  message: AnyChatMessageType,
  flags: NitroChatRowFlags,
): Omit<NitroChatRow, 'id' | 'alternate'> {
  return {
    timestamp: flags.showTimestamps ? message.timestamp : undefined,
    badges: [],
    usernameColor: MUTED,
    bodyStyle: 'system',
    tokens: toNitroChatTokens(message.message),
  };
}

function buildRowBody(
  message: AnyChatMessageType,
  flags: NitroChatRowFlags,
): Omit<NitroChatRow, 'id' | 'alternate'> {
  const presentation = getPresentation(message);
  const scale = getChatScale(flags.fontScale, 'comfortable');

  switch (presentation.bodyVariant) {
    case 'user_chat':
      return userChatRow(message, presentation, flags, scale);
    case 'announcement':
      return announcementRow(message, flags, scale);
    case 'subscription':
      return subscriptionRow(message, scale);
    case 'raid':
      return raidRow(message, flags, scale);
    default:
      return systemRow(message, flags);
  }
}

const rowCaches = new WeakMap<
  NitroChatRowFlags,
  WeakMap<AnyChatMessageType, NitroChatRow>
>();

/**
 * The flat descriptor the native list draws for one message: what
 * `ChatRowItem` renders, resolved with the same helpers. One row per message
 * object and flags object, so a window update builds only the new rows.
 */
export function toNitroChatRow(
  message: AnyChatMessageType,
  flags: NitroChatRowFlags,
): NitroChatRow {
  const cache =
    rowCaches.get(flags) ?? new WeakMap<AnyChatMessageType, NitroChatRow>();
  rowCaches.set(flags, cache);

  const cached = cache.get(message);

  if (cached) {
    return cached;
  }

  const row: NitroChatRow = {
    id: message.message_id,
    alternate: flags.showAlternatingChatRows && (message.seq ?? 0) % 2 === 1,
    ...buildRowBody(message, flags),
  };

  cache.set(message, row);
  return row;
}
