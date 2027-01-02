import { renderHook } from '@testing-library/react-native';

import type { LiveChannel } from '@app/screens/stream/types';
import { createTwitchStream } from '@app/services/__fixtures__/twitch/stream.fixture';

import { useLiveChannels } from '../use-live-channels';

const first = createTwitchStream({ user_login: 'first', user_name: 'First' });

const second = createTwitchStream({
  user_login: 'second',
  user_name: 'Second',
});

const unlistedStream = createTwitchStream({ user_login: 'unlisted' });

const firstChannel: LiveChannel = {
  avatarUrl: undefined,
  login: 'first',
  name: 'First',
  stream: first,
};

const secondChannel: LiveChannel = {
  avatarUrl: undefined,
  login: 'second',
  name: 'Second',
  stream: second,
};

const unlistedChannel: LiveChannel = {
  avatarUrl: undefined,
  login: 'unlisted',
  name: 'unlisted',
  stream: undefined,
};

function renderChannels(current: LiveChannel) {
  return renderHook(
    (props: { current: LiveChannel }) =>
      useLiveChannels([first, second], props.current),
    { initialProps: { current } },
  );
}

describe('useLiveChannels', () => {
  test('keeps the order of the list when the open channel is in it', () => {
    const { result } = renderChannels(secondChannel);

    expect(result.current).toEqual<LiveChannel[]>([
      firstChannel,
      secondChannel,
    ]);
  });

  test('puts a channel that is not in the list first and keeps it after a switch', () => {
    const { rerender, result } = renderChannels(unlistedChannel);
    const loadedChannel = {
      ...unlistedChannel,
      name: 'Unlisted',
      stream: unlistedStream,
    };

    rerender({ current: loadedChannel });
    rerender({ current: firstChannel });

    expect(result.current).toEqual<LiveChannel[]>([
      loadedChannel,
      firstChannel,
      secondChannel,
    ]);
  });
});
