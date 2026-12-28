import { fireEvent, screen } from '@testing-library/react-native';

import { createCategory } from '@app/services/__fixtures__/twitch/category.fixture';
import { createTwitchStream } from '@app/services/__fixtures__/twitch/stream.fixture';
import { twitchService } from '@app/services/twitch-service';
import render from '@app/test/render';

import { TopScreen } from '../TopScreen';

const getTopStreamsSpy = jest.spyOn(twitchService, 'getTopStreams');
const getTopCategoriesSpy = jest.spyOn(twitchService, 'getTopCategories');
const getUsersByIdSpy = jest.spyOn(twitchService, 'getUsersById');

const mockStream = createTwitchStream();

const mockCategory = createCategory({ name: 'Fortnite' });

function pressVisibleSegment(label: 'Categories' | 'Streams') {
  const [visible] = screen.getAllByTestId(`segmented-control-option-${label}`);

  fireEvent.press(visible!);
}

describe('TopScreen', () => {
  beforeEach(() => {
    getUsersByIdSpy.mockResolvedValue([]);
    getTopStreamsSpy.mockResolvedValue({ data: [mockStream] });
    getTopCategoriesSpy.mockResolvedValue({ data: [mockCategory] });
  });

  test('shows streams by default without fetching the hidden categories scene', async () => {
    render(<TopScreen />);

    expect(await screen.findByText('Streamer1')).toBeOnTheScreen();

    expect(screen.queryByText('Fortnite')).not.toBeOnTheScreen();

    expect(getTopCategoriesSpy).not.toHaveBeenCalled();
  });

  test('switches to categories and back without refetching streams', async () => {
    render(<TopScreen />);

    await screen.findByText('Streamer1');

    pressVisibleSegment('Categories');

    expect(await screen.findByText('Fortnite')).toBeOnTheScreen();

    pressVisibleSegment('Streams');

    expect(await screen.findByText('Streamer1')).toBeOnTheScreen();

    expect(getTopStreamsSpy).toHaveBeenCalledTimes(1);

    expect(getTopCategoriesSpy).toHaveBeenCalledTimes(1);
  });

  test('shows the layout menu on streams and hides it on categories', async () => {
    render(<TopScreen />);

    await screen.findByText('Streamer1');

    expect(screen.getByLabelText('Layout')).toBeOnTheScreen();

    pressVisibleSegment('Categories');

    expect(screen.queryByLabelText('Layout')).not.toBeOnTheScreen();

    pressVisibleSegment('Streams');

    expect(screen.getByLabelText('Layout')).toBeOnTheScreen();
  });
});
