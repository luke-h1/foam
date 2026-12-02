import type { ComponentType } from 'react';
import type { ViewProps } from 'react-native';

import { requireNativeView } from 'expo';
import { requireOptionalNativeModule } from 'expo-modules-core';

import type { BenchProbeNativeModule } from './BenchProbe.types';

const native =
  requireOptionalNativeModule<BenchProbeNativeModule>('BenchProbe');

export interface BenchMarkerProps extends ViewProps {
  marker: string;
}

/**
 * A zero-size native view. Setting `marker` stamps the main-thread time on
 * the probe, so put it in the row the bench waits for.
 */
export const BenchMarker: ComponentType<BenchMarkerProps> | null = native
  ? requireNativeView<BenchMarkerProps>('BenchProbe')
  : null;

export const benchProbe: BenchProbeNativeModule | null = native;
