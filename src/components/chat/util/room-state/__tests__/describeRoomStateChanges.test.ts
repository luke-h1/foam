import { describeRoomStateChanges } from '../describeRoomStateChanges';
import { emptyRoomState } from './__fixtures__/roomState.fixture';

describe('describeRoomStateChanges', () => {
  test('returns an empty array when nothing changed', () => {
    expect(describeRoomStateChanges(emptyRoomState, emptyRoomState)).toEqual(
      [],
    );
  });

  test('describes emote-only toggles', () => {
    expect(
      describeRoomStateChanges(emptyRoomState, {
        ...emptyRoomState,
        emoteOnly: true,
      }),
    ).toEqual(['Emote-only mode on']);

    expect(
      describeRoomStateChanges(
        { ...emptyRoomState, emoteOnly: true },
        emptyRoomState,
      ),
    ).toEqual(['Emote-only mode off']);
  });

  test('describes subscribers-only toggles', () => {
    expect(
      describeRoomStateChanges(emptyRoomState, {
        ...emptyRoomState,
        subsOnly: true,
      }),
    ).toEqual(['Subscribers-only mode on']);
  });

  test('describes unique-chat toggles', () => {
    expect(
      describeRoomStateChanges(emptyRoomState, {
        ...emptyRoomState,
        r9k: true,
      }),
    ).toEqual(['Unique-chat mode on']);
  });

  test('describes slow mode changes', () => {
    expect(
      describeRoomStateChanges(emptyRoomState, {
        ...emptyRoomState,
        slowSeconds: 20,
      }),
    ).toEqual(['Slow mode on (20s)']);

    expect(
      describeRoomStateChanges(
        { ...emptyRoomState, slowSeconds: 20 },
        emptyRoomState,
      ),
    ).toEqual(['Slow mode off']);
  });

  test('describes followers-only changes', () => {
    expect(
      describeRoomStateChanges(emptyRoomState, {
        ...emptyRoomState,
        followersOnlyMinutes: 0,
      }),
    ).toEqual(['Followers-only mode on']);

    expect(
      describeRoomStateChanges(emptyRoomState, {
        ...emptyRoomState,
        followersOnlyMinutes: 10,
      }),
    ).toEqual(['Followers-only mode on (10m)']);

    expect(
      describeRoomStateChanges(
        { ...emptyRoomState, followersOnlyMinutes: 10 },
        emptyRoomState,
      ),
    ).toEqual(['Followers-only mode off']);
  });

  test('combines multiple changes in order', () => {
    expect(
      describeRoomStateChanges(emptyRoomState, {
        emoteOnly: true,
        followersOnlyMinutes: 0,
        r9k: true,
        slowSeconds: 5,
        subsOnly: true,
      }),
    ).toEqual([
      'Emote-only mode on',
      'Subscribers-only mode on',
      'Unique-chat mode on',
      'Slow mode on (5s)',
      'Followers-only mode on',
    ]);
  });
});
