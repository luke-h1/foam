import { fireEvent, screen } from '@testing-library/react-native';
import { router, useNavigation } from 'expo-router';

import { StreamerProfileScreen } from '@app/screens/stream/StreamerProfileScreen';
import { createTwitchStream } from '@app/services/__fixtures__/twitch/stream.fixture';
import { streamElementsService } from '@app/services/streamelements-service';
import { twitchService } from '@app/services/twitch-service';
import render from '@app/test/render';
import type { StreamElementsChatStats } from '@app/types/streamelements/stats';
import type { TwitchClip } from '@app/types/twitch/clip';
import type { UserInfoResponse } from '@app/types/twitch/user';
import type { TwitchVideo } from '@app/types/twitch/video';

const getUserSpy = jest.spyOn(twitchService, 'getUser');
const getClipsSpy = jest.spyOn(twitchService, 'getClips');
const getVideosSpy = jest.spyOn(twitchService, 'getVideos');
const getStreamSpy = jest.spyOn(twitchService, 'getStream');
const getChatStatsSpy = jest.spyOn(streamElementsService, 'getChatStats');

const mockUser: UserInfoResponse = {
  id: '123',
  login: 'shroud',
  display_name: 'shroud',
  description: 'pro gamer',
  profile_image_url: 'https://example.com/avatar.jpg',
  offline_image_url: 'https://example.com/offline.jpg',
  broadcaster_type: 'partner',
  created_at: '2015-01-01T00:00:00Z',
  type: '',
  view_count: 0,
};

const mockVideo: TwitchVideo = {
  id: 'v1',
  stream_id: 's1',
  user_id: '123',
  user_login: 'shroud',
  user_name: 'shroud',
  title: 'Epic Broadcast',
  description: '',
  created_at: '2026-06-10T00:00:00Z',
  published_at: '2026-06-10T00:00:00Z',
  url: 'https://twitch.tv/videos/v1',
  thumbnail_url: 'https://example.com/vod-%{width}x%{height}.jpg',
  viewable: 'public',
  view_count: 12_345,
  language: 'en',
  type: 'archive',
  duration: '1h2m3s',
  muted_segments: null,
};

const mockClip: TwitchClip = {
  id: 'c1',
  url: 'https://clips.twitch.tv/c1',
  embed_url: 'https://clips.twitch.tv/embed?clip=c1',
  broadcaster_id: '123',
  broadcaster_name: 'shroud',
  creator_id: '999',
  creator_name: 'Clipper',
  video_id: '',
  game_id: '',
  language: 'en',
  title: 'Funny Clip',
  view_count: 500,
  created_at: '2026-06-01T00:00:00Z',
  thumbnail_url: 'https://example.com/clip-preview-480x272.jpg',
  duration: 30,
  vod_offset: 0,
  is_featured: false,
};

const mockChatStats: StreamElementsChatStats = {
  channel: 'shroud',
  totalMessages: 69_134_962,
  uniqueChatters: 118_560,
  chatters: [],
  twitchEmotes: [{ id: '1', emote: 'LUL', amount: 100 }],
  bttvEmotes: [],
  ffzEmotes: [],
  sevenTVEmotes: [{ id: '2', emote: 'OMEGALUL', amount: 9999 }],
};

const FIND_TIMEOUT = { timeout: 15_000 };

