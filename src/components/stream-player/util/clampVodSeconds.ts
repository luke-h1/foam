export function clampVodSeconds(seconds: number, duration: number): number {
  return Math.max(0, Math.min(seconds, duration));
}
