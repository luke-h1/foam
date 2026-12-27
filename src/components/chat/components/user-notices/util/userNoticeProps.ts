import type { ChatTokenRenderProps } from '@app/components/chat/components/chat-message/renderers/types/chat-token-render-props';
import type { MessageToken } from '@app/types/chat/messageToken';

export type NoticeRenderOptions = Partial<
  Pick<ChatTokenRenderProps, 'density' | 'disableEmoteAnimations' | 'fontScale'>
>;

export interface UserNoticeProps<
  TToken extends MessageToken,
> extends NoticeRenderOptions {
  messageTokens: MessageToken[];
  token: TToken;
}
