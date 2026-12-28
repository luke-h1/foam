import { StyleSheet } from 'react-native';

import {
  SegmentedButton,
  SingleChoiceSegmentedButtonRow,
  Text,
} from '@expo/ui/jetpack-compose';
import { fillMaxWidth } from '@expo/ui/jetpack-compose/modifiers';

import { FoamComposeHost } from '@app/components/compose-host/FoamComposeHost';
import { selection } from '@app/lib/haptics';
import { theme } from '@app/styles/themes';

import type { SegmentedControlProps } from './SegmentedControl.types';

const segmentColors = {
  activeBorderColor: theme.color.border,
  activeContainerColor: theme.color.surfaceElevated,
  activeContentColor: theme.color.text,
  inactiveBorderColor: theme.color.border,
  inactiveContainerColor: theme.color.surface,
  inactiveContentColor: theme.color.textSecondary,
};

export function SegmentedButtons({
  items,
  currentIndex,
  onChange,
}: SegmentedControlProps) {
  return (
    <SingleChoiceSegmentedButtonRow modifiers={[fillMaxWidth()]}>
      {items.map((item, index) => (
        <SegmentedButton
          key={item.label}
          colors={segmentColors}
          enabled
          onClick={() => {
            onChange(index);
            selection();
          }}
          selected={index === currentIndex}
        >
          <SegmentedButton.Label>
            <Text
              color={
                index === currentIndex
                  ? theme.color.text
                  : theme.color.textSecondary
              }
              style={{ typography: 'labelLarge' }}
            >
              {item.label}
            </Text>
          </SegmentedButton.Label>
        </SegmentedButton>
      ))}
    </SingleChoiceSegmentedButtonRow>
  );
}

export function SegmentedControl(props: SegmentedControlProps) {
  return (
    <FoamComposeHost
      matchContents={{ vertical: true }}
      style={styles.container}
    >
      <SegmentedButtons {...props} />
    </FoamComposeHost>
  );
}

const styles = StyleSheet.create({
  container: {
    alignSelf: 'stretch',
  },
});
