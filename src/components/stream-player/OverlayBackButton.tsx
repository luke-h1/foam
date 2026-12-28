import { StyleSheet } from 'react-native';

import { Button } from '@app/components/button/Button';
import { GlassButtonSurface } from '@app/components/glass-button-surface/GlassButtonSurface';
import { SymbolView } from '@app/components/ui/icon/Icon';
import { theme } from '@app/styles/themes';

export function OverlayBackButton({ onPress }: { onPress: () => void }) {
  return (
    <GlassButtonSurface>
      <Button label='Back' style={styles.button} onPress={onPress}>
        <SymbolView
          name='chevron.left'
          size={24}
          tintColor={theme.colorWhite}
        />
      </Button>
    </GlassButtonSurface>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
});
