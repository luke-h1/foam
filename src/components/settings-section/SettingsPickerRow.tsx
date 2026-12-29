import { SettingsLinkRow } from '@app/components/settings-section/SettingsLinkRow';
import {
  getOptionLabel,
  type SettingsPickerRowProps,
} from '@app/components/settings-section/SettingsSection.types';
import { showActionMenu } from '@app/store/overlays/show-action-menu';

export function SettingsPickerRow<Value>({
  title,
  options,
  value,
  onValueChange,
}: SettingsPickerRowProps<Value>) {
  return (
    <SettingsLinkRow
      title={title}
      value={getOptionLabel(options, value)}
      onPress={() =>
        showActionMenu({
          title,
          actions: options.map(option => ({
            label: option.label,
            onPress: () => onValueChange(option.value),
          })),
        })
      }
    />
  );
}
