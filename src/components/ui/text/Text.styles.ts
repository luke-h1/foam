import { Platform, StyleSheet, type TextStyle } from 'react-native';

import { theme } from '@app/styles/themes';

import type { TextType, TextWeight } from './Text.types';

const fontScale = theme.fontScale;

export const sizeStyles = StyleSheet.create({
  largeTitle: {
    fontSize: fontScale(34),
    lineHeight: fontScale(41),
  },
  title: {
    fontSize: fontScale(22),
    lineHeight: fontScale(28),
  },
  headline: { fontSize: fontScale(17), lineHeight: fontScale(22) },
  body: { fontSize: fontScale(17), lineHeight: fontScale(22) },
  subhead: { fontSize: fontScale(15), lineHeight: fontScale(20) },
  footnote: { fontSize: fontScale(13), lineHeight: fontScale(18) },
  caption: { fontSize: fontScale(12), lineHeight: fontScale(16) },
});

export const defaultWeights = {
  largeTitle: 'bold',
  title: 'semibold',
  headline: 'semibold',
  body: 'normal',
  subhead: 'normal',
  footnote: 'normal',
  caption: 'normal',
} satisfies Record<TextType, TextWeight>;

export const weightMap = {
  normal: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
} satisfies Record<TextWeight, TextStyle['fontWeight']>;

export const monoFontFamily = Platform.OS === 'ios' ? 'Menlo' : 'monospace';
