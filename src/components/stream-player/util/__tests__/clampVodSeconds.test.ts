import { clampVodSeconds } from '../clampVodSeconds';

describe('clampVodSeconds', () => {
  test('a position inside the video', () => {
    expect(clampVodSeconds(65, 3600)).toEqual(65);
  });

  test('a position before the start', () => {
    expect(clampVodSeconds(-6, 3600)).toEqual(0);
  });

  test('the start', () => {
    expect(clampVodSeconds(0, 3600)).toEqual(0);
  });

  test('a position just after the start', () => {
    expect(clampVodSeconds(0.1, 3600)).toEqual(0.1);
  });

  test('a position just before the end', () => {
    expect(clampVodSeconds(3599.9, 3600)).toEqual(3599.9);
  });

  test('the end', () => {
    expect(clampVodSeconds(3600, 3600)).toEqual(3600);
  });

  test('a position past the end', () => {
    expect(clampVodSeconds(3605, 3600)).toEqual(3600);
  });
});
