import type { ReplyToData } from '@app/components/chat/components/ChatInputSection.types';

export interface ChatDraft {
  messageInput: string;
  replyTo: ReplyToData | null;
}

const drafts = new Map<string, ChatDraft>();

export function getChatDraft(draftKey: string): ChatDraft {
  return drafts.get(draftKey) ?? { messageInput: '', replyTo: null };
}

export function setChatDraft(draftKey: string, draft: ChatDraft) {
  if (draft.messageInput || draft.replyTo) {
    drafts.set(draftKey, draft);
    return;
  }

  drafts.delete(draftKey);
}
