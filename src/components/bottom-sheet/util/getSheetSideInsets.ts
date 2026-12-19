export const ANDROID_SHEET_MAX_WIDTH = 640;

interface GetSheetSideInsetsOptions {
  left: number;
  platform: string;
  right: number;
  windowWidth: number;
}

interface SheetSideInsets {
  left: number;
  right: number;
}

/**
 * The Android sheet is centred and at most 640dp wide, so a screen-edge inset
 * only matters for the part that reaches under the sheet.
 */
export function getSheetSideInsets({
  left,
  platform,
  right,
  windowWidth,
}: GetSheetSideInsetsOptions): SheetSideInsets {
  if (platform !== 'android') {
    return { left, right };
  }

  const sheetMargin = Math.max(0, (windowWidth - ANDROID_SHEET_MAX_WIDTH) / 2);

  return {
    left: Math.max(0, left - sheetMargin),
    right: Math.max(0, right - sheetMargin),
  };
}
