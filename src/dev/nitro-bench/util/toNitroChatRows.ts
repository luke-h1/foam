import type { AnyChatMessageType } from '@app/types/chat/chatMessage';
import type { MessageToken } from '@app/types/chat/messageToken';
import { getChatEmoteDisplayUrl } from '@app/utils/emote/getChatEmoteDisplayUrl';
import type {
  NitroChatRow,
  NitroChatToken,
} from '@modules/nitro-chat-list/src';

const rowCache = new WeakMap<AnyChatMessageType, NitroChatRow>();

function toToken(token: MessageToken): NitroChatToken | null {
  switch (token.type) {
    case 'text':
      return { kind: 'text', text: token.content };
    case 'mention':
      return { kind: 'mention', text: token.content, color: token.color };
    case 'link':
      return { kind: 'link', text: token.content, url: token.url };
    case 'emote':
      return {
        kind: 'emote',
        text: token.content,
        url: getChatEmoteDisplayUrl(token, { disableAnimations: true }),
        width: token.width,
        height: token.height,
      };
    default:
      return null;
  }
}

function toRow(message: AnyChatMessageType): NitroChatRow {
  const tokens: NitroChatToken[] = [];

  for (const token of message.message) {
    const mapped = toToken(token);

    if (mapped) {
      tokens.push(mapped);
    }
  }

  return {
    id: message.message_id,
    timestamp: message.timestamp,
    badges: message.badges.map(badge => badge.url),
    username: message.userstate['display-name'] ?? message.sender,
    usernameColor:
      message.cachedSenderColor ?? message.userstate.color ?? '#ADADB8',
    tokens,
  };
}

/**
 * The flat descriptor the native list draws. One row per message object,
 * cached by identity, so a window update only builds the new rows.
 */
export function toNitroChatRows(
  messages: AnyChatMessageType[],
): NitroChatRow[] {
  return messages.map(message => {
    const cached = rowCache.get(message);

    if (cached) {
      return cached;
    }

    const row = toRow(message);
    rowCache.set(message, row);
    return row;
  });
}
