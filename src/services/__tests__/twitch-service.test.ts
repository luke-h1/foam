import type { FetchResponse } from 'expo/build/winter/fetch/FetchResponse';
import { fetch } from 'expo/fetch';

import type { TwitchCheermote } from '@app/types/twitch/bits';
import type { FollowedChannel } from '@app/types/twitch/channel';
import type { TwitchClip, TwitchCreatedClip } from '@app/types/twitch/clip';
import type { UserInfoResponse } from '@app/types/twitch/user';
import type { TwitchVideo } from '@app/types/twitch/video';

import { twitchApi } from '../api/clients';
import { twitchService } from '../twitch-service';

const api = {
  get: jest.spyOn(twitchApi, 'get'),
  post: jest.spyOn(twitchApi, 'post'),
  put: jest.spyOn(twitchApi, 'put'),
  patch: jest.spyOn(twitchApi, 'patch'),
  delete: jest.spyOn(twitchApi, 'delete'),
};

function makeUser(id: string, displayName: string): UserInfoResponse {
  return {
    broadcaster_type: 'partner',
    created_at: '2013-06-03T19:12:02Z',
    description: '',
    display_name: displayName,
    id,
    login: displayName.toLowerCase(),
    offline_image_url: '',
    profile_image_url: `https://cdn.example.com/${id}.png`,
    type: '',
    view_count: 0,
  };
}

describe('twitchService.getUsersById', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('returns an empty list without a request when no ids are given', async () => {
    const result = await twitchService.getUsersById([]);

    expect(result).toEqual([]);

    expect(api.get).not.toHaveBeenCalled();
  });

  test('fetches users with repeated id params in a single request', async () => {
    api.get.mockResolvedValue({
      data: [makeUser('100', 'Zoil'), makeUser('200', 'Alet')],
    });

    const result = await twitchService.getUsersById(['100', '200']);

    expect(api.get).toHaveBeenCalledTimes(1);

    expect(api.get).toHaveBeenCalledWith('/users?id=100&id=200');

    expect(result.map(user => user.id)).toEqual(['100', '200']);
  });

  test('splits requests into batches of 100 ids', async () => {
    const ids = Array.from({ length: 150 }, (_, index) => String(index + 1));
    api.get.mockResolvedValue({ data: [] });

    await twitchService.getUsersById(ids);

    expect(api.get).toHaveBeenCalledTimes(2);

    const requestedIdBatches = api.get.mock.calls.map(([url]) => {
      const [path, query] = url.split('?');
      return { path, ids: new URLSearchParams(query).getAll('id') };
    });

    expect(requestedIdBatches).toEqual([
      {
        path: '/users',
        ids: Array.from({ length: 100 }, (_, index) => String(index + 1)),
      },
      {
        path: '/users',
        ids: Array.from({ length: 50 }, (_, index) => String(index + 101)),
      },
    ]);
  });
});

