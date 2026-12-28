import { Easing } from 'react-native-reanimated';

/**
 * Anything a finger moved settles with a spring, never a timing curve.
 *
 * Reanimated animations follow the system Reduce Motion setting by default.
 * Looping motion must also check `useReducedMotion()` and stop.
 */
export const spring = {
  responsive: { damping: 28, stiffness: 320, mass: 0.8 },
  gentle: { damping: 22, stiffness: 240, mass: 0.55 },
} as const;

export const pressMinScale = 0.97;

export const pressAnimation = {
  duration: 110,
  easing: Easing.bezier(0.23, 1, 0.32, 1),
} as const;
