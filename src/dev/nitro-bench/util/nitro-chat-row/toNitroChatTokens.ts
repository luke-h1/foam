import type { MessageToken } from '@app/types/chat/messageToken';
import { normaliseChatUsername } from '@app/utils/chat/chat-usernames/normaliseChatUsername';
import { formatMentionContent } from '@app/utils/chat/resolve-mention-login/formatMentionContent';
import { resolveMentionColor } from '@app/utils/chat/resolveMentionColor';
import { getChatEmoteDisplayUrl } from '@app/utils/emote/getChatEmoteDisplayUrl';
import type { NitroChatToken } from '@modules/nitro-chat-list/src';

/**
 * A mention of the reply parent draws as plain text, the way
 * `MentionToken` handles `replyPlainMentionTarget`.
 */
function toMentionToken(
  content: string,
  replyTarget: string | undefined,
): NitroChatToken | null {
  const mention = formatMentionContent(content);

  if (!mention.trim()) {
    return null;
  }

  const login = mention.replace(/^@/, '').trim();

  if (replyTarget && normaliseChatUsername(login) === replyTarget) {
    return { kind: 'text', text: mention };
  }

  return { kind: 'mention', text: mention, color: resolveMentionColor(login) };
}

function toToken(
  token: MessageToken,
  replyTarget: string | undefined,
): NitroChatToken | null {
  switch (token.type) {
    case 'text':
      return { kind: 'text', text: token.content };
    case 'mention':
      return toMentionToken(token.content, replyTarget);
    case 'link':
      return token.content.trim()
        ? { kind: 'link', text: token.content, url: token.url }
        : null;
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

export function toNitroChatTokens(
  tokens: MessageToken[],
  replyTarget?: string,
): NitroChatToken[] {
  const result: NitroChatToken[] = [];

  for (const token of tokens) {
    const mapped = toToken(token, replyTarget);

    if (mapped) {
      result.push(mapped);
    }
  }

  return result;
}
