import type { ReactNode } from 'react';

import { act, renderHook, waitFor } from '@testing-library/react-native';
import { Image } from 'expo-image';

import {
  createSevenTvEmote,
  createTwitchEmote,
} from '@app/components/chat/__tests__/__fixtures__/chatFactories.fixture';
import { prefetchFirstProviderOnChange } from '@app/components/chat/components/emote-sheet/util/prefetchEmotePickerImages';
import { useChatEmoteLoader } from '@app/components/chat/hooks/use-chat-emote-loader';
import {
  createLoggedInAuthContextValue,
  createLoggedOutAuthContextValue,
  createTestUser,
} from '@app/context/__tests__/__fixtures__/auth-context.fixture';
import { AuthContextTestProvider } from '@app/context/AuthContext';
import { sevenTvService } from '@app/services/seven-tv-service';
import { twitchEmoteService } from '@app/services/twitch-emote-service';
import { abortCurrentLoad } from '@app/store/chat/actions/channel-load';
import { clearGlobalResourceCache } from '@app/store/chat/actions/channel-resources';
import { clearMessages } from '@app/store/chat/actions/messages';
import {
  clearPersonalEmotesCache,
  fetchUserPersonalEmotes,
} from '@app/store/chat/actions/personal-emotes';
import { chatStore$ } from '@app/store/chat/observables/chat-store';
import {
  makeEmptyEmoteData,
  makeEmptyGlobalCacheData,
} from '@app/store/chat/types/constants';
import { preferences$ } from '@app/store/preference-store';
import { flushChatStoreTimers } from '@app/test/chat-store-teardown';
import { stubEmoteProviderServices } from '@app/test/emote-provider-services';
import { DefaultWrapper } from '@app/test/render';
import { silenceLogger } from '@app/test/silence-logger';
import * as preloadEmotesModule from '@app/utils/image/preloadEmotes';
import { runWhenIdle } from '@app/utils/runWhenIdle';

const channelEmote = createSevenTvEmote({ id: 'channel-7tv', name: 'Wave' });
const loadedEmote = createSevenTvEmote({ id: 'loaded-7tv', name: 'Fresh' });

const mockPreloadChannelEmotes = jest
  .spyOn(preloadEmotesModule, 'preloadChannelEmotes')
  .mockResolvedValue(undefined);

const mockPreloadGlobalEmotes = jest
  .spyOn(preloadEmotesModule, 'preloadGlobalEmotes')
  .mockResolvedValue(undefined);

silenceLogger();

let mockGetChannelEmotes: jest.SpiedFunction<
  typeof twitchEmoteService.getChannelEmotes
>;

let mockGetEmoteSetId: jest.SpiedFunction<typeof sevenTvService.getEmoteSetId>;

function SignedInWrapper({ children }: { children: ReactNode }) {
  const authContext = createLoggedInAuthContextValue({
    user: createTestUser({ id: 'viewer-id' }),
  });

  return (
    <AuthContextTestProvider {...authContext}>
      {children}
    </AuthContextTestProvider>
  );
}

function seedFreshChannelCache() {
  const now = Date.now();

  chatStore$.persisted.channelCaches.set({
    'channel-1': {
      ...makeEmptyEmoteData(),
      lastUpdated: now,
      badgesLastUpdated: now,
      sevenTvEmoteSetId: 'set-1',
      sevenTvChannelEmotes: [channelEmote],
      twitchSubscriberEmotesUserId: 'viewer-id',
    },
  });

  chatStore$.persisted.globalCaches.set({
    ...makeEmptyGlobalCacheData(),
    lastUpdated: now,
    twitchGlobalEmotes: [createTwitchEmote({ id: 'global-twitch' })],
  });
}

function fakeProviderServices() {
  const providers = stubEmoteProviderServices();

  mockGetEmoteSetId = providers.getEmoteSetId.mockResolvedValue('set-2');
  providers.getSanitisedEmoteSet.mockResolvedValue([loadedEmote]);
  mockGetChannelEmotes = providers.getChannelEmotes;
}

