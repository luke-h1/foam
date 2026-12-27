import { ChatText } from '@app/components/chat/components/chat-text/ChatText';

import type { PaintedUsernameMaskedFillProps } from './PaintedUsernameMaskedFill.types';
import { buildPaintFillTextStyle } from './util/paint-css/buildPaintFillTextStyle';

export function PaintedUsernameMaskedFill({
  displayUsername,
  fallbackColor,
  maskTextStyle,
  paint,
}: PaintedUsernameMaskedFillProps) {
  return (
    <ChatText
      style={[maskTextStyle, buildPaintFillTextStyle(paint, fallbackColor)]}
    >
      {displayUsername}
    </ChatText>
  );
}
