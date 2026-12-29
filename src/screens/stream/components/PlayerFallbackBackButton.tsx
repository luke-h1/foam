import { StyleSheet, View } from 'react-native';

import { GlassButton } from '@app/components/glass-button/GlassButton';
import { BACK_SYMBOL_NAME } from '@app/components/ui/icon/constants';
import { theme } from '@app/styles/themes';

export function PlayerFallbackBackButton({ onPress }: { onPress: () => void }) {
  return (
    <View style={styles.position}>
      <GlassButton icon={BACK_SYMBOL_NAME} label='Back' onPress={onPress} />
    </View>
  );
}

const styles = StyleSheet.create({
  position: {
    left: theme.space8,
    position: 'absolute',
    top: theme.space8,
    zIndex: 12,
  },
});
