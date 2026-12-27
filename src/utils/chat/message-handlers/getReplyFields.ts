import type { AnyChatMessageType } from '@app/types/chat/chatMessage';

export type ReplyFields = Required<
  Pick<
    AnyChatMessageType,
    'parentDisplayName' | 'replyBody' | 'replyParentLogin'
  >
>;

export function getReplyFields(
  tags: Record<string, string | undefined>,
): ReplyFields {
  return {
    parentDisplayName: tags['reply-parent-display-name'] || '',
    replyParentLogin: tags['reply-parent-user-login'] || '',
    replyBody: tags['reply-parent-msg-body'] || '',
  };
}
