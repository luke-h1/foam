import { fireEvent } from '@testing-library/react-native';

import render from '@app/test/render';

import type { VodPlayback } from '../types';
import { VodScrubber } from '../VodScrubber';

function renderScrubber({ currentTime, duration }: VodPlayback) {
  const onSkip = jest.fn();

  const screen = render(
    <VodScrubber
      currentTime={currentTime}
      duration={duration}
      onScrubEnd={jest.fn()}
      onScrubStart={jest.fn()}
      onSeek={jest.fn()}
      onSkip={onSkip}
    />,
  );

  return { ...screen, onSkip };
}

describe('VodScrubber', () => {
  test('shows the position and the duration as clock times', () => {
    const { getByText } = renderScrubber({
      currentTime: 754.6,
      duration: 5400,
    });

    expect(getByText('12:34')).toBeTruthy();

    expect(getByText('1:30:00')).toBeTruthy();
  });

  test('tells a screen reader the position within the duration', () => {
    const { getByLabelText } = renderScrubber({
      currentTime: 754.6,
      duration: 5400.9,
    });

    expect(getByLabelText('Seek').props['accessibilityValue']).toEqual({
      max: 5400,
      min: 0,
      now: 754,
      text: '12:34',
    });
  });

  test('a duration of zero', () => {
    const { getAllByText, getByLabelText } = renderScrubber({
      currentTime: 0,
      duration: 0,
    });

    expect(getAllByText('0:00')).toHaveLength(2);

    expect(getByLabelText('Seek').props['accessibilityValue']).toEqual({
      max: 0,
      min: 0,
      now: 0,
      text: '0:00',
    });
  });

  test('offers a screen reader an increment and a decrement action', () => {
    const { getByLabelText } = renderScrubber({
      currentTime: 100,
      duration: 5400,
    });

    expect(getByLabelText('Seek').props['accessibilityActions']).toEqual([
      { name: 'increment' },
      { name: 'decrement' },
    ]);
  });

  test('skips forward on increment', () => {
    const { getByLabelText, onSkip } = renderScrubber({
      currentTime: 100,
      duration: 5400,
    });

    fireEvent(getByLabelText('Seek'), 'accessibilityAction', {
      nativeEvent: { actionName: 'increment' },
    });

    expect(onSkip.mock.calls).toEqual([['forward']]);
  });

  test('skips back on decrement', () => {
    const { getByLabelText, onSkip } = renderScrubber({
      currentTime: 100,
      duration: 5400,
    });

    fireEvent(getByLabelText('Seek'), 'accessibilityAction', {
      nativeEvent: { actionName: 'decrement' },
    });

    expect(onSkip.mock.calls).toEqual([['back']]);
  });
});
