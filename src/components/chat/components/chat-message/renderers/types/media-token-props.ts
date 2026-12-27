import type { ChatTextStyles } from '@app/components/chat/components/chat-message/ChatText.styles';
import type { MessageToken } from '@app/types/chat/messageToken';

export interface MediaTokenProps<TKind extends 'cheermote' | 'gif'> {
  disableAnimations?: boolean;
  isModerated?: boolean;
  targetSize: number;
  textStyles: ChatTextStyles;
  token: MessageToken<TKind>;
}
