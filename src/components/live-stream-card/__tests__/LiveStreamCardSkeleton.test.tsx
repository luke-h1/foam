import { screen } from '@testing-library/react-native';

import render from '@app/test/render';

import { LiveStreamListSkeleton } from '../LiveStreamCardSkeleton';

describe('LiveStreamListSkeleton', () => {
  test('renders fewer media rows than compact rows', () => {
    render(<LiveStreamListSkeleton layout='compact' />);
    const compactCount = screen.getAllByTestId('stream-skeleton').length;

    screen.unmount();
    render(<LiveStreamListSkeleton layout='media' />);

    expect(screen.getAllByTestId('stream-skeleton').length).toBeLessThan(
      compactCount,
    );
  });
});
