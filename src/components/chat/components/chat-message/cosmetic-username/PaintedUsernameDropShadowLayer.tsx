import { type StyleProp, StyleSheet, type TextStyle } from 'react-native';

import type { PaintShadow } from '@app/types/seven-tv/cosmetics';
import { sevenTvColorToCss } from '@app/utils/color/sevenTvColorToCss';

import { ChatRowText } from '../ChatRowText';
import { getChatRowTextStyleForProp } from '../util/chatRowTextStyle';

interface PaintedUsernameDropShadowLayerProps {
  displayUsername: string;
  maskTextStyle: StyleProp<TextStyle>;
  shadow: PaintShadow;
}

export function PaintedUsernameDropShadowLayer({
  displayUsername,
  maskTextStyle,
  shadow,
}: PaintedUsernameDropShadowLayerProps) {
  const shadowColor = sevenTvColorToCss(shadow.color);

  return (
    <ChatRowText
      pointerEvents='none'
      style={getChatRowTextStyleForProp('default', [
        styles.shadowText,
        maskTextStyle,
        {
          color: shadowColor,
          left: shadow.x_offset || 0,
          textShadowColor: shadowColor,
          textShadowOffset: { width: 0, height: 0 },
          textShadowRadius: shadow.radius || 0,
          top: shadow.y_offset || 0,
        },
      ])}
    >
      {displayUsername}
    </ChatRowText>
  );
}

const styles = StyleSheet.create({
  shadowText: {
    position: 'absolute',
  },
});
