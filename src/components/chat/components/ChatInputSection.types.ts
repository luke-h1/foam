import type { RefObject } from 'react';

import type { MessageToken } from '@app/types/chat/messageToken';
import type { OptimisticReplyTarget } from '@app/utils/chat/message-handlers/createOptimisticUserState';

import type { ChatComposerHandle } from './chat-composer/hooks/use-chat-composer-controller';

export interface ReplyToData extends OptimisticReplyTarget {
  messageParts?: MessageToken[];
  userId?: string;
}

export interface ChatInputSectionProps {
  channelName: string;
  initialText?: string;
  messageInput: string;
  onChangeText: (text: string) => void;
  onSubmit: () => void;
  onFocusChange?: (isFocused: boolean) => void;
  onDismiss?: () => void;
  onOpenEmoteSheet: () => void;
  onOpenSettingsSheet: () => void;
  onAttachImage?: () => void;
  isUploadingImage?: boolean;
  replyTo: ReplyToData | null;
  onClearReply: () => void;
  inputRef?: RefObject<ChatComposerHandle | null>;
  includeHorizontalSafeArea?: boolean;
}
