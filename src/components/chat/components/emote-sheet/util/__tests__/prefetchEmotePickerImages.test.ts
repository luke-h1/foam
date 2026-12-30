import { Image as ExpoImage } from 'expo-image';

import { createMenuEmote } from '@app/components/chat/components/emote-sheet/__tests__/__fixtures__/emoteMenuData.fixture';
import {
  prefetchChatEmoteBatch,
  prefetchEmoteBatch,
} from '@app/lib/expo-image/prefetchEmoteBatch';
import { preferences$ } from '@app/store/preference-store';
import { preloadEmotes } from '@app/utils/image/preloadEmotes';

import { prefetchEmotePickerImages } from '../prefetchEmotePickerImages';

const prefetchMock = jest.mocked(ExpoImage.prefetch);

beforeEach(() => {
  prefetchMock.mockReset().mockResolvedValue(true);
});

describe('prefetchChatEmoteBatch', () => {
  test('only failed and new URLs need a download after concurrent picker requests', async () => {
    prefetchMock.mockResolvedValueOnce(false);
    const skippedPrefetch = prefetchEmoteBatch(['failed']);
    const successfulPrefetch = prefetchEmoteBatch(['loaded']);

    expect(await prefetchChatEmoteBatch(['loaded', 'failed', 'chat'])).toBe(
      true,
    );
    await Promise.all([skippedPrefetch, successfulPrefetch]);

    expect(prefetchMock.mock.calls).toEqual([
      [['failed'], 'disk'],
      [['loaded'], 'disk'],
      [['failed', 'chat'], 'disk'],
    ]);
  });
});

describe('prefetchEmotePickerImages', () => {
  test('an empty picker', async () => {
    await prefetchEmotePickerImages([]);

    expect(prefetchMock.mock.calls).toEqual([]);
  });

  test.each(['', 'file:///local.webp', 'data:image/png;base64,AAAA'])(
    'a non-network URL "%s"',
    async url => {
      await prefetchEmotePickerImages([
        createMenuEmote('local', 'Wave', '7TV Global', { url }),
      ]);

      expect(prefetchMock.mock.calls).toEqual([]);
    },
  );

  test('animations disabled', async () => {
    const previousDisableEmoteAnimations =
      preferences$.disableEmoteAnimations.peek();
    const staticUrl = 'https://cdn.example.com/still.png';
    preferences$.disableEmoteAnimations.set(true);

    try {
      await prefetchEmotePickerImages([
        createMenuEmote('animated', 'Wave', '7TV Global', {
          static_url: staticUrl,
        }),
      ]);

      expect(prefetchMock.mock.calls).toEqual([[[staticUrl], 'disk']]);
    } finally {
      preferences$.disableEmoteAnimations.set(previousDisableEmoteAnimations);
    }
  });

  test('a rejected batch followed by a partial batch', async () => {
    const emotes = ['a', 'b', 'c', 'd', 'e'].map(id =>
      createMenuEmote(id, 'Wave', '7TV Global'),
    );
    const urls = emotes.map(emote => emote.url);
    prefetchMock.mockRejectedValueOnce(new Error('offline'));

    await prefetchEmotePickerImages(emotes);

    expect(prefetchMock.mock.calls).toEqual([
      [urls.slice(0, 4), 'disk'],
      [urls.slice(4), 'disk'],
    ]);
  });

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

    expect(prefetchMock.mock.calls).toEqual([
      [['https://cdn.example.com/warm-2.webp'], 'disk'],
    ]);
  });

  test('shares pending and completed downloads with chat rows', async () => {
    const emote = createMenuEmote('shared', 'shared', '7TV Global');
    const options = { disableAnimations: false };

    await Promise.all([
      prefetchEmotePickerImages([emote]),
      preloadEmotes([emote], options),
    ]);

    await preloadEmotes([emote], options);

    expect(prefetchMock.mock.calls).toEqual([[[emote.url], 'disk']]);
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

      expect(prefetchMock.mock.calls).toEqual([
        [[emote.url], 'disk'],
        [[emote.url], 'disk'],
      ]);
    },
  );

  test('stops after the current batch when the channel changes', async () => {
    const controller = new AbortController();

    const emotes = Array.from({ length: 5 }, (_, index) =>
      createMenuEmote(`abort-${index}`, 'Wave', '7TV Global'),
    );

    const pendingPrefetch = prefetchEmotePickerImages(
      emotes,
      controller.signal,
    );

    controller.abort();
    await pendingPrefetch;

    expect(prefetchMock.mock.calls).toEqual([
      [emotes.slice(0, 4).map(emote => emote.url), 'disk'],
    ]);
  });

  test('does nothing when the signal is already aborted', async () => {
    const controller = new AbortController();
    controller.abort();

    await prefetchEmotePickerImages(
      [createMenuEmote('warm-3', 'warm-3', '7TV Global')],
      controller.signal,
    );

    expect(prefetchMock.mock.calls).toEqual([]);
  });
});
