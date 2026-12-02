import { StyleSheet, View } from 'react-native';

import { useOverlayLayout } from './hooks/use-overlay-layout';
import { OverlayBackButton } from './OverlayBackButton';

export function StandaloneOverlayBackButton({
  isLandscape,
  onPress,
}: {
  isLandscape?: boolean;
  onPress: () => void;
}) {
  const { edgePadding, headerTopOffset } = useOverlayLayout(isLandscape);

  return (
    <View
      style={[styles.standalone, { left: edgePadding, top: headerTopOffset }]}
    >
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
