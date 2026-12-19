import { getSheetSideInsets } from '../util/getSheetSideInsets';

describe('getSheetSideInsets', () => {
  test('keeps the insets on iOS', () => {
    expect(
      getSheetSideInsets({
        left: 48,
        platform: 'ios',
        right: 48,
        windowWidth: 932,
      }),
    ).toEqual({ left: 48, right: 48 });
  });

  test('drops an Android inset that the sheet margin already clears', () => {
    expect(
      getSheetSideInsets({
        left: 32,
        platform: 'android',
        right: 0,
        windowWidth: 792,
      }),
    ).toEqual({ left: 0, right: 0 });
  });

  test('keeps the part of an Android inset that reaches under the sheet', () => {
    expect(
      getSheetSideInsets({
        left: 50,
        platform: 'android',
        right: 0,
        windowWidth: 700,
      }),
    ).toEqual({ left: 20, right: 0 });
  });

  test('keeps the full Android inset when the sheet fills the width', () => {
    expect(
      getSheetSideInsets({
        left: 0,
        platform: 'android',
        right: 24,
        windowWidth: 412,
      }),
    ).toEqual({ left: 0, right: 24 });
  });
});
