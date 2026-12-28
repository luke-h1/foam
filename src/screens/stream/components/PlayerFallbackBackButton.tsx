import { StyleSheet, View } from 'react-native';

import { Button } from '@app/components/button/Button';
import { GlassButtonSurface } from '@app/components/glass-button-surface/GlassButtonSurface';
import { BACK_SYMBOL_NAME } from '@app/components/ui/icon/constants';
import { SymbolView } from '@app/components/ui/icon/Icon';
import { theme } from '@app/styles/themes';

export function PlayerFallbackBackButton({ onPress }: { onPress: () => void }) {
  return (
    <View style={styles.position}>
      <GlassButtonSurface>
        <Button label='Go back' onPress={onPress} style={styles.button}>
          <SymbolView
            name={BACK_SYMBOL_NAME}
            size={18}
            tintColor={theme.color.text}
          />
        </Button>
      </GlassButtonSurface>
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  position: {
    left: theme.space8,
    position: 'absolute',
    top: theme.space8,
    zIndex: 12,
  },
});
