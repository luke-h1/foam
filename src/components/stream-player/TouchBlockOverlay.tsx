import { type LayoutChangeEvent, StyleSheet, View } from 'react-native';
import {
  GestureDetector,
  type LegacySimultaneousGesture,
  type LegacyTapGesture,
} from 'react-native-gesture-handler';

type VideoTapGesture = LegacySimultaneousGesture | LegacyTapGesture;

interface TouchBlockOverlayProps {
  gesture: VideoTapGesture;
  onLayout: (event: LayoutChangeEvent) => void;
}

export function TouchBlockOverlay({
  gesture,
  onLayout,
}: TouchBlockOverlayProps) {
  return (
    <GestureDetector gesture={gesture}>
      <View
        style={styles.touchBlockOverlay}
        accessibilityLabel='Show player controls'
        accessibilityRole='button'
        onLayout={onLayout}
      />
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  touchBlockOverlay: {
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
});
