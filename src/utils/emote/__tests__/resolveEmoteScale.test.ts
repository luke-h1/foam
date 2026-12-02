import { getChatRowAnimatedEmoteScale } from '@app/utils/emote/resolveEmoteScale';

test('a 3x screen', () => {
  expect(getChatRowAnimatedEmoteScale(3)).toBe('3x');
});

test('an Android xxhdpi screen', () => {
  expect(getChatRowAnimatedEmoteScale(2.75)).toBe('3x');
});

test('a 2x screen', () => {
  expect(getChatRowAnimatedEmoteScale(2)).toBe('2x');
});

test('a 1x screen', () => {
  expect(getChatRowAnimatedEmoteScale(1)).toBe('2x');
});
