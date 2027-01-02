import { createRef, type RefObject, useImperativeHandle } from 'react';
import { TextInput as MockTextInput } from 'react-native';
import * as keyboardControllerModule from 'react-native-keyboard-controller';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import * as useChatImageUploadModule from '@app/components/chat/hooks/use-chat-image-upload';
import * as chatUserStateModule from '@app/components/chat/util/chat-user-state';
import { createTestUser } from '@app/context/__tests__/__fixtures__/auth-context.fixture';
import {
  clearUserCosmeticsCache,
  setUserBadge,
} from '@app/store/chat/actions/cosmetics';
import { getPreferences, preferences$ } from '@app/store/preference-store';
import { TEST_SAFE_AREA_METRICS } from '@app/test/safe-area';
import type { UserInfoResponse } from '@app/types/twitch/user';

import * as chatComposerModule from '../chat-composer/ChatComposer';
import type { ChatComposerProps } from '../chat-composer/ChatComposer.types';
import * as composerDismissGestureModule from '../chat-composer/hooks/use-composer-dismiss-gesture';
import { ChatInputShell, type ChatInputShellHandle } from '../ChatInputShell';

const mockChatComposer = jest.fn((_props: ChatComposerProps) => {});
const mockSetText = jest.fn((_text: string) => {});

/**
 * `ChatComposer` is memo()-wrapped, so spyOn refuses to patch it; redefine
 * the export.
 */
function MockChatComposer(props: ChatComposerProps) {
  mockChatComposer(props);

  useImperativeHandle(props.ref, () => ({
    focus: jest.fn(),
    blur: jest.fn(),
    setText: mockSetText,
  }));

  return <MockTextInput testID='chat-composer' />;
}

Object.defineProperty(chatComposerModule, 'ChatComposer', {
  configurable: true,
  value: MockChatComposer,
});

jest
  .spyOn(keyboardControllerModule.KeyboardController, 'dismiss')
  .mockResolvedValue(undefined);

const composerDismissGesture = jest.spyOn(
  composerDismissGestureModule,
  'useComposerDismissGesture',
);

jest.spyOn(chatUserStateModule, 'getChatUserState').mockReturnValue({});

jest.spyOn(useChatImageUploadModule, 'useChatImageUpload').mockReturnValue({
  isUploading: false,
  pickAndUpload: jest.fn(),
});

interface RenderedComposerProps extends ChatComposerProps {
  onChangeText: (text: string) => void;
  onSubmit: () => void;
}

function latestComposerProps(): RenderedComposerProps {
  const props = mockChatComposer.mock.calls.at(-1)?.[0];

  if (props?.onChangeText === undefined || props.onSubmit === undefined) {
    throw new Error('ChatComposer was not rendered with its editing API');
  }

  return {
    ...props,
    onChangeText: props.onChangeText,
    onSubmit: props.onSubmit,
  };
}

interface RenderShellOptions {
  channelId?: string;
  idleHeight?: number;
  onWritingChange?: jest.Mock;
  onRefreshCommand?: jest.Mock;
  processMessageEmotes?: jest.Mock;
  sendMessage?: jest.Mock;
  shellRef?: RefObject<ChatInputShellHandle | null>;
  user?: UserInfoResponse;
}

function renderShell(props: RenderShellOptions) {
  render(
    <SafeAreaProvider initialMetrics={TEST_SAFE_AREA_METRICS}>
      <ChatInputShell
        channelId={props.channelId ?? '123'}
        channelName='testchannel'
        idleHeight={props.idleHeight}
        isChatConnected={() => true}
        onWritingChange={props.onWritingChange}
        ref={props.shellRef}
        {...{
          onOpenEmoteSheet: jest.fn(),
          onOpenSettingsSheet: jest.fn(),
          onRefreshCommand: props.onRefreshCommand ?? jest.fn(),
          processMessageEmotes: props.processMessageEmotes ?? jest.fn(),
          sendMessage: props.sendMessage ?? jest.fn(),
          user: props.user,
        }}
      />
    </SafeAreaProvider>,
  );
}