describe('twitchService.getClipsByIds', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  function makeClip(id: string): TwitchClip {
    return {
      id,
      url: `https://clips.twitch.tv/${id}`,
      embed_url: `https://clips.twitch.tv/embed?clip=${id}`,
      broadcaster_id: '100',
      broadcaster_name: 'Zoil',
      creator_id: '200',
      creator_name: 'Alet',
      video_id: 'v1',
      game_id: 'g1',
      language: 'en',
      title: `Clip ${id}`,
      view_count: 10,
      created_at: '2026-07-01T00:00:00Z',
      thumbnail_url: `https://cdn.example.com/${id}.jpg`,
      duration: 30,
      vod_offset: 120,
      is_featured: false,
    };
  }

  test('getClip returns the clip for a known id', async () => {
    api.get.mockResolvedValue({ data: [makeClip('a')] });

    const result = await twitchService.getClip('a');

    expect(api.get).toHaveBeenCalledWith('/clips', { params: { id: 'a' } });

    expect(result).toEqual<TwitchClip>(makeClip('a'));
  });

  test('getClip returns null for a deleted or unknown clip', async () => {
    api.get.mockResolvedValue({ data: [] });

    const result = await twitchService.getClip('gone');

    expect(result).toBeNull();
  });

  test('getClip returns null when the API response has no data field', async () => {
    api.get.mockResolvedValue({});

    const result = await twitchService.getClip('some-clip');

    expect(result).toBeNull();
  });

  test('returns an empty list without a request when no ids are given', async () => {
    const result = await twitchService.getClipsByIds([]);

    expect(result).toEqual([]);

    expect(api.get).not.toHaveBeenCalled();
  });

  test('fetches clips with repeated id params in a single request', async () => {
    api.get.mockResolvedValue({ data: [makeClip('a'), makeClip('b')] });

    const result = await twitchService.getClipsByIds(['a', 'b']);

    expect(api.get).toHaveBeenCalledTimes(1);

    expect(api.get).toHaveBeenCalledWith('/clips?id=a&id=b');

    expect(result).toEqual<TwitchClip[]>([makeClip('a'), makeClip('b')]);
  });

  test('splits requests into batches of 100 ids and flattens the pages', async () => {
    const ids = Array.from({ length: 150 }, (_, index) => `clip${index + 1}`);

    api.get
      .mockResolvedValueOnce({ data: [makeClip('clip1')] })
      .mockResolvedValueOnce({ data: [makeClip('clip101')] });

    const result = await twitchService.getClipsByIds(ids);

    expect(api.get).toHaveBeenCalledTimes(2);

    const requestedIdBatches = api.get.mock.calls.map(([url]) => {
      const [path, query] = url.split('?');
      return { path, ids: new URLSearchParams(query).getAll('id') };
    });

    expect(requestedIdBatches).toEqual([
      {
        path: '/clips',
        ids: Array.from({ length: 100 }, (_, index) => `clip${index + 1}`),
      },
      {
        path: '/clips',
        ids: Array.from({ length: 50 }, (_, index) => `clip${index + 101}`),
      },
    ]);

    expect(result).toEqual<TwitchClip[]>([
      makeClip('clip1'),
      makeClip('clip101'),
    ]);
  });
});

describe('twitchService.getCheermotes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  function makeCheermote(prefix: string): TwitchCheermote {
    return {
      prefix,
      tiers: [
        {
          min_bits: 1,
          id: '1',
          color: '#979797',
          images: {
            dark: {
              animated: { '1': `https://cdn.example.com/${prefix}/dark/1.gif` },
              static: { '1': `https://cdn.example.com/${prefix}/dark/1.png` },
            },
            light: {
              animated: {
                '1': `https://cdn.example.com/${prefix}/light/1.gif`,
              },
              static: { '1': `https://cdn.example.com/${prefix}/light/1.png` },
            },
          },
          can_cheer: true,
          show_in_bits_card: true,
        },
      ],
      type: 'global_first_party',
      order: 1,
      last_updated: '2026-07-01T00:00:00Z',
      is_charitable: false,
    };
  }

  test('fetches global cheermotes without a broadcaster id', async () => {
    api.get.mockResolvedValue({ data: [makeCheermote('Cheer')] });

    const result = await twitchService.getCheermotes();

    expect(api.get).toHaveBeenCalledWith('/bits/cheermotes', { params: {} });

    expect(result).toEqual<TwitchCheermote[]>([makeCheermote('Cheer')]);
  });

  test('passes the broadcaster id for channel cheermotes', async () => {
    api.get.mockResolvedValue({ data: [makeCheermote('Pog')] });

    const result = await twitchService.getCheermotes('42');

    expect(api.get).toHaveBeenCalledWith('/bits/cheermotes', {
      params: { broadcaster_id: '42' },
    });

    expect(result).toEqual<TwitchCheermote[]>([makeCheermote('Pog')]);
  });
});

