import type { MaterialColors, RgbaHex } from '@expo/ui/jetpack-compose';

import { theme } from '@app/styles/themes';

function role(color: string): RgbaHex {
  const hex = color.length === 7 ? `${color}FF` : color;

  // SAFETY: callers pass theme hex tokens, which are #RRGGBB or #RRGGBBAA.
  return hex.toUpperCase() as RgbaHex;
}

const accent = role(theme.color.accent);
const onAccent = role(theme.color.onAccent);
const accentPress = role(theme.color.accentPressed);
const accentSurface = role(theme.color.accentSurface);
const canvas = role(theme.color.background);
const surface = role(theme.color.surface);
const surfaceRaised = role(theme.color.surfaceElevated);
const surfaceSunken = role(theme.color.surface);
const text = role(theme.color.text);
const textSecondary = role(theme.color.textSecondary);
const outline = role(theme.color.border);
const error = role(theme.color.red);
const errorSurface = role(theme.color.redSurface);

/**
 * Material 3 roles for every Compose host.
 *
 * `colorScheme="dark"` still follows the wallpaper on Android 12+. These
 * roles keep the accent, surfaces and errors on the foam-dark palette.
 */
export const foamMaterialColorOverrides = {
  primary: accent,
  onPrimary: onAccent,
  primaryContainer: accentSurface,
  onPrimaryContainer: text,
  inversePrimary: accentPress,
  secondary: accent,
  onSecondary: onAccent,
  secondaryContainer: accentSurface,
  onSecondaryContainer: text,
  tertiary: accent,
  onTertiary: onAccent,
  tertiaryContainer: accentSurface,
  onTertiaryContainer: text,
  background: canvas,
  onBackground: text,
  surface,
  onSurface: text,
  surfaceVariant: surfaceRaised,
  onSurfaceVariant: textSecondary,
  surfaceTint: surface,
  inverseSurface: text,
  inverseOnSurface: canvas,
  error,
  onError: onAccent,
  errorContainer: errorSurface,
  onErrorContainer: text,
  outline,
  outlineVariant: outline,
  scrim: role(theme.color.scrim),
  surfaceBright: surfaceRaised,
  surfaceDim: canvas,
  surfaceContainer: surface,
  surfaceContainerHigh: surfaceRaised,
  surfaceContainerHighest: surfaceRaised,
  surfaceContainerLow: surfaceSunken,
  surfaceContainerLowest: canvas,
  primaryFixed: accent,
  primaryFixedDim: accentPress,
  onPrimaryFixed: canvas,
  onPrimaryFixedVariant: text,
  secondaryFixed: accent,
  secondaryFixedDim: accentPress,
  onSecondaryFixed: canvas,
  onSecondaryFixedVariant: text,
  tertiaryFixed: accent,
  tertiaryFixedDim: accentPress,
  onTertiaryFixed: canvas,
  onTertiaryFixedVariant: text,
} satisfies Partial<MaterialColors>;
