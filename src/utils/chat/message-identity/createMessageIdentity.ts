import type { AnyChatMessageType } from '@app/types/chat/chatMessage';
import { getChatMessageKey } from '@app/utils/chat/message-identity/getChatMessageKey';

export type MessageIdentity = Pick<
  AnyChatMessageType,
  'id' | 'message_id' | 'message_nonce'
>;

export function createMessageIdentity(
  messageId: string,
  messageNonce: string,
): MessageIdentity {
  return {
    id: getChatMessageKey(messageId, messageNonce),
    message_id: messageId,
    message_nonce: messageNonce,
  };
}
