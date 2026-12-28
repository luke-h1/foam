import { act, renderHook } from '@testing-library/react-native';
import { router } from 'expo-router';

import { useChannelSelection } from '../use-channel-selection';

jest.mock('@app/lib/haptics', () => ({ selection: jest.fn() }));

const setParams = jest.spyOn(router, 'setParams');

describe('useChannelSelection', () => {
  beforeEach(() => {
    setParams.mockReset();
  });

  test('a finished swipe opens the next channel', () => {
    const { result } = renderHook(() => useChannelSelection('one'));

    act(() => result.current.settleSwipe('one', 'two'));

    expect(setParams.mock.calls).toEqual([[{ id: 'two' }]]);
  });

  test('a tab pressed as a swipe finishes wins over the swipe', () => {
    const { result } = renderHook(() => useChannelSelection('one'));

    act(() => {
      result.current.selectChannel('three');
      result.current.settleSwipe('one', 'two');
    });

    expect(setParams.mock.calls).toEqual([[{ id: 'three' }]]);
  });

  test('swipes work again after the channel changes from outside', () => {
    const { rerender, result } = renderHook(
      ({ login }: { login: string }) => useChannelSelection(login),
      { initialProps: { login: 'one' } },
    );

    rerender({ login: 'four' });
    act(() => result.current.settleSwipe('four', 'five'));

    expect(setParams.mock.calls).toEqual([[{ id: 'five' }]]);
  });
});
