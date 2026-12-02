import { getOverlayLayout } from '../getOverlayLayout';

const NOTCH_INSETS = { bottom: 21, left: 47, right: 47, top: 0 };

describe('getOverlayLayout', () => {
  test('portrait ignores the safe area', () => {
    expect(getOverlayLayout(NOTCH_INSETS, false)).toEqual({
      bottomOffset: 8,
      edgePadding: 12,
      headerTopOffset: 12,
      edgePaddingStyle: { paddingHorizontal: 12 },
      isPortrait: true,
    });
  });

  test('landscape clears the safe area', () => {
    expect(getOverlayLayout(NOTCH_INSETS, true)).toEqual({
      bottomOffset: 33,
      edgePadding: 20,
      headerTopOffset: 8,
      edgePaddingStyle: { paddingHorizontal: 20 },
      isPortrait: false,
    });
  });

  test('landscape clears a top inset', () => {
    expect(getOverlayLayout({ ...NOTCH_INSETS, top: 59 }, true)).toEqual({
      bottomOffset: 33,
      edgePadding: 20,
      headerTopOffset: 67,
      edgePaddingStyle: { paddingHorizontal: 20 },
      isPortrait: false,
    });
  });

  test('landscape with no insets', () => {
    expect(
      getOverlayLayout({ bottom: 0, left: 0, right: 0, top: 0 }, true),
    ).toEqual({
      bottomOffset: 12,
      edgePadding: 20,
      headerTopOffset: 8,
      edgePaddingStyle: { paddingHorizontal: 20 },
      isPortrait: false,
    });
  });
});
