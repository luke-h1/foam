import { fireEvent } from '@testing-library/react-native';

import render from '@app/test/render';

import type { VodSkipDirection } from '../constants';
import type { VodPlayback } from '../types';
import { VodScrubber } from '../VodScrubber';

function renderScrubber({ currentTime, duration }: VodPlayback) {
  const skips: VodSkipDirection[] = [];

  const screen = render(
    <VodScrubber
      currentTime={currentTime}
      duration={duration}
      onScrubEnd={jest.fn()}
      onScrubStart={jest.fn()}
      onSeek={jest.fn()}
      onSkip={direction => {
        skips.push(direction);
      }}
    />,
  );

  return { ...screen, skips };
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

  test('a screen reader increment skips forward', () => {
    const { getByLabelText, skips } = renderScrubber({
      currentTime: 65,
      duration: 3600,
    });

    fireEvent(getByLabelText('Seek'), 'accessibilityAction', {
      nativeEvent: { actionName: 'increment' },
    });

    expect(skips).toEqual<VodSkipDirection[]>(['forward']);
  });

  test('a screen reader decrement skips back', () => {
    const { getByLabelText, skips } = renderScrubber({
      currentTime: 65,
      duration: 3600,
    });

    fireEvent(getByLabelText('Seek'), 'accessibilityAction', {
      nativeEvent: { actionName: 'decrement' },
    });

    expect(skips).toEqual<VodSkipDirection[]>(['back']);
  });
});
