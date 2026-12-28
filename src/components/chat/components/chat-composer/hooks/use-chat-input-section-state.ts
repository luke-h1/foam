import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ReplyToData } from '@app/components/chat/components/ChatInputSection.types';
import { messageLength } from '@app/utils/chat/maxMessageLength';

import { formatReplyPrefix } from '../util/formatReplyPrefix';
import { useComposerDismissGesture } from './use-composer-dismiss-gesture';

interface UseChatInputSectionStateOptions {
  channelName: string;
  messageInput: string;
  replyTo: ReplyToData | null;
}

export function useChatInputSectionState({
  channelName,
  messageInput,
  replyTo,
}: UseChatInputSectionStateOptions) {
  const insets = useSafeAreaInsets();

  const { composerAnimatedStyle, composerGesture } =
    useComposerDismissGesture();

  return {
    canSend: messageInput.trim().length > 0,
    composerAnimatedStyle,
    composerGesture,
    inputPlaceholder: replyTo
      ? `Reply to ${replyTo.username}`
      : `Message ${channelName || 'chat'}`,
    insets,
    reservedCharacters: replyTo
      ? messageLength(formatReplyPrefix(replyTo.username))
      : 0,
  };
}
