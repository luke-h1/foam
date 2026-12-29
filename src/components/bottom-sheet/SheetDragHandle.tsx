import { StyleSheet, View } from 'react-native';

import { theme } from '@app/styles/themes';

/**
 * `@expo/ui` never renders `handleComponent` on iOS/Android and its handle
 * style props do nothing, so hide the native grabber and draw this instead.
 */
export function SheetDragHandle() {
  return (
    <View pointerEvents='none' style={styles.row} testID='sheet-drag-handle'>
      <View style={styles.pill} />
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    backgroundColor: theme.color.textSecondary,
    borderCurve: 'continuous',
    borderRadius: theme.radius.full,
    height: 5,
    opacity: 0.5,
    width: 36,
  },
  row: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.space8,
    width: '100%',
  },
});
