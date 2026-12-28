import { Platform } from 'react-native';

import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { createTwitchStream } from '@app/services/__fixtures__/twitch/stream.fixture';
import * as showActionMenuModule from '@app/store/overlays/show-action-menu';
import render from '@app/test/render';

import { LiveStreamCard } from '../live-stream-card/LiveStreamCard';

const mockStream = createTwitchStream({
  user_id: '123',
  user_login: 'test_user',
  user_name: 'Test user',
  game_id: '456',
  title: 'Test Stream Title',
  thumbnail_url: 'https://example.com/thumbnail.jpg',
  tags: ['stream', 'live', '2024', 'foam'],
});

describe('LiveStreamCard', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    jest.mocked(router.push).mockClear();
    jest.mocked(router.navigate).mockClear();
  });

  test('opens the live stream on press', () => {
    render(<LiveStreamCard stream={mockStream} />);

    fireEvent.press(
      screen.getByLabelText(
        `${mockStream.user_name}, live, ${mockStream.game_name}, 10,000 watching, ${mockStream.title}`,
      ),
    );

    expect(router.navigate).toHaveBeenCalledWith({
      pathname: '/streams/live-stream/[id]',
      params: { id: mockStream.user_login },
    });
  });

  test('opens the profile from the iOS link menu', () => {
    render(<LiveStreamCard stream={mockStream} />);

    fireEvent.press(screen.getByText('View profile'));

    expect(router.push).toHaveBeenCalledWith({
      pathname: '/streams/streamer-profile/[id]',
      params: { id: mockStream.user_login },
    });
  });

  test('a long press on Android opens an action menu that leads to the profile', () => {
    jest.replaceProperty(Platform, 'OS', 'android');

    const showActionMenu = jest
      .spyOn(showActionMenuModule, 'showActionMenu')
      .mockReturnValue(undefined);

    render(
      <LiveStreamCard stream={{ ...mockStream, user_login: 'other_user' }} />,
    );

    fireEvent(screen.getByLabelText(/^Test user, live/), 'longPress');

    const menu = showActionMenu.mock.calls[0]?.[0];

    expect(menu?.actions.map(action => action.label)).toEqual([
      'View profile',
      'Share channel',
    ]);

    menu?.actions[0]?.onPress();

    expect(router.push).toHaveBeenCalledWith({
      pathname: '/streams/streamer-profile/[id]',
      params: { id: 'other_user' },
    });
  });

  test('renders correctly', () => {
    render(<LiveStreamCard stream={mockStream} />);

    expect(screen.getByText('Test Stream Title')).toBeOnTheScreen();

    expect(screen.getByText('Test user')).toBeOnTheScreen();

    expect(screen.getByText('10K')).toBeOnTheScreen();
  });

  test('drops the category line when the list is one category', () => {
    render(<LiveStreamCard stream={mockStream} showCategory={false} />);

    expect(
      screen.queryByText(mockStream.game_name, { exact: false }),
    ).not.toBeOnTheScreen();
  });

  test('takes the language from the tags when Twitch reports other', () => {
    render(
      <LiveStreamCard
        stream={{ ...mockStream, language: 'other', tags: ['foam', 'English'] }}
        showCategory={false}
      />,
    );

    expect(screen.getByText(/^English · /)).toBeOnTheScreen();
  });
});
