import type { ShouldNudgeDuoTabBarOptions } from '@app/utils/navigation/shouldNudgeDuoTabBar';

const DUO_INNER_DISPLAY_MIN_WIDTH = 600;

interface GetBottomTabOverflowOptions extends ShouldNudgeDuoTabBarOptions {
  contextTabBarHeight: number | undefined;
  fallbackTabBarHeight: number;
}

export function getBottomTabOverflow({
  contextTabBarHeight,
  fallbackTabBarHeight,
  hingePresent,
  platform,
  windowHeight,
  windowWidth,
}: GetBottomTabOverflowOptions): number {
  if (contextTabBarHeight != null) {
    return contextTabBarHeight;
  }

  const isDuoInnerPortrait =
    windowHeight > windowWidth && windowWidth >= DUO_INNER_DISPLAY_MIN_WIDTH;

  if (platform === 'ios' && hingePresent && !isDuoInnerPortrait) {
    return 0;
  }

  return fallbackTabBarHeight;
}
