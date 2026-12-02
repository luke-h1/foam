import { PixelRatio } from 'react-native';

import {
  getChatRowAnimatedEmoteUrl,
  getChatRowEmoteUrl,
  getChatRowStaticEmoteUrl,
} from '@app/utils/emote/chatRowEmoteUrl';

const variants = {
  animated: {
    '1x': 'https://cdn.example.test/a/1x.webp',
    '2x': 'https://cdn.example.test/a/2x.webp',
    '3x': 'https://cdn.example.test/a/3x.webp',
    '4x': 'https://cdn.example.test/a/4x.webp',
  },
  static: {
    '3x': 'https://cdn.example.test/s/3x.webp',
    '4x': 'https://cdn.example.test/s/4x.webp',
  },
};

beforeEach(() => {
  jest.spyOn(PixelRatio, 'get').mockReturnValue(3);
});

test('takes the 3x variant when the provider has one', () => {
  const emote = {
    image_variants: variants,
    url: 'https://cdn.example.test/a/4x.webp',
    static_url: 'https://cdn.example.test/s/4x.webp',
  };

  expect(getChatRowAnimatedEmoteUrl(emote)).toBe(
    'https://cdn.example.test/a/3x.webp',
  );

  expect(getChatRowStaticEmoteUrl(emote)).toBe(
    'https://cdn.example.test/s/3x.webp',
  );
});

test('takes the 2x animated variant on a 2x screen', () => {
  jest.spyOn(PixelRatio, 'get').mockReturnValue(2);

  const emote = {
    image_variants: variants,
    url: 'https://cdn.example.test/a/4x.webp',
    static_url: 'https://cdn.example.test/s/4x.webp',
  };

  expect(getChatRowAnimatedEmoteUrl(emote)).toBe(
    'https://cdn.example.test/a/2x.webp',
  );

  expect(getChatRowStaticEmoteUrl(emote)).toBe(
    'https://cdn.example.test/s/3x.webp',
  );
});

test('falls back to 3x on a 2x screen when there is no 2x slot', () => {
  jest.spyOn(PixelRatio, 'get').mockReturnValue(2);

  expect(
    getChatRowAnimatedEmoteUrl({
      image_variants: {
        animated: {
          '3x': 'https://cdn.example.test/a/3x.webp',
          '4x': 'https://cdn.example.test/a/4x.webp',
        },
      },
      url: 'https://cdn.example.test/a/4x.webp',
    }),
  ).toBe('https://cdn.example.test/a/3x.webp');
});

test('keeps the canonical url when there is no 3x slot', () => {
  const emote = {
    image_variants: {
      animated: { '4x': 'https://cdn.example.test/a/4x.webp' },
    },
    url: 'https://cdn.example.test/a/4x.webp',
    static_url: 'https://cdn.example.test/s/4x.webp',
  };

  expect(getChatRowAnimatedEmoteUrl(emote)).toBe(
    'https://cdn.example.test/a/4x.webp',
  );

  expect(getChatRowStaticEmoteUrl(emote)).toBe(
    'https://cdn.example.test/s/4x.webp',
  );
});

test('keeps a missing static url missing', () => {
  expect(
    getChatRowStaticEmoteUrl({ image_variants: variants, url: 'x' }),
  ).toBeUndefined();
});

test('prefers the static url when animations are off', () => {
  expect(
    getChatRowEmoteUrl(
      {
        image_variants: variants,
        url: 'https://cdn.example.test/a/4x.webp',
        static_url: 'https://cdn.example.test/s/4x.webp',
      },
      { disableAnimations: true },
    ),
  ).toBe('https://cdn.example.test/s/3x.webp');
});
