import { createTwitchStream } from '@app/services/__fixtures__/twitch/stream.fixture';

import { getChannelWindow } from '../getChannelWindow';

const streams = Array.from({ length: 100 }, (_, index) =>
  createTwitchStream({ user_login: `channel${index}` }),
);

function windowLogins(login: string) {
  return getChannelWindow(streams, login).map(stream => stream.user_login);
}

describe('getChannelWindow', () => {
  test('keeps a short list as it is', () => {
    expect(getChannelWindow(streams.slice(0, 3), 'channel1')).toEqual(
      streams.slice(0, 3),
    );
  });

  test('keeps one entry for a channel that restarted its stream', () => {
    const before = createTwitchStream({ id: '1', user_login: 'restarted' });
    const after = createTwitchStream({ id: '2', user_login: 'restarted' });

    expect(getChannelWindow([before, after], 'restarted')).toEqual([after]);
  });

  test.each([
    { first: 'channel0', last: 'channel39', login: 'channel0' },
    { first: 'channel30', last: 'channel69', login: 'channel50' },
    { first: 'channel60', last: 'channel99', login: 'channel99' },
    { first: 'channel0', last: 'channel39', login: 'notlisted' },
  ])('takes the 40 channels around $login', ({ first, last, login }) => {
    const logins = windowLogins(login);

    expect({
      count: logins.length,
      first: logins.at(0),
      last: logins.at(-1),
    }).toEqual({ count: 40, first, last });
  });
});
