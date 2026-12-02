import { getOverlayLayout } from '../getOverlayLayout';

const NOTCH_INSETS = { bottom: 21, left: 47, right: 47, top: 0 };

const PORTRAIT_LAYOUT = {
  bottomOffset: 8,
  edgePadding: 12,
  headerTopOffset: 12,
  horizontalInsetStyle: {
    paddingHorizontal: 0,
    paddingLeft: 12,
    paddingRight: 12,
  },
  isPortrait: true,
};

const NOTCH_LANDSCAPE_LAYOUT = {
  bottomOffset: 33,
  edgePadding: 20,
  headerTopOffset: 8,
  horizontalInsetStyle: {
    paddingHorizontal: 0,
    paddingLeft: 20,
    paddingRight: 20,
  },
  isPortrait: false,
};

describe('getOverlayLayout', () => {
  test('a portrait window', () => {
    expect(
      getOverlayLayout({
        insets: { bottom: 34, left: 0, right: 0, top: 59 },
        windowHeight: 852,
        windowWidth: 393,
      }),
    ).toEqual(PORTRAIT_LAYOUT);
  });

  test('a landscape window', () => {
    expect(
      getOverlayLayout({
        insets: NOTCH_INSETS,
        windowHeight: 393,
        windowWidth: 852,
      }),
    ).toEqual(NOTCH_LANDSCAPE_LAYOUT);
  });

  test('a square window', () => {
    expect(
      getOverlayLayout({
        insets: NOTCH_INSETS,
        windowHeight: 600,
        windowWidth: 600,
      }),
    ).toEqual(PORTRAIT_LAYOUT);
  });

  test('a window one point taller than wide', () => {
    expect(
      getOverlayLayout({
        insets: NOTCH_INSETS,
        windowHeight: 601,
        windowWidth: 600,
      }),
    ).toEqual(PORTRAIT_LAYOUT);
  });

  test('a window one point wider than tall', () => {
    expect(
      getOverlayLayout({
        insets: NOTCH_INSETS,
        windowHeight: 600,
        windowWidth: 601,
      }),
    ).toEqual(NOTCH_LANDSCAPE_LAYOUT);
  });

  test('a landscape screen whose window still reports portrait', () => {
    expect(
      getOverlayLayout({
        insets: NOTCH_INSETS,
        isLandscape: true,
        windowHeight: 852,
        windowWidth: 393,
      }),
    ).toEqual(NOTCH_LANDSCAPE_LAYOUT);
  });

  test('a portrait screen whose window still reports landscape', () => {
    expect(
      getOverlayLayout({
        insets: NOTCH_INSETS,
        isLandscape: false,
        windowHeight: 393,
        windowWidth: 852,
      }),
    ).toEqual(PORTRAIT_LAYOUT);
  });

  test('a landscape window with no insets', () => {
    expect(
      getOverlayLayout({
        insets: { bottom: 0, left: 0, right: 0, top: 0 },
        windowHeight: 393,
        windowWidth: 852,
      }),
    ).toEqual({
      bottomOffset: 12,
      edgePadding: 20,
      headerTopOffset: 8,
      horizontalInsetStyle: {
        paddingHorizontal: 0,
        paddingLeft: 20,
        paddingRight: 20,
      },
      isPortrait: false,
    });
  });
});
