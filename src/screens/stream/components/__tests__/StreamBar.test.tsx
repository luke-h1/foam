import { fireEvent, screen } from '@testing-library/react-native';

import type { LiveChannel } from '@app/screens/stream/types';
import render from '@app/test/render';

import { StreamBar } from '../StreamBar';

const channels: LiveChannel[] = ['first', 'second'].map(login => ({
  avatarUrl: undefined,
  login,
  name: login,
  stream: undefined,
}));

function renderBar({ isSignedIn = true, showWriteButton = true } = {}) {
  const handlers = {
    onOpenDetails: jest.fn(),
    onSelect: jest.fn(),
    onWrite: jest.fn(),
  };

  render(
    <StreamBar
      canWrite
      channels={channels}
      currentLogin='first'
      isSignedIn={isSignedIn}
      showWriteButton={showWriteButton}
      {...handlers}
    />,
  );

  return handlers;
}

describe('StreamBar', () => {
  test('the open tab shows the channel details and another tab opens that channel', () => {
    const { onOpenDetails, onSelect } = renderBar();

    fireEvent.press(screen.getByRole('tab', { name: 'first', selected: true }));

    expect(onOpenDetails).toHaveBeenCalledTimes(1);

    expect(onSelect).not.toHaveBeenCalled();

    fireEvent.press(
      screen.getByRole('tab', { name: 'second', selected: false }),
    );

    expect(onSelect.mock.calls).toEqual([['second']]);
  });

  test.each([
    { isSignedIn: true, label: 'Write a message' },
    { isSignedIn: false, label: 'Sign in to chat' },
  ])('the write button reads "$label"', ({ isSignedIn, label }) => {
    const { onWrite } = renderBar({ isSignedIn });

    fireEvent.press(screen.getByLabelText(label));

    expect(onWrite).toHaveBeenCalledTimes(1);
  });

  test('has no write button when chat is off', () => {
    renderBar({ showWriteButton: false });

    expect(screen.queryByLabelText('Write a message')).toBeNull();
  });
});
