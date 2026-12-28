import { Text as RNText } from 'react-native';

import type { TextProps } from '@app/components/ui/text/Text.types';

import {
  CHAT_TEXT_SPAN_DEFAULTS,
  getChatTextStyle,
} from './util/chatTextStyle';

export type ChatTextProps = Omit<TextProps, 'align' | 'type' | 'variant'>;

export function ChatText({
  weight,
  color,
  tabular,
  children,
  style,
  ref,
  maxFontSizeMultiplier = CHAT_TEXT_SPAN_DEFAULTS.maxFontSizeMultiplier,
  ...props
}: ChatTextProps) {
  return (
    <RNText
      ref={ref}
      textBreakStrategy={CHAT_TEXT_SPAN_DEFAULTS.textBreakStrategy}
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      {...props}
      style={[getChatTextStyle({ color, tabular, weight }), style]}
    >
      {children}
    </RNText>
  );
}
