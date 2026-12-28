import { StyleSheet, View } from 'react-native';

import { GlassButton } from '@app/components/glass-button/GlassButton';
import { BACK_SYMBOL_NAME } from '@app/components/ui/icon/constants';

import { useOverlayLayout } from './hooks/use-overlay-layout';

interface StandaloneOverlayBackButtonProps {
  isLandscape: boolean;
  onPress: () => void;
}

export function StandaloneOverlayBackButton({
  isLandscape,
  onPress,
}: StandaloneOverlayBackButtonProps) {
  const { edgePadding, headerTopOffset } = useOverlayLayout(isLandscape);

  return (
    <View
      style={[styles.standalone, { left: edgePadding, top: headerTopOffset }]}
    >
      <GlassButton icon={BACK_SYMBOL_NAME} label='Back' onPress={onPress} />
    </View>
  );
}

const styles = StyleSheet.create({
  standalone: {
    position: 'absolute',
    zIndex: 2,
  },
});
