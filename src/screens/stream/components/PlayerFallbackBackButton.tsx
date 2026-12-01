import { StyleSheet } from 'react-native';

import { Button } from '@app/components/button/Button';
import { BACK_SYMBOL_NAME } from '@app/components/ui/icon/constants';
import { SymbolView } from '@app/components/ui/icon/Icon';
import { theme } from '@app/styles/themes';

/**
 * Persistent back button for Android players, where the overlay does not draw
 * its own. The overlay header leaves room for it on the left.
 */
export function PlayerFallbackBackButton({ onPress }: { onPress: () => void }) {
  return (
    <Button label='Go back' onPress={onPress} style={styles.button}>
      <SymbolView
        name={BACK_SYMBOL_NAME}
        size={18}
        tintColor={theme.colorWhite}
      />
    </Button>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    backgroundColor: theme.color.scrim.dark,
    borderRadius: theme.radius.full,
    height: 36,
    justifyContent: 'center',
    left: theme.space8,
    position: 'absolute',
    top: theme.space8,
    width: 36,
    zIndex: 12,
  },
});
