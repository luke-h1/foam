import type { ReactNode } from 'react';
import type { AccessibilityValue } from 'react-native';

import type { SFSymbol } from 'sf-symbols-typescript';

export interface SettingsOption<Value> {
  label: string;
  value: Value;
}

export function getOptionLabel<Value>(
  options: readonly SettingsOption<NoInfer<Value>>[],
  value: Value,
): string | undefined {
  return (options.find(option => option.value === value) ?? options[0])?.label;
}

export interface SettingsSectionProps {
  title?: string;
  footer?: string;
  children: ReactNode;
}

export interface SettingsRowProps {
  title: string;
  accessibilityValue?: AccessibilityValue;
  icon?: SFSymbol;
  trailing?: ReactNode;
  onPress?: () => void;
  danger?: boolean;
  disabled?: boolean;
}

export interface SettingsToggleRowProps {
  title: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
}

export interface SettingsLinkRowProps extends Pick<
  SettingsRowProps,
  'danger' | 'icon' | 'onPress' | 'title'
> {
  value?: string;
}

export interface SettingsPickerRowProps<Value> {
  title: string;
  options: readonly SettingsOption<Value>[];
  value: Value;
  onValueChange: (value: Value) => void;
}
