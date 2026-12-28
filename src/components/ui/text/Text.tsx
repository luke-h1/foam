import { Text as RNText, type TextStyle } from 'react-native';

import { theme } from '@app/styles/themes';

import {
  defaultWeights,
  monoFontFamily,
  sizeStyles,
  weightMap,
} from './Text.styles';
import type { TextProps } from './Text.types';

export function Text({
  type = 'body',
  weight = defaultWeights[type],
  variant = 'default',
  color = 'text',
  tabular,
  align = 'left',
  children,
  style,
  ref,
  maxFontSizeMultiplier = 2,
  ...props
}: TextProps) {
  const textStyle: TextStyle = {
    color: theme.color[color],
    fontFamily: variant === 'mono' ? monoFontFamily : undefined,
    fontVariant: tabular ? ['tabular-nums'] : undefined,
    fontWeight: weightMap[weight],
    textAlign: align,
  };

  return (
    <RNText
      ref={ref}
      textBreakStrategy='simple'
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      {...props}
      style={[sizeStyles[type], textStyle, style]}
    >
      {children}
    </RNText>
  );
}
