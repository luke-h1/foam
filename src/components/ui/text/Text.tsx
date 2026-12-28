import { Text as RNText, type TextStyle } from 'react-native';

import { getMargin } from '@app/styles/spacing';
import { resolveThemeColor, theme } from '@app/styles/themes';

import {
  defaultWeights,
  monoFontFamily,
  sizeStyles,
  weightMap,
} from './Text.styles';
import type { TextProps } from './Text.types';

const margin = getMargin(theme);

export function Text({
  type = 'body',
  weight = defaultWeights[type],
  variant = 'default',
  color = 'gray',
  contrast,
  highContrast,
  italic,
  tabular,
  align = 'left',
  children,
  style,
  ref,
  m,
  mb,
  ml,
  mr,
  mt,
  mx,
  my,
  maxFontSizeMultiplier = 2,
  ...props
}: TextProps) {
  const effectiveContrast =
    contrast === undefined ? color === 'gray' : contrast;

  const resolvedColor = resolveThemeColor(color, {
    contrast: effectiveContrast,
    highContrast,
  });

  const sizeStyle = sizeStyles[type];

  const textStyle: TextStyle = {
    ...margin({ m, mb, ml, mr, mt, mx, my }),
    color: resolvedColor,
    fontFamily: variant === 'mono' ? monoFontFamily : undefined,
    fontStyle: italic ? 'italic' : 'normal',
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
      style={[sizeStyle, textStyle, style]}
    >
      {children}
    </RNText>
  );
}
