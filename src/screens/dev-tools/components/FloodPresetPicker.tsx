import { StyleSheet, View } from 'react-native';

import { ActionButton } from '@app/components/action-button/ActionButton';
import { SYNTHETIC_PRESETS } from '@app/dev/image-benchmark/synthetic-chat-control';
import { theme } from '@app/styles/themes';

interface FloodPresetPickerProps {
  selected: string;
  onSelect: (preset: string) => void;
  testIDPrefix: string;
  disabled?: boolean;
}

export function FloodPresetPicker({
  selected,
  onSelect,
  testIDPrefix,
  disabled,
}: FloodPresetPickerProps) {
  return (
    <View style={styles.presets}>
      {Object.keys(SYNTHETIC_PRESETS).map(preset => (
        <ActionButton
          key={preset}
          title={preset}
          variant={selected === preset ? 'primary' : 'secondary'}
          size='small'
          disabled={disabled}
          onPress={() => onSelect(preset)}
          testID={`${testIDPrefix}-${preset}`}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  presets: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.space8,
  },
});