describe('twitchService.getFollowedChannels', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  function makeFollowedChannel(id: string): FollowedChannel {
    return {
      broadcaster_id: id,
      broadcaster_login: `channel${id}`,
      broadcaster_name: `Channel${id}`,
      followed_at: '2024-01-01T00:00:00Z',
    };
  }

  test('fetches a single page when no cursor is returned', async () => {
    api.get.mockResolvedValue({ data: [makeFollowedChannel('1')] });

    const result = await twitchService.getFollowedChannels('42');

    expect(result).toEqual<FollowedChannel[]>([makeFollowedChannel('1')]);

    expect(api.get).toHaveBeenCalledTimes(1);

    expect(api.get).toHaveBeenCalledWith('/channels/followed', {
      params: { user_id: '42', first: 100 },
    });
  });

  test('follows pagination cursors until exhausted', async () => {
    api.get
      .mockResolvedValueOnce({
        data: [makeFollowedChannel('1')],
        pagination: { cursor: 'abc' },
      })
      .mockResolvedValueOnce({ data: [makeFollowedChannel('2')] });

    const result = await twitchService.getFollowedChannels('42');

    expect(result).toEqual<FollowedChannel[]>([
      makeFollowedChannel('1'),
      makeFollowedChannel('2'),
    ]);

    expect(api.get).toHaveBeenCalledTimes(2);

    expect(api.get).toHaveBeenLastCalledWith('/channels/followed', {
      params: { user_id: '42', first: 100, after: 'abc' },
    });
  });

  test('stops paginating once the channel cap is reached', async () => {
    const page = Array.from({ length: 100 }, (_, index) =>
      makeFollowedChannel(String(index)),
    );

    api.get.mockResolvedValue({ data: page, pagination: { cursor: 'next' } });

    const result = await twitchService.getFollowedChannels('42');

    expect(result).toHaveLength(400);

    expect(api.get).toHaveBeenCalledTimes(4);
  });
});

describe('twitchService.createClip', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('posts to /clips and returns the created clip', async () => {
    api.post.mockResolvedValue({
      data: [{ id: 'clip-1', edit_url: 'https://clips.twitch.tv/clip-1/edit' }],
    });

    const result = await twitchService.createClip('42');

    expect(api.post).toHaveBeenCalledWith('/clips', undefined, {
      params: { broadcaster_id: '42' },
    });

    expect(result).toEqual<TwitchCreatedClip>({
      id: 'clip-1',
      edit_url: 'https://clips.twitch.tv/clip-1/edit',
    });
  });

  test('returns null when Twitch produces no clip', async () => {
    api.post.mockResolvedValue({ data: [] });

    await expect(twitchService.createClip('42')).resolves.toBeNull();
  });
});

describe('twitchService moderation endpoints', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('banChatUser posts a timeout with duration and reason', async () => {
    api.post.mockResolvedValue(undefined);

    await twitchService.banChatUser('1', '2', '3', {
      durationSeconds: 600,
      reason: 'spam',
    });

    expect(api.post).toHaveBeenCalledWith(
      '/moderation/bans',
      { data: { user_id: '3', duration: 600, reason: 'spam' } },
      { params: { broadcaster_id: '1', moderator_id: '2' } },
    );
  });

  test('banChatUser posts a permanent ban without a duration', async () => {
    api.post.mockResolvedValue(undefined);

    await twitchService.banChatUser('1', '2', '3');

    expect(api.post).toHaveBeenCalledWith(
      '/moderation/bans',
      { data: { user_id: '3' } },
      { params: { broadcaster_id: '1', moderator_id: '2' } },
    );
  });

  test('unbanChatUser deletes the ban', async () => {
    api.delete.mockResolvedValue(undefined);

    await twitchService.unbanChatUser('1', '2', '3');

    expect(api.delete).toHaveBeenCalledWith('/moderation/bans', {
      params: { broadcaster_id: '1', moderator_id: '2', user_id: '3' },
    });
  });

  test('deleteChatMessage targets the message id', async () => {
    api.delete.mockResolvedValue(undefined);

    await twitchService.deleteChatMessage('1', '2', 'msg-9');

    expect(api.delete).toHaveBeenCalledWith('/moderation/chat', {
      params: { broadcaster_id: '1', moderator_id: '2', message_id: 'msg-9' },
    });
  });

  test('warnChatUser posts the warning reason', async () => {
    api.post.mockResolvedValue(undefined);

    await twitchService.warnChatUser('1', '2', '3', 'be nice');

    expect(api.post).toHaveBeenCalledWith(
      '/moderation/warnings',
      { data: { user_id: '3', reason: 'be nice' } },
      { params: { broadcaster_id: '1', moderator_id: '2' } },
    );
  });

  test('updateChatSettings patches only provided fields', async () => {
    api.patch.mockResolvedValue(undefined);

    await twitchService.updateChatSettings('1', '2', {
      slow_mode: true,
      slow_mode_wait_time: 30,
    });

    expect(api.patch).toHaveBeenCalledWith(
      '/chat/settings',
      { slow_mode: true, slow_mode_wait_time: 30 },
      { params: { broadcaster_id: '1', moderator_id: '2' } },
    );
  });

  test('updateShieldMode puts the active flag', async () => {
    api.put.mockResolvedValue(undefined);

    await twitchService.updateShieldMode('1', '2', true);

    expect(api.put).toHaveBeenCalledWith(
      '/moderation/shield_mode',
      { is_active: true },
      { params: { broadcaster_id: '1', moderator_id: '2' } },
    );
  });

  test('sendChatAnnouncement posts the message', async () => {
    api.post.mockResolvedValue(undefined);

    await twitchService.sendChatAnnouncement('1', '2', 'drops enabled');

    expect(api.post).toHaveBeenCalledWith(
      '/chat/announcements',
      { message: 'drops enabled' },
      { params: { broadcaster_id: '1', moderator_id: '2' } },
    );
  });

  test('sendShoutout posts the broadcaster pair', async () => {
    api.post.mockResolvedValue(undefined);

    await twitchService.sendShoutout('1', '9', '2');

    expect(api.post).toHaveBeenCalledWith('/chat/shoutouts', undefined, {
      params: {
        from_broadcaster_id: '1',
        to_broadcaster_id: '9',
        moderator_id: '2',
      },
    });
  });
});

