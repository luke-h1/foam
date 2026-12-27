import { chatLineMetrics } from '@app/components/chat/components/chat-message/util/chatScale';
import { ChatText } from '@app/components/chat/components/chat-text/ChatText';
import { theme } from '@app/styles/themes';

import type { PaintedUsernameSkiaProps } from './PaintedUsernameSkia.types';

export function PaintedUsernameSkia({
  username,
  fallbackColor = theme.color.text.dark,
  fontSize,
  lineHeight,
  strikethrough = false,
  opacity,
}: PaintedUsernameSkiaProps) {
  return (
    <ChatText
      style={{
        ...chatLineMetrics.comfortable,
        fontSize,
        lineHeight: lineHeight ?? chatLineMetrics.comfortable.lineHeight,
        fontWeight: 'bold',
        color: fallbackColor,
        opacity,
        textDecorationLine: strikethrough ? 'line-through' : 'none',
      }}
    >
      {username}
    </ChatText>
  );
}
