import { Image as ExpoImage } from 'expo-image';

import { createMenuEmote } from '@app/components/chat/components/emote-sheet/__tests__/__fixtures__/emoteMenuData.fixture';
import { preloadEmotes } from '@app/utils/image/preloadEmotes';

import { prefetchEmotePickerImages } from '../prefetchEmotePickerImages';

const prefetchMock = jest.spyOn(ExpoImage, 'prefetch').mockResolvedValue(true);

const warmedUrls = () =>
  prefetchMock.mock.calls.flatMap(([urls]) =>
    Array.isArray(urls) ? urls : [urls],
  );

beforeEach(() => {
  prefetchMock.mockClear();
});

describe('prefetchEmotePickerImages', () => {
  test('warms the picker display URL into the disk cache only', async () => {
    const emote = createMenuEmote('warm-1', 'warm-1', '7TV Global');

    await prefetchEmotePickerImages([emote]);

    expect(prefetchMock.mock.calls).toEqual([
      [['https://cdn.example.com/warm-1.webp'], 'disk'],
    ]);
  });

  test('deduplicates emotes that resolve to the same URL', async () => {
    const emote = createMenuEmote('warm-2', 'warm-2', '7TV Global');

    await prefetchEmotePickerImages([emote, emote]);

    expect(warmedUrls()).toEqual(['https://cdn.example.com/warm-2.webp']);
  });

  test('shares pending and completed downloads with chat rows', async () => {
    const emote = createMenuEmote('shared', 'shared', '7TV Global');
    const options = { disableAnimations: false };

    await Promise.all([
      prefetchEmotePickerImages([emote]),
      preloadEmotes([emote], options),
    ]);

    await preloadEmotes([emote], options);

    expect(warmedUrls()).toEqual([emote.url]);
  });

  test.each(['false', 'rejection'])(
    'chat retries after a shared picker failure (%s)',
    async failure => {
      const emote = createMenuEmote(failure, 'Wave', '7TV Global');

      if (failure === 'false') {
        prefetchMock.mockResolvedValueOnce(false);
      } else {
        prefetchMock.mockRejectedValueOnce(new Error('offline'));
      }

      await Promise.all([
        prefetchEmotePickerImages([emote]),
        preloadEmotes([emote], { disableAnimations: false }),
      ]);

      expect(warmedUrls()).toEqual([emote.url, emote.url]);
    },
  );

  test('stops after the current batch when the channel changes', async () => {
    const controller = new AbortController();

    const emotes = Array.from({ length: 8 }, (_, index) =>
      createMenuEmote(`abort-${index}`, 'Wave', '7TV Global'),
    );

    const pending = prefetchEmotePickerImages(emotes, controller.signal);
    controller.abort();
    await pending;

    expect(warmedUrls()).toEqual(emotes.slice(0, 4).map(emote => emote.url));
  });

  test('does nothing when the signal is already aborted', async () => {
    const controller = new AbortController();
    controller.abort();

    await prefetchEmotePickerImages(
      [createMenuEmote('warm-3', 'warm-3', '7TV Global')],
      controller.signal,
    );

    expect(prefetchMock).not.toHaveBeenCalled();
  });
});