describe('ChatInputShell', () => {
  beforeEach(() => {
    mockChatComposer.mockClear();
    mockSetText.mockReset();
  });

  test('appending an emote after a trailing space adds no second space', () => {
    const shellRef = createRef<ChatInputShellHandle>();

    renderShell({
      shellRef,
      user: createTestUser({
        id: '1',
        login: 'someone',
        display_name: 'Someone',
      }),
    });

    act(() => {
      latestComposerProps().onChangeText('hello ');
    });

    act(() => {
      shellRef.current?.appendEmote('KEKW');
    });

    expect(mockSetText.mock.calls.at(-1)?.[0]).toEqual('hello KEKW ');
  });

  test('signed out, chat on its own shows a sign-in button and chat settings', () => {
    renderShell({ user: undefined });

    fireEvent.press(screen.getByLabelText('Sign in to chat'));

    expect(jest.mocked(router.push).mock.calls).toEqual([['/auth-sheet']]);

    expect(screen.getByLabelText('Chat settings')).toBeTruthy();

    expect(mockChatComposer).not.toHaveBeenCalled();
  });

  test('signed out, chat under the channel tabs shows no second sign-in button', () => {
    renderShell({ idleHeight: 60, user: undefined });

    expect(mockChatComposer).not.toHaveBeenCalled();

    expect(screen.queryByLabelText('Sign in to chat')).toBeNull();
  });

  test('the composer hides when the keyboard closes and keeps the draft', () => {
    const onWritingChange = jest.fn();

    renderShell({
      channelId: '788',
      idleHeight: 60,
      onWritingChange,
      user: createTestUser(),
    });

    expect(screen.queryByTestId('chat-composer')).toBeNull();

    act(() => latestComposerProps().onFocusChange?.(true));

    expect(screen.getByTestId('chat-composer')).toBeTruthy();

    act(() => latestComposerProps().onChangeText('hello'));
    act(() => latestComposerProps().onFocusChange?.(false));

    expect(screen.queryByTestId('chat-composer')).toBeNull();

    expect(onWritingChange.mock.calls).toEqual([
      [false],
      [false],
      [true],
      [false],
      [false],
    ]);

    act(() => latestComposerProps().onFocusChange?.(true));

    expect(screen.getByTestId('chat-composer')).toBeTruthy();

    expect(latestComposerProps().canSend).toBe(true);
  });

  test('a saved draft does not open the composer', () => {
    const onWritingChange = jest.fn();
    const user = createTestUser();

    renderShell({ channelId: '789', user });
    act(() => latestComposerProps().onChangeText('half a thought'));
    screen.unmount();

    renderShell({ channelId: '789', idleHeight: 60, onWritingChange, user });

    expect(screen.queryByTestId('chat-composer')).toBeNull();

    expect(onWritingChange.mock.calls).toEqual([[false]]);
  });

  test('a reply opens the composer without the keyboard, and clearing it hides the composer', () => {
    const shellRef = createRef<ChatInputShellHandle>();

    renderShell({
      channelId: '790',
      idleHeight: 60,
      shellRef,
      user: createTestUser(),
    });

    act(() => {
      shellRef.current?.setReplyTo({
        messageId: 'parent-1',
        username: 'Streamer',
        message: 'hi',
        login: 'streamer',
      });
    });

    expect(screen.getByTestId('chat-composer')).toBeTruthy();

    act(() => shellRef.current?.clearReply());

    expect(screen.queryByTestId('chat-composer')).toBeNull();
  });

  test('dragging the composer down without the keyboard hides it and keeps the reply', () => {
    const shellRef = createRef<ChatInputShellHandle>();

    renderShell({
      channelId: '792',
      idleHeight: 60,
      shellRef,
      user: createTestUser(),
    });

    act(() => {
      shellRef.current?.setReplyTo({
        messageId: 'parent-1',
        username: 'Streamer',
        message: 'hi',
        login: 'streamer',
      });
    });

    act(() => composerDismissGesture.mock.lastCall?.[0]?.());

    expect(screen.queryByTestId('chat-composer')).toBeNull();

    expect(latestComposerProps().placeholder).toBe('Reply to Streamer');
  });

  test('an emote picked after the keyboard closes opens the composer', () => {
    const shellRef = createRef<ChatInputShellHandle>();

    mockSetText.mockImplementation(text =>
      latestComposerProps().onChangeText(text),
    );

    renderShell({
      channelId: '791',
      idleHeight: 60,
      shellRef,
      user: createTestUser(),
    });

    act(() => latestComposerProps().onFocusChange?.(true));
    act(() => latestComposerProps().onFocusChange?.(false));

    expect(screen.queryByTestId('chat-composer')).toBeNull();

    act(() => shellRef.current?.appendEmote('KEKW'));

    expect(screen.getByTestId('chat-composer')).toBeTruthy();
  });

  test('a draft comes back when the viewer returns to the channel', () => {
    const user = createTestUser();

    renderShell({ user });
    act(() => latestComposerProps().onChangeText('half a thought'));
    screen.unmount();

    renderShell({ channelId: '456', user });

    expect(latestComposerProps().initialText).toBe('');

    screen.unmount();

    renderShell({ user });

    expect(latestComposerProps().initialText).toBe('half a thought');

    act(() => latestComposerProps().onChangeText(''));
    screen.unmount();

    renderShell({ user });

    expect(latestComposerProps().initialText).toBe('');
  });

  test('/refresh with trailing text still refreshes instead of toasting usage', () => {
    const onRefreshCommand = jest.fn();

    renderShell({
      onRefreshCommand,
      user: createTestUser({
        id: '1',
        login: 'someone',
        display_name: 'Someone',
      }),
    });

    act(() => {
      latestComposerProps().onChangeText('/refresh please');
    });

    act(() => {
      latestComposerProps().onSubmit();
    });

    expect(onRefreshCommand).toHaveBeenCalledTimes(1);
  });

  test('a reply transmits the raw body so Twitch does not double the @mention', () => {
    const sendMessage = jest.fn();
    const processMessageEmotes = jest.fn();
    const shellRef = createRef<ChatInputShellHandle>();

    renderShell({
      processMessageEmotes,
      sendMessage,
      shellRef,
      user: createTestUser({
        id: '1',
        login: 'someone',
        display_name: 'Someone',
      }),
    });

    act(() => {
      shellRef.current?.setReplyTo({
        messageId: 'parent-1',
        username: 'Streamer',
        message: 'hi',
        login: 'streamer',
      });
    });

    act(() => {
      latestComposerProps().onChangeText('hello');
    });

    act(() => {
      latestComposerProps().onSubmit();
    });

    // Twitch itself prepends `@Streamer `; the body we send stays raw.
    expect(sendMessage).toHaveBeenCalledWith(
      'testchannel',
      'hello',
      'parent-1',
    );

    expect(processMessageEmotes.mock.calls[0]?.[0]).toEqual('@Streamer hello');
  });

  test('the optimistic own message leaves out the 7TV badge when 7TV badges are off', () => {
    const show7tvBadges = getPreferences().show7tvBadges;
    const processMessageEmotes = jest.fn();

    preferences$.show7tvBadges.set(false);
    setUserBadge('1', 'badge-paint');

    renderShell({
      processMessageEmotes,
      user: createTestUser({
        id: '1',
        login: 'someone',
        display_name: 'Someone',
      }),
    });

    act(() => {
      latestComposerProps().onChangeText('hello');
    });

    act(() => {
      latestComposerProps().onSubmit();
    });

    preferences$.show7tvBadges.set(show7tvBadges);
    clearUserCosmeticsCache();

    expect(processMessageEmotes.mock.calls[0]?.[2]?.badges).toEqual([]);
  });
});
