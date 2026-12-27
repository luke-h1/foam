import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@app/components/button/Button';
import { Text } from '@app/components/ui/text/Text';
import { theme } from '@app/styles/themes';

import type { PlayerHttpError } from './types';

interface DebugErrorOverlayProps {
  error: PlayerHttpError;
  onDismiss: () => void;
}

export function DebugErrorOverlay({
  error,
  onDismiss,
}: DebugErrorOverlayProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.debugErrorOverlay, { bottom: insets.bottom + 24 }]}>
      <Text color='red' weight='semibold'>
        HTTP {error.statusCode}
      </Text>
      <Text color='gray.contrast' type='subhead' numberOfLines={3}>
        {error.url}
      </Text>
      <Button onPress={onDismiss} style={styles.debugDismissButton}>
        <Text color='gray.contrast' type='subhead'>
          Dismiss
        </Text>
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  debugDismissButton: {
    marginTop: theme.space8,
  },
  debugErrorOverlay: {
    backgroundColor: theme.colorBlackActiveContent,
    left: theme.space12,
    maxWidth: '95%',
    padding: theme.space12,
    position: 'absolute',
    right: theme.space12,
  },
});
