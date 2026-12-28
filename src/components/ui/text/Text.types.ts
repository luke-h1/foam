import type { ReactNode, Ref } from 'react';
import type { TextInstance, TextProps as RNTextProps } from 'react-native';

export type TextType =
  | 'largeTitle'
  | 'title'
  | 'title1'
  | 'title2'
  | 'title3'
  | 'headline'
  | 'body'
  | 'callout'
  | 'subhead'
  | 'footnote'
  | 'caption';

export type TextWeight = 'normal' | 'medium' | 'semibold' | 'bold';

export type TextColor =
  | 'text'
  | 'textSecondary'
  | 'accent'
  | 'onAccent'
  | 'red';

export type TextVariant = 'default' | 'mono';

export interface TextProps extends RNTextProps {
  ref?: Ref<TextInstance>;
  children?: ReactNode;
  type?: TextType;
  weight?: TextWeight;
  variant?: TextVariant;
  color?: TextColor;
  tabular?: boolean;
  align?: 'left' | 'center' | 'right';
}
