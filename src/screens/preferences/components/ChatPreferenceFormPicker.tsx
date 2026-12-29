import { Picker, Text as NativeText } from '@expo/ui/swift-ui';
import { tag } from '@expo/ui/swift-ui/modifiers';

import type { PreferenceOption } from '@app/constants/chat-preferences';

interface ChatPreferenceFormPickerProps<Value extends string | number> {
  label: string;
  options: readonly PreferenceOption<Value>[];
  value: Value;
  onValueChange: (value: Value) => void;
}

export function ChatPreferenceFormPicker<Value extends string | number>({
  label,
  options,
  value,
  onValueChange,
}: ChatPreferenceFormPickerProps<Value>) {
  return (
    <Picker
      label={label}
      selection={String(value)}
      onSelectionChange={selected => {
        const option = options.find(item => String(item.value) === selected);

        if (option) {
          onValueChange(option.value);
        }
      }}
    >
      {options.map(option => (
        <NativeText key={option.value} modifiers={[tag(String(option.value))]}>
          {option.label}
        </NativeText>
      ))}
    </Picker>
  );
}
