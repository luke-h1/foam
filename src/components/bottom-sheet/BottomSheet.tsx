import { memo, useImperativeHandle } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { theme } from '@app/styles/themes';

import type { BottomSheetProps } from './BottomSheet.types';
import { SheetDragHandle } from './SheetDragHandle';
import type { BottomSheetHandle } from './util/bottomSheetHandle';

export type { BottomSheetHandle };

function BottomSheetComponent({
  backgroundColor = theme.color.surface.dark,
  children,
  isPresented,
  onDismiss,
  ref,
  showDragIndicator,
  testID,
}: BottomSheetProps) {
  const { width: windowWidth } = useWindowDimensions();

  useImperativeHandle(
    ref,
    () => ({
      requestClose: () => {
        onDismiss();
      },
    }),
    [onDismiss],
  );

  if (!isPresented) {
    return null;
  }

  return (
    <View
      testID={testID}
      style={[
        styles.fallback,
        { backgroundColor, width: Math.min(windowWidth - 32, 520) },
      ]}
    >
      {showDragIndicator ? <SheetDragHandle /> : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: {
    alignItems: 'stretch',
    alignSelf: 'center',
  },
});

export const BottomSheet = memo(BottomSheetComponent);