const channelCache = () => chatStore$.persisted.channelCaches['channel-1'];

const preloadedChannelEmoteIds = () =>
  mockPreloadChannelEmotes.mock.calls.map(([emoteData]) =>
    (emoteData.sevenTvChannelEmotes ?? []).map(emote => emote.id),
  );

describe('useChatEmoteLoader', () => {
  const prefetchMock = jest.mocked(Image.prefetch);
  const requestedUrls = () => prefetchMock.mock.calls.flatMap(([urls]) => urls);

  function renderLoader() {
    return renderHook(() => useChatEmoteLoader({ channelId: 'channel-1' }), {
      wrapper: SignedInWrapper,
    });
  }

  beforeEach(() => {
    prefetchMock.mockResolvedValue(true);
    jest.clearAllMocks();
    clearMessages();
    clearPersonalEmotesCache();
    clearGlobalResourceCache();
    chatStore$.currentChannelId.set(null);
    chatStore$.loadingState.set('IDLE');
    fakeProviderServices();
    seedFreshChannelCache();
  });

  describe('prefetchFirstProviderOnChange', () => {
    let controller: AbortController;

    beforeEach(() => {
      controller = new AbortController();
      chatStore$.currentChannelId.set('channel-1');
    });

    afterEach(() => {
      controller.abort();
    });

    const waitForIdle = () =>
      new Promise<void>(resolve => {
        runWhenIdle(resolve);
      });

    test('personal emotes when 7TV is disabled', async () => {
      const previousShow7TvEmotes = preferences$.show7TvEmotes.peek();
      const twitchUrl = 'https://cdn.example.test/twitch-only.webp';

      chatStore$.persisted.globalCaches.twitchGlobalEmotes.set([
        createTwitchEmote({ id: 'twitch-only', url: twitchUrl }),
      ]);

      jest
        .mocked(sevenTvService.getPersonalEmoteSet)
        .mockResolvedValueOnce([channelEmote]);

      await fetchUserPersonalEmotes('viewer-id', 'channel-1');
      preferences$.show7TvEmotes.set(false);

      try {
        prefetchFirstProviderOnChange(
          'channel-1',
          'viewer-id',
          controller.signal,
        );
        await waitForIdle();

        expect(prefetchMock.mock.calls).toEqual([[[twitchUrl], 'disk']]);
      } finally {
        preferences$.show7TvEmotes.set(previousShow7TvEmotes);
      }
    });

    test('a channel switch before idle', async () => {
      prefetchFirstProviderOnChange(
        'channel-1',
        'viewer-id',
        controller.signal,
      );
      chatStore$.currentChannelId.set('channel-2');
      await waitForIdle();

      expect(prefetchMock.mock.calls).toEqual([]);
    });

    test('an abort before idle and a later profile update', async () => {
      prefetchFirstProviderOnChange(
        'channel-1',
        'viewer-id',
        controller.signal,
      );
      controller.abort();
      channelCache()?.twitchSubscriberChannelProfiles.set({});
      await waitForIdle();

      expect(prefetchMock.mock.calls).toEqual([]);
    });

    test('a channel with no providers', async () => {
      chatStore$.persisted.channelCaches.set({});

      prefetchFirstProviderOnChange(
        'channel-1',
        'viewer-id',
        controller.signal,
      );
      await waitForIdle();

      expect(prefetchMock.mock.calls).toEqual([]);
    });
  });

  test('loads the cached channel on mount and preloads its emotes', async () => {
    const { result } = renderLoader();

    expect(result.current.status).toBe('loading');

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });

    expect(result.current.sevenTvEmoteSetId).toBe('set-1');

    expect(chatStore$.currentChannelId.peek()).toBe('channel-1');

    expect(mockGetChannelEmotes).not.toHaveBeenCalled();

    expect(mockPreloadGlobalEmotes).toHaveBeenCalledTimes(1);

    expect(preloadedChannelEmoteIds()).toEqual([['channel-7tv']]);
  });

  test('prefetches the first 32 picker images before the menu opens', async () => {
    const emotes = Array.from({ length: 40 }, (_, index) =>
      createSevenTvEmote({
        id: String(index),
        image_variants: {
          animated: {
            '2x': `https://cdn.example.test/${index}/2x.webp`,
            '3x': `https://cdn.example.test/${index}/3x.webp`,
          },
        },
      }),
    );

    channelCache()?.sevenTvChannelEmotes.set(emotes);

    renderLoader();

    await waitFor(() => {
      expect(requestedUrls()).toEqual(
        emotes
          .slice(0, 32)
          .map(emote => emote.image_variants?.animated?.['2x']),
      );
    });
  });

  test('warms personal emotes that arrive after the channel preload', async () => {
    jest.mocked(sevenTvService.getSanitisedEmoteSet).mockResolvedValue([]);

    const channelUrl = 'https://cdn.example.test/channel.webp';

    channelCache()?.sevenTvChannelEmotes.set([
      createSevenTvEmote({ id: 'channel', url: channelUrl }),
    ]);

    const personalEmoteUrl = 'https://cdn.example.test/personal.webp';
    const personalEmote = createSevenTvEmote({
      id: 'personal',
      image_variants: { animated: { '2x': personalEmoteUrl } },
    });
    let resolvePersonalEmotes = () => {};

    jest.mocked(sevenTvService.getPersonalEmoteSet).mockImplementationOnce(
      () =>
        new Promise(resolve => {
          resolvePersonalEmotes = () => resolve([personalEmote]);
        }),
    );

    renderLoader();

    await waitFor(() => expect(requestedUrls()).toEqual([channelUrl]));
    resolvePersonalEmotes();

    await waitFor(() =>
      expect(requestedUrls()).toEqual([channelUrl, personalEmoteUrl]),
    );
  });

  test('warms the new first row when subscriber profiles change the order', async () => {
    const cache = channelCache();

    const emotes = Array.from({ length: 33 }, (_, index) =>
      createTwitchEmote({
        id: String(index),
        owner_id: index === 32 ? 'last' : 'first',
        url: `https://cdn.example.test/sub-${index}.webp`,
      }),
    );

    jest.mocked(sevenTvService.getSanitisedEmoteSet).mockResolvedValue([]);
    cache?.sevenTvChannelEmotes.set([]);
    cache?.twitchSubscriberEmotes.set(emotes);

    renderLoader();

    await waitFor(() =>
      expect(requestedUrls()).toEqual(
        emotes.slice(0, 32).map(emote => emote.url),
      ),
    );

    act(() => {
      cache?.twitchSubscriberChannelProfiles.set({
        last: { name: 'Alpha', profileImageUrl: '' },
        first: { name: 'Zulu', profileImageUrl: '' },
      });
    });

    await waitFor(() =>
      expect(requestedUrls()).toEqual(emotes.map(emote => emote.url)),
    );
  });

  test('warms the selected provider and image variant after preference changes', async () => {
    const animatedUrl = 'https://cdn.example.test/animated.webp';
    const staticUrl = 'https://cdn.example.test/still.webp';
    const twitchUrl = 'https://cdn.example.test/twitch.webp';

    channelCache()?.sevenTvChannelEmotes.set([
      createSevenTvEmote({
        image_variants: {
          animated: { '2x': animatedUrl },
          static: { '2x': staticUrl },
        },
      }),
    ]);

    channelCache()?.twitchChannelEmotes.set([
      createTwitchEmote({ url: twitchUrl }),
    ]);

    const { unmount } = renderLoader();

    try {
      await waitFor(() => expect(requestedUrls()).toContain(animatedUrl));
      act(() => {
        preferences$.disableEmoteAnimations.set(true);
      });
      await waitFor(() => expect(requestedUrls()).toContain(staticUrl));
      act(() => {
        preferences$.show7TvEmotes.set(false);
      });
      await waitFor(() => expect(requestedUrls()).toContain(twitchUrl));
    } finally {
      unmount();
      preferences$.assign({
        disableEmoteAnimations: false,
        show7TvEmotes: true,
      });
    }
  });

  test.each(['active', 'inactive'])(
    'refreshes personal and subscriber emotes when the account changes while the channel is %s',
    async state => {
      let viewerId: string | undefined = 'viewer-id';

      function ViewerAuthProvider({ children }: { children: ReactNode }) {
        const auth = viewerId
          ? createLoggedInAuthContextValue({
              user: createTestUser({ id: viewerId }),
            })
          : createLoggedOutAuthContextValue();

        return (
          <AuthContextTestProvider {...auth}>
            {children}
          </AuthContextTestProvider>
        );
      }

      const personalUrl = (id: string) =>
        `https://cdn.example.test/${state}/${id}.webp`;

      jest
        .mocked(sevenTvService.getPersonalEmoteSet)
        .mockImplementation(async id => [
          createSevenTvEmote({
            id,
            image_variants: { animated: { '2x': personalUrl(id) } },
          }),
        ]);

      jest
        .mocked(twitchEmoteService.getSubscriberEmotes)
        .mockResolvedValue([createTwitchEmote({ id: 'new-sub' })]);

      const { rerender } = renderHook(
        (channelId: string) => useChatEmoteLoader({ channelId }),
        { initialProps: 'channel-1', wrapper: ViewerAuthProvider },
      );

      await waitFor(() =>
        expect(requestedUrls()).toContain(personalUrl('viewer-id')),
      );

      if (state === 'inactive') {
        rerender('');
      }

      viewerId = 'new-viewer';

      if (state === 'inactive') {
        rerender('');
      }

      rerender('channel-1');
      await waitFor(() =>
        expect(requestedUrls()).toContain(personalUrl('new-viewer')),
      );

      expect(
        channelCache()
          ?.twitchSubscriberEmotes.peek()
          .map(emote => emote.id),
      ).toEqual(['new-sub']);

      viewerId = undefined;
      rerender('channel-1');

      await waitFor(() =>
        expect(channelCache()?.twitchSubscriberEmotes.peek()).toEqual([]),
      );

      expect(
        channelCache()?.twitchSubscriberEmotesUserId.peek(),
      ).toBeUndefined();
    },
  );

  test('does not load without a channel id', () => {
    const { result } = renderHook(() => useChatEmoteLoader({ channelId: '' }), {
      wrapper: SignedInWrapper,
    });

    expect(result.current.status).toBe('idle');

    expect(chatStore$.loadingState.peek()).toBe('IDLE');
  });

  test('refetch downloads the channel again for the signed-in viewer', async () => {
    const { result } = renderLoader();

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });

    await act(async () => {
      await result.current.refetch();
    });

    expect(result.current.status).toBe('success');

    expect(mockGetChannelEmotes.mock.calls).toEqual([['channel-1']]);

    expect({
      sevenTvEmoteSetId: channelCache()?.sevenTvEmoteSetId.peek(),
      sevenTvChannelEmoteIds: channelCache()
        ?.sevenTvChannelEmotes.peek()
        .map(emote => emote.id),
      twitchSubscriberEmotesUserId:
        channelCache()?.twitchSubscriberEmotesUserId.peek(),
    }).toEqual({
      sevenTvEmoteSetId: 'set-2',
      sevenTvChannelEmoteIds: ['loaded-7tv'],
      twitchSubscriberEmotesUserId: 'viewer-id',
    });
  });

  test('loads without a subscriber user id for an anonymous viewer', async () => {
    const { result } = renderHook(
      () => useChatEmoteLoader({ channelId: 'channel-1' }),
      { wrapper: DefaultWrapper },
    );

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });

    await act(async () => {
      await result.current.refetch();
    });

    expect(result.current.status).toBe('success');

    expect(channelCache()?.twitchSubscriberEmotesUserId.peek()).toBeUndefined();

    await waitFor(() => expect(mockPreloadGlobalEmotes).toHaveBeenCalled());

    expect(prefetchMock.mock.calls).toEqual([]);
  });

  test('force-refetches the active channel when the cosmetics cache is cleared', async () => {
    const { result } = renderLoader();

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });

    expect(mockGetChannelEmotes).not.toHaveBeenCalled();

    act(() => {
      chatStore$.cosmeticsCacheVersion.set(version => version + 1);
    });

    await waitFor(() => {
      expect(mockGetChannelEmotes.mock.calls).toEqual([['channel-1']]);
    });

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });
  });

  test('force-refetches when the active channel cache disappears without a version bump', async () => {
    const { result, rerender } = renderHook(
      ({ channelId }: { channelId: string }) =>
        useChatEmoteLoader({ channelId }),
      { initialProps: { channelId: 'channel-1' }, wrapper: SignedInWrapper },
    );

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });

    expect(mockGetChannelEmotes).not.toHaveBeenCalled();

    chatStore$.persisted.channelCaches.set({});

    rerender({ channelId: '' });
    rerender({ channelId: 'channel-1' });

    await waitFor(() => {
      expect(mockGetChannelEmotes.mock.calls).toEqual([['channel-1']]);
    });

    await waitFor(() => {
      expect(channelCache()?.sevenTvEmoteSetId.peek()).toBe('set-2');
    });
  });

  test('cancel stops the active load before it writes the channel cache', async () => {
    chatStore$.persisted.channelCaches.set({});

    let resolveEmoteSetId: (setId: string) => void = () => {};

    mockGetEmoteSetId.mockImplementation(
      () =>
        new Promise(resolve => {
          resolveEmoteSetId = resolve;
        }),
    );

    const { result } = renderLoader();

    await waitFor(() => {
      expect(mockGetChannelEmotes).toHaveBeenCalledTimes(1);
    });

    act(() => {
      result.current.cancel();
    });

    await act(async () => {
      resolveEmoteSetId('set-2');
    });

    expect(result.current.status).toBe('cancelled');

    expect(channelCache()?.peek()).toBeUndefined();

    expect(chatStore$.loadingState.peek()).toBe('IDLE');
  });

  test('reports error and posts a system message when the load throws', async () => {
    chatStore$.persisted.channelCaches.set({});

    mockGetEmoteSetId.mockImplementation(() => {
      throw new Error('7TV is down');
    });

    const { result } = renderLoader();

    await waitFor(() => {
      expect(result.current.status).toBe('error');
    });

    expect(chatStore$.loadingState.peek()).toBe('ERROR');

    expect(
      chatStore$.messages.peek().map(message => message.message[0]),
    ).toEqual([
      {
        type: 'text',
        content:
          "Couldn't load emotes and badges. Reload them in chat settings.",
      },
    ]);
  });

  test('reports cancelled and skips the preload when the load is aborted before completion', async () => {
    mockGetChannelEmotes.mockImplementation(async () => {
      abortCurrentLoad();
      return [];
    });

    const { result } = renderLoader();

    await waitFor(() => {
      expect(result.current.status).toBe('success');
    });

    mockPreloadGlobalEmotes.mockClear();
    mockPreloadChannelEmotes.mockClear();

    await act(async () => {
      await result.current.refetch();
    });

    expect(result.current.status).toBe('cancelled');

    expect(mockPreloadGlobalEmotes).not.toHaveBeenCalled();

    expect(mockPreloadChannelEmotes).not.toHaveBeenCalled();
  });
});

afterEach(flushChatStoreTimers);
