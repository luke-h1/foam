import { StyleSheet } from 'react-native';

import { Button } from '@app/components/button/Button';
import { SymbolView } from '@app/components/ui/icon/Icon';
import { theme } from '@app/styles/themes';

interface HeaderShareButtonProps {
  name: string;
  onPress: () => void;
}

export function HeaderShareButton({ name, onPress }: HeaderShareButtonProps) {
  return (
    <Button label={`Share ${name}`} onPress={onPress} style={styles.button}>
      <SymbolView
        name='square.and.arrow.up'
        size={18}
        tintColor={theme.color.textSecondary}
      />
    </Button>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    height: theme.touchTarget,
    justifyContent: 'center',
    width: theme.touchTarget,
  },
});
