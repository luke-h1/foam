import type { TextStyle } from 'react-native';

import { weightMap } from '@app/components/ui/text/Text.styles';
import type { TextColor, TextWeight } from '@app/components/ui/text/Text.types';
import { theme } from '@app/styles/themes';

const TABULAR_FONT_VARIANT: TextStyle['fontVariant'] = ['tabular-nums'];

interface ChatTextStyleOptions {
  color?: TextColor;
  tabular?: boolean;
  weight?: TextWeight;
}

function buildChatTextStyle({
  color = 'text',
  tabular,
  weight = 'normal',
}: ChatTextStyleOptions): TextStyle {
  return {
    color: theme.color[color],
    fontSize: theme.fontScale(16),
    fontStyle: 'normal',
    fontVariant: tabular ? TABULAR_FONT_VARIANT : undefined,
    fontWeight: weightMap[weight],
    lineHeight: theme.fontScale(21),
    textAlign: 'left',
  };
}

const chatTextStyleCache = new Map<string, TextStyle>();

export function getChatTextStyle(options: ChatTextStyleOptions): TextStyle {
  const key = `${options.color}|${options.weight}|${options.tabular ? 1 : 0}`;

  const cached = chatTextStyleCache.get(key);

  if (cached) {
    return cached;
  }

  const textStyle = buildChatTextStyle(options);
  chatTextStyleCache.set(key, textStyle);
  return textStyle;
}

export const CHAT_TEXT_SPAN_DEFAULTS = {
  maxFontSizeMultiplier: 2,
  textBreakStrategy: 'simple',
} as const;
