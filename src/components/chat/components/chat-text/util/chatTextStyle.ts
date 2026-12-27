import type { TextStyle } from 'react-native';

import {
  monoFontFamily,
  sizeStyles,
  weightMap,
} from '@app/components/ui/text/Text.styles';
import type {
  TextProps,
  TextType,
  TextVariant,
  TextWeight,
} from '@app/components/ui/text/Text.types';
import { resolveThemeColor } from '@app/styles/themes';

const TABULAR_FONT_VARIANT: TextStyle['fontVariant'] = ['tabular-nums'];

interface ResolveChatTextStyleOptions {
  align: NonNullable<TextProps['align']>;
  color: NonNullable<TextProps['color']>;
  contrast: boolean | undefined;
  highContrast: boolean | undefined;
  italic: boolean | undefined;
  tabular: boolean | undefined;
  type: TextType;
  variant: TextVariant;
  weight: TextWeight;
}

function buildChatTextStyle({
  align,
  color,
  contrast,
  highContrast,
  italic,
  tabular,
  type,
  variant,
  weight,
}: ResolveChatTextStyleOptions): TextStyle {
  const effectiveContrast =
    contrast === undefined ? color === 'gray' : contrast;

  return {
    ...sizeStyles[type],
    color: resolveThemeColor(color, {
      contrast: effectiveContrast,
      highContrast,
    }),
    fontFamily: variant === 'mono' ? monoFontFamily : undefined,
    fontStyle: italic ? 'italic' : 'normal',
    fontVariant: tabular ? TABULAR_FONT_VARIANT : undefined,
    fontWeight: weightMap[weight],
    textAlign: align,
  };
}

const chatTextStyleCache = new Map<string, TextStyle>();

export function getChatTextStyle(
  options: ResolveChatTextStyleOptions,
): TextStyle {
  const key = `${options.type}|${options.variant}|${options.weight}|${options.color}|${options.contrast}|${options.highContrast}|${options.italic ? 1 : 0}|${options.tabular ? 1 : 0}|${options.align}`;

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
