import { Platform, StyleSheet, type TextStyle } from 'react-native';

import { theme } from '@app/styles/themes';

import type { TextType, TextWeight } from './Text.types';

const fontScale = theme.fontScale;

export const sizeStyles = StyleSheet.create({
  largeTitle: {
    fontSize: fontScale(34),
    lineHeight: fontScale(41),
  },
  title1: {
    fontSize: fontScale(28),
    lineHeight: fontScale(34),
  },
  title2: {
    fontSize: fontScale(22),
    lineHeight: fontScale(28),
  },
  title3: { fontSize: fontScale(20), lineHeight: fontScale(25) },
  headline: { fontSize: fontScale(17), lineHeight: fontScale(22) },
  body: { fontSize: fontScale(17), lineHeight: fontScale(22) },
  callout: { fontSize: fontScale(16), lineHeight: fontScale(21) },
  subhead: { fontSize: fontScale(15), lineHeight: fontScale(20) },
  footnote: { fontSize: fontScale(13), lineHeight: fontScale(18) },
  caption: { fontSize: fontScale(12), lineHeight: fontScale(16) },
  caption2: { fontSize: fontScale(11), lineHeight: fontScale(13) },
});

export const defaultWeights = {
  largeTitle: 'bold',
  title1: 'bold',
  title2: 'semibold',
  title3: 'semibold',
  headline: 'semibold',
  body: 'normal',
  callout: 'normal',
  subhead: 'normal',
  footnote: 'normal',
  caption: 'normal',
  caption2: 'normal',
} satisfies Record<TextType, TextWeight>;

export const weightMap = {
  black: '900',
  bold: '700',
  heavy: '800',
  light: '300',
  medium: '500',
  normal: '400',
  semibold: '600',
  thin: '200',
  ultralight: '100',
} satisfies Record<TextWeight, TextStyle['fontWeight']>;

export const monoFontFamily = Platform.OS === 'ios' ? 'Menlo' : 'monospace';
