import { StyleSheet, View } from 'react-native';

import { useOverlayLayout } from './hooks/use-overlay-layout';
import { OverlayBackButton } from './OverlayBackButton';

/**
 * The back button on its own, in the overlay's header spot, for the time
 * before the overlay mounts: loading, a failed embed or a content gate.
 */
export function StandaloneOverlayBackButton({
  onPress,
}: {
  onPress: () => void;
}) {
  const { edgePad, headerTopOffset } = useOverlayLayout();

  return (
    <View style={[styles.standalone, { left: edgePad, top: headerTopOffset }]}>
      <OverlayBackButton onPress={onPress} />
    </View>
  );
}

const styles = StyleSheet.create({
  standalone: {
    position: 'absolute',
    zIndex: 2,
  },
});