describe('StreamerProfileScreen', () => {
  beforeEach(() => {
    getUserSpy.mockResolvedValue(mockUser);
    getClipsSpy.mockResolvedValue({ data: [mockClip] });
    getVideosSpy.mockResolvedValue({ data: [mockVideo] });
    getStreamSpy.mockResolvedValue(null);
    jest.mocked(useNavigation).mockReturnValue({
      getState: () => ({ routes: [] }),
    });

    getChatStatsSpy.mockRejectedValue(new Error('404'));
  });

  test('renders the profile and VODs by default', async () => {
    render(<StreamerProfileScreen id='shroud' />);

    expect(
      await screen.findByText('Epic Broadcast', {}, FIND_TIMEOUT),
    ).toBeOnTheScreen();

    expect(screen.getByText('shroud')).toBeOnTheScreen();

    expect(screen.queryByText('@shroud')).not.toBeOnTheScreen();

    expect(screen.queryByText('Watch live')).not.toBeOnTheScreen();

    expect(screen.getByText('1:02:03')).toBeOnTheScreen();
  });

  test('shows the handle when it differs from the name', async () => {
    getUserSpy.mockResolvedValue({ ...mockUser, display_name: '슈라우드' });

    render(<StreamerProfileScreen id='shroud' />);

    expect(
      await screen.findByText('@shroud', {}, FIND_TIMEOUT),
    ).toBeOnTheScreen();
  });

  test('opens the stream from the profile of a live channel', async () => {
    getStreamSpy.mockResolvedValue(createTwitchStream());

    render(<StreamerProfileScreen id='shroud' />);

    fireEvent.press(await screen.findByText('Watch live', {}, FIND_TIMEOUT));

    expect(router.navigate).toHaveBeenCalledWith({
      pathname: '/streams/live-stream/[id]',
      params: { id: 'shroud' },
    });
  });

  test('goes back when the profile was opened from that stream', async () => {
    getStreamSpy.mockResolvedValue(createTwitchStream());
    jest.mocked(useNavigation).mockReturnValue({
      getState: () => ({
        routes: [
          { name: 'streams/live-stream/[id]', params: { id: 'shroud' } },
          { name: 'streams/streamer-profile/[id]', params: { id: 'shroud' } },
        ],
      }),
    });

    render(<StreamerProfileScreen id='shroud' />);

    fireEvent.press(await screen.findByText('Watch live', {}, FIND_TIMEOUT));

    expect(router.back).toHaveBeenCalledTimes(1);

    expect(router.navigate).not.toHaveBeenCalled();

    expect(router.push).not.toHaveBeenCalled();
  });

  test('switches to clips when the Clips tab is selected', async () => {
    render(<StreamerProfileScreen id='shroud' />);

    await screen.findByText('Epic Broadcast', {}, FIND_TIMEOUT);

    fireEvent.press(screen.getByTestId('segmented-control-option-Clips'));

    expect(
      await screen.findByText('Funny Clip', {}, FIND_TIMEOUT),
    ).toBeOnTheScreen();

    expect(screen.getByText('Clipped by Clipper')).toBeOnTheScreen();
  });

  test('shows StreamElements stats when available', async () => {
    getChatStatsSpy.mockResolvedValue(mockChatStats);

    render(<StreamerProfileScreen id='shroud' />);

    expect(
      await screen.findByText(
        'Chat stats from StreamElements',
        {},
        FIND_TIMEOUT,
      ),
    ).toBeOnTheScreen();

    expect(screen.getByText('OMEGALUL')).toBeOnTheScreen();
  });

  test('hides StreamElements stats when unavailable', async () => {
    render(<StreamerProfileScreen id='shroud' />);

    await screen.findByText('Epic Broadcast', {}, FIND_TIMEOUT);

    expect(
      screen.queryByText('Chat stats from StreamElements'),
    ).not.toBeOnTheScreen();
  });

  test('shows an empty state when the channel has no VODs', async () => {
    getVideosSpy.mockResolvedValue({ data: [] });

    render(<StreamerProfileScreen id='shroud' />);

    expect(
      await screen.findByText('No past broadcasts', {}, FIND_TIMEOUT),
    ).toBeOnTheScreen();
  });

  test('shows an error state when the user fails to load', async () => {
    getUserSpy.mockRejectedValue(new Error('network error'));

    render(<StreamerProfileScreen id='shroud' />);

    expect(
      await screen.findByText("Couldn't load this channel", {}, FIND_TIMEOUT),
    ).toBeOnTheScreen();
  });

  test('does not look up a stream without a channel', async () => {
    render(<StreamerProfileScreen id='' />);

    expect(
      await screen.findByText('Channel not found', {}, FIND_TIMEOUT),
    ).toBeOnTheScreen();

    expect(getStreamSpy).not.toHaveBeenCalled();
  });
});
