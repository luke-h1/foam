import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ReplyToData } from '@app/components/chat/components/ChatInputSection.types';
import { messageLength } from '@app/utils/chat/maxMessageLength';

import { formatReplyPrefix } from '../util/formatReplyPrefix';
import { useComposerDismissGesture } from './use-composer-dismiss-gesture';

interface UseChatInputSectionStateOptions {
  messageInput: string;
  replyTo: ReplyToData | null;
}

function getInputPlaceholder(replyTo: ReplyToData | null): string {
  if (replyTo !== null) {
    return `Reply to ${replyTo.username}...`;
  }

  return 'Send a message...';
}

export function useChatInputSectionState({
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
    inputPlaceholder: getInputPlaceholder(replyTo),
    insets,
    reservedCharacters: replyTo
      ? messageLength(formatReplyPrefix(replyTo.username))
      : 0,
  };
}
