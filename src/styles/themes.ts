import { Platform } from 'react-native';

import * as Device from 'expo-device';

const SPACE_SCALE = 1.4;
const FONT_SCALE = 1.4;

const isIpad = Device.osName === 'iPadOS';

const spaceScale = (value: number) =>
  isIpad ? Math.round(value * SPACE_SCALE) : value;

const fontScale = (value: number) =>
  isIpad ? Math.round(value * FONT_SCALE) : value;

export type Theme = 'foam-dark';

export const theme = {
  /**
   * Colours are `#RRGGBB` or `#RRGGBBAA`, because the Compose palette in
   * `compose-material-colors.ts` accepts only hex.
   */
  color: {
    background: '#000000',
    surface: '#1C1C1E',
    surfaceElevated: '#2C2C2E',
    fill: '#FFFFFF0F',
    border: '#FFFFFF1A',
    text: '#F5F5F7',
    textSecondary: '#98989F',
    accent: '#2E86FF',
    accentPressed: '#5AA1FF',
    accentSurface: '#2E86FF29',
    onAccent: '#FFFFFF',
    red: '#FF6166',
    redSurface: '#FF61661F',
    scrim: '#000000B8',
    ripple: '#FFFFFF1F',
    /**
     * Android paints `selectionColor` behind the glyphs, so keep it translucent or selected text is unreadable.
     */
    textSelection: '#2E86FF66',
    twitch: '#9147FF',
  },

  space4: spaceScale(4),
  space8: spaceScale(8),
  space12: spaceScale(12),
  space16: spaceScale(16),
  space24: spaceScale(24),
  space32: spaceScale(32),
  space48: spaceScale(48),

  /**
   * Smallest side of anything the user can press.
   */
  touchTarget: Platform.OS === 'android' ? 48 : 44,

  fontScale,

  /**
   * Corner radii: `sm` for badges and small chips, `md` for thumbnails and
   * controls, `lg` for cards and tiles, `xl` for sheets and `full` for pill
   * buttons and avatars. Pair each with `borderCurve: 'continuous'`.
   */
  radius: {
    sm: 6,
    md: 12,
    lg: 16,
    xl: 28,
    full: 999,
  },

  /**
   * Shadow for UI that floats over content, such as banners, floating buttons
   * and toasts. Lists, rows and cards have no shadow.
   */
  elevation: {
    floating: '0 8px 24px rgba(0, 0, 0, 0.5)',
  },
} as const;