describe('twitchService.getStream', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('resolves null for an offline channel, so the query reads it as offline', async () => {
    api.get.mockResolvedValue({ data: [] });

    await expect(twitchService.getStream('xqc')).resolves.toEqual(null);
  });
});

describe('twitchService.getDefaultToken', () => {
  test('rejects with the HTTP status when the auth proxy is blocked at the edge', async () => {
    const blockedResponse = {
      ok: false,
      status: 403,
      headers: new Headers({ 'content-type': 'text/html' }),
      text: () => Promise.resolve('<html>Forbidden</html>'),
    };

    // SAFETY: getDefaultToken only reads .ok/.status/.headers/.text() off the response.
    jest.mocked(fetch).mockResolvedValueOnce(blockedResponse as FetchResponse);

    await expect(twitchService.getDefaultToken()).rejects.toThrow(
      'Auth proxy token request failed: HTTP 403 (text/html)',
    );
  });
});

describe('twitchService.getRefreshToken', () => {
  test('rejects with the HTTP status when the auth proxy is blocked at the edge', async () => {
    const blockedResponse = {
      ok: false,
      status: 403,
      headers: new Headers({ 'content-type': 'text/html' }),
      text: () => Promise.resolve('<html>Forbidden</html>'),
    };

    // SAFETY: getRefreshToken only reads .ok/.status/.headers/.text() off the response.
    jest.mocked(fetch).mockResolvedValueOnce(blockedResponse as FetchResponse);

    await expect(twitchService.getRefreshToken('refresh')).rejects.toThrow(
      'Auth proxy refresh request failed: HTTP 403 (text/html)',
    );
  });
});

describe('twitchService.getVideo', () => {
  const video: TwitchVideo = {
    created_at: '2026-11-30T18:00:00Z',
    description: '',
    duration: '1h0m0s',
    id: '2946314423',
    language: 'en',
    muted_segments: null,
    published_at: '2026-11-30T18:00:00Z',
    stream_id: '318237497',
    thumbnail_url:
      'https://static-cdn.jtvnw.net/cf_vods/%{width}x%{height}.jpg',
    title: 'Ranked grind',
    type: 'archive',
    url: 'https://www.twitch.tv/videos/2946314423',
    user_id: '100',
    user_login: 'zoil',
    user_name: 'Zoil',
    view_count: 42,
    viewable: 'public',
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('a video Twitch knows', async () => {
    api.get.mockResolvedValueOnce({ data: [video] });

    const result = await twitchService.getVideo('2946314423');

    expect(result).toEqual<TwitchVideo>(video);

    expect(api.get.mock.calls).toEqual([
      ['/videos', { params: { id: '2946314423' } }],
    ]);
  });

  test('a video Twitch returns no rows for', async () => {
    api.get.mockResolvedValueOnce({ data: [] });

    expect(await twitchService.getVideo('2946314423')).toEqual(null);
  });

  test('a response with no data', async () => {
    api.get.mockResolvedValueOnce({});

    expect(await twitchService.getVideo('2946314423')).toEqual(null);
  });

  test('the API failing', async () => {
    api.get.mockRejectedValueOnce(new Error('Request failed with status 404'));

    await expect(twitchService.getVideo('2946314423')).rejects.toEqual(
      new Error('Request failed with status 404'),
    );
  });
});
