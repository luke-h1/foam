import { act, fireEvent, screen, within } from '@testing-library/react-native';

import { ChatInlineImage } from '@app/components/chat/components/chat-message/renderers/ChatInlineImage';
import {
  getPreferences,
  initialPreferences,
  preferences$,
  updatePreferences,
} from '@app/store/preference-store';
import { theme } from '@app/styles/themes';
import render from '@app/test/render';

const { ChatPreferenceScreen } = jest.requireActual<
  typeof import('../ChatPreferenceScreen')
>('../ChatPreferenceScreen.tsx');

function isSwitchOn(label: string, index = 0): boolean {
  return screen.getAllByLabelText(label)[index]!.props['accessibilityState']
    .checked;
}

function getPreviewEmoteUrls(): string[] {
  return within(screen.getByTestId('chat-preview'))
    .UNSAFE_queryAllByType(ChatInlineImage.type)
    .map(image => image.props['sourceUrl']);
}

describe('ChatPreferenceScreen', () => {
  beforeEach(() => {
    preferences$.set({
      ...initialPreferences,
      updatedAt: 1,
      chatTimestamps: true,
      chatTimestampFormat: '24h',
      showUnreadJumpPill: true,
      showAlternatingChatRows: false,
      show7TvEmotes: true,
      disableEmoteAnimations: false,
    });
  });

  test('hides the jump pill in the preview when the toggle is turned off', () => {
    render(<ChatPreferenceScreen />);

    const preview = screen.getByTestId('chat-preview');

    expect(isSwitchOn('Jump to latest button')).toBe(true);

    expect(within(preview).getByText('Jump to latest')).toBeOnTheScreen();

    fireEvent(
      screen.getByLabelText('Jump to latest button'),
      'valueChange',
      false,
    );

    expect(isSwitchOn('Jump to latest button')).toBe(false);

    expect(within(preview).queryByText('Jump to latest')).not.toBeOnTheScreen();

    expect(getPreferences().showUnreadJumpPill).toBe(false);
  });

  test('stripes the second preview row when alternating rows is turned on', () => {
    render(<ChatPreferenceScreen />);

    const getSecondRow = () =>
      within(screen.getByTestId('chat-preview')).getAllByTestId(
        'chat-message',
      )[1];

    expect(isSwitchOn('Alternating rows')).toBe(false);

    expect(getSecondRow()).not.toHaveStyle({
      backgroundColor: theme.color.fill,
    });

    fireEvent(screen.getByLabelText('Alternating rows'), 'valueChange', true);

    expect(isSwitchOn('Alternating rows')).toBe(true);

    expect(getSecondRow()).toHaveStyle({
      backgroundColor: theme.color.fill,
    });

    expect(getPreferences().showAlternatingChatRows).toBe(true);
  });

  test('shows the 7TV emote name as text in the preview when 7TV emotes are turned off', () => {
    render(<ChatPreferenceScreen />);

    expect(isSwitchOn('Emotes')).toBe(true);

    expect(getPreviewEmoteUrls()).toContain(
      'https://cdn.7tv.app/emote/01F5PA9D3000034VRANA2SYVDP/4x.avif',
    );

    fireEvent(screen.getAllByLabelText('Emotes')[0]!, 'valueChange', false);

    expect(isSwitchOn('Emotes')).toBe(false);

    expect(getPreviewEmoteUrls()).not.toContain(
      'https://cdn.7tv.app/emote/01F5PA9D3000034VRANA2SYVDP/4x.avif',
    );

    expect(
      within(screen.getByTestId('chat-preview')).getByText(/yePls/),
    ).toBeOnTheScreen();

    expect(getPreferences().show7TvEmotes).toBe(false);
  });

  test('loads the static emote image in the preview when emote animations are disabled', () => {
    render(<ChatPreferenceScreen />);

    expect(isSwitchOn('Disable emote animations')).toBe(false);

    expect(getPreviewEmoteUrls()).toContain(
      'https://cdn.betterttv.net/emote/5f1c24b91ab9be446c4d78dc/3x',
    );

    fireEvent(
      screen.getByLabelText('Disable emote animations'),
      'valueChange',
      true,
    );

    expect(isSwitchOn('Disable emote animations')).toBe(true);

    expect(getPreviewEmoteUrls()).toContain(
      'https://cdn.betterttv.net/emote/5f1c24b91ab9be446c4d78dc/3x.png',
    );

    expect(getPreferences().disableEmoteAnimations).toBe(true);
  });

  test('changes the preview timestamps with the timestamp format', () => {
    render(<ChatPreferenceScreen />);

    const preview = screen.getByTestId('chat-preview');

    expect(within(preview).getAllByText(/20:15/)).toHaveLength(3);

    act(() => updatePreferences({ chatTimestampFormat: '12h' }));

    expect(within(preview).getAllByText(/8:15 PM/i)).toHaveLength(3);
  });
});
