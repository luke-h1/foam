import { StyleSheet } from 'react-native';

import { Button } from '@app/components/button/Button';
import { SymbolView } from '@app/components/ui/icon/Icon';
import { selection } from '@app/lib/haptics';
import {
  type StreamListLayoutKey,
  updatePreferences,
  usePreference,
} from '@app/store/preference-store';
import { theme } from '@app/styles/themes';

export function StreamListLayoutToggle({
  preference,
}: {
  preference: StreamListLayoutKey;
}) {
  const isCompact = usePreference(preference) === 'compact';

  return (
    <Button
      label={isCompact ? 'Switch to media layout' : 'Switch to compact layout'}
      onPress={() => {
        selection();
        updatePreferences({ [preference]: isCompact ? 'media' : 'compact' });
      }}
      style={styles.button}
    >
      <SymbolView
        name={isCompact ? 'square.grid.2x2' : 'list.bullet'}
        size={24}
        tintColor={theme.color.text}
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
