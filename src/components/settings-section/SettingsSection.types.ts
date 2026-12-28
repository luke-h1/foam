import type { ReactNode } from 'react';

import type { SFSymbol } from 'sf-symbols-typescript';

export interface SettingsOption<Value> {
  label: string;
  value: Value;
}

export function getOptionIndex<Value>(
  options: readonly SettingsOption<NoInfer<Value>>[],
  value: Value,
): number {
  return Math.max(
    0,
    options.findIndex(option => option.value === value),
  );
}

export interface SettingsSectionProps {
  title?: string;
  footer?: string;
  children: ReactNode;
}

export interface SettingsRowProps {
  title: string;
  icon?: SFSymbol;
  trailing?: ReactNode;
  onPress?: () => void;
  danger?: boolean;
  disabled?: boolean;
}

export interface SettingsToggleRowProps {
  title: string;
  icon?: SFSymbol;
  value: boolean;
  onValueChange: (value: boolean) => void;
}

export interface SettingsLinkRowProps extends Pick<
  SettingsRowProps,
  'danger' | 'icon' | 'onPress' | 'title'
> {
  value?: string;
}

export interface SettingsSegmentedRowProps<Value> {
  title: string;
  options: readonly SettingsOption<Value>[];
  value: Value;
  onValueChange: (value: Value) => void;
}
