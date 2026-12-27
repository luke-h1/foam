import type { MessageIdentity } from '@app/utils/chat/message-identity/createMessageIdentity';
import { getChatMessageKey } from '@app/utils/chat/message-identity/getChatMessageKey';
import { normaliseMessageField } from '@app/utils/chat/message-identity/normaliseMessageField';

interface StorableMessageIdentity extends Omit<MessageIdentity, 'id'> {
  id?: string;
}

export function getChatMessageStoreId(
  message: StorableMessageIdentity,
): string {
  return (
    normaliseMessageField(message.id) ||
    getChatMessageKey(message.message_id, message.message_nonce)
  );
}
