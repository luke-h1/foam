import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { theme } from '@app/styles/themes';

import type { LoadingStateProps } from './LoadingState.types';

export function LoadingState({
  indicatorSize = 'large',
  style,
}: LoadingStateProps) {
  return (
    <View style={[styles.container, style]}>
      <ActivityIndicator size={indicatorSize} color={theme.color.text} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    backgroundColor: theme.color.background,
    flex: 1,
    justifyContent: 'center',
  },
});
