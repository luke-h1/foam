import { fireEvent } from '@testing-library/react-native';

import render from '@app/test/render';

import { VodScrubber } from '../VodScrubber';

describe('VodScrubber', () => {
  test('shows the position and the duration as clock times', () => {
    const { getByText } = render(
      <VodScrubber
        currentTime={754.6}
        duration={5400}
        onScrubStart={jest.fn()}
        onSeek={jest.fn()}
      />,
    );

    expect(getByText('12:34')).toBeTruthy();

    expect(getByText('1:30:00')).toBeTruthy();
  });

  test('steps ten seconds either way from the accessibility actions', () => {
    const onSeek = jest.fn();

    const { getByLabelText } = render(
      <VodScrubber
        currentTime={100}
        duration={5400}
        onScrubStart={jest.fn()}
        onSeek={onSeek}
      />,
    );

    const track = getByLabelText('Seek');

    fireEvent(track, 'accessibilityAction', {
      nativeEvent: { actionName: 'increment' },
    });
    fireEvent(track, 'accessibilityAction', {
      nativeEvent: { actionName: 'decrement' },
    });

    expect(onSeek.mock.calls).toEqual([[110], [90]]);
  });
});
