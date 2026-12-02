import { StyleSheet, View } from 'react-native';
import type { ReactNode } from 'react';

import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';

import { theme } from '@app/styles/themes';

export function GlassButtonSurface({ children }: { children: ReactNode }) {
  if (isLiquidGlassAvailable()) {
    return (
      <GlassView
        colorScheme='dark'
        glassEffectStyle='regular'
        isInteractive
        style={styles.surface}
      >
        {children}
      </GlassView>
    );
  }

  return <View style={[styles.surface, styles.scrim]}>{children}</View>;
}

const styles = StyleSheet.create({
  scrim: {
    backgroundColor: theme.color.scrim.dark,
  },
  surface: {
    alignItems: 'center',
    borderCurve: 'continuous',
    borderRadius: theme.radius.full,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
});
