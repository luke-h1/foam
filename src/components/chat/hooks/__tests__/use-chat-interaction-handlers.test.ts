import { KeyboardController } from 'react-native-keyboard-controller';

import { act, renderHook } from '@testing-library/react-native';

import {
  createChatMessage,
  createMessageActionData,
  createSevenTvEmote,
} from '@app/components/chat/__tests__/__fixtures__/chatFactories.fixture';
import type { ReplyToData } from '@app/components/chat/components/ChatInputSection.types';
import type { ChatInputShellHandle } from '@app/components/chat/components/ChatInputShell';
import {
  useChatComposerActions,
  useChatOverlayActions,
} from '@app/components/chat/hooks/use-chat-interaction-handlers';
import { sevenTvService } from '@app/services/seven-tv-service';
import { clearUserCosmeticsCache } from '@app/store/chat/actions/cosmetics';
import * as messagesActions from '@app/store/chat/actions/messages';
import { clearFetchedCosmeticsUsers } from '@app/store/chat/actions/user-cosmetics-fetch';
import {
  chatOverlays$,
  createEmptyChatOverlayState,
} from '@app/store/chat/observables/chat-overlays';
import type { EmotePressData } from '@app/store/chat/types/chat-press-data';
import { createRef } from '@app/test/create-ref';
import { createEmoteToken } from '@app/utils/chat/__tests__/__fixtures__/messageToken.fixture';

jest.spyOn(sevenTvService, 'get7tvUserId').mockResolvedValue('');

function renderComposerActions() {
  const inputShell = {
    appendEmote: jest.fn(),
    appendMention: jest.fn(),
    insertPhrase: jest.fn(),
    clearReply: jest.fn(),
    setReplyTo: jest.fn(),
  };

  const hook = renderHook(() =>
    useChatComposerActions({
      inputShellRef: createRef<ChatInputShellHandle | null>(inputShell),
    }),
  );

  return {
    hook,
    inputShell,
  };
}

const CHANNEL_ID = 'channel-1';

function renderOverlayActions() {
  return renderHook(() => useChatOverlayActions(CHANNEL_ID));
}

describe('useChatComposerActions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    messagesActions.clearMessages();
    clearUserCosmeticsCache();
    clearFetchedCosmeticsUsers();
  });

  test('sets composer reply context from the selected chat message', () => {
    const replyMessage = createChatMessage({
      text: 'replying with Kappa',
      tags: {
        id: 'reply-1',
        login: 'viewer',
        'display-name': 'Viewer',
        'user-id': 'viewer-user',
        color: '#00ff00',
      },
    });

    const { hook, inputShell } = renderComposerActions();

    act(() => {
      hook.result.current.handleReply(replyMessage);
    });

    expect(inputShell.setReplyTo.mock.calls[0]?.[0]).toEqual<ReplyToData>({
      color: '#00ff00',
      message: 'replying with Kappa',
      messageParts: replyMessage.message,
      messageId: 'reply-1',
      login: 'viewer',
      userId: 'viewer-user',
      username: 'Viewer',
    });
  });

  test('inserts emotes and mentions into the composer', () => {
    const { hook, inputShell } = renderComposerActions();

    act(() => {
      hook.result.current.handleEmoteSelect('Kappa');

      hook.result.current.handleEmoteSelect(
        createSevenTvEmote({ name: 'OMEGALUL' }),
      );

      hook.result.current.appendMentionToComposer('targetUser');
      hook.result.current.insertPhraseToComposer('be right back');
    });

    expect(inputShell.appendEmote.mock.calls).toEqual([
      ['Kappa'],
      ['OMEGALUL'],
    ]);

    expect(inputShell.appendMention).toHaveBeenCalledWith('targetUser');

    expect(inputShell.insertPhrase).toHaveBeenCalledWith('be right back');
  });
});

describe('useChatOverlayActions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    chatOverlays$.set(createEmptyChatOverlayState(CHANNEL_ID));
  });

  test('each press writes its surface to the overlay store', () => {
    const message = createChatMessage();
    const hook = renderOverlayActions();

    const emote: EmotePressData = createEmoteToken('Kappa', {
      name: 'Kappa',
      original_name: 'Kappa',
      site: '7TV Channel',
      url: 'https://cdn.example.test/kappa.webp',
      creator: null,
      emote_link: 'https://cdn.example.test/kappa.webp',
    });

    const usernameData = {
      username: 'Viewer',
      displayName: 'Viewer',
      userId: 'user-1',
      color: '#9146ff',
    };

    act(() => {
      hook.result.current.handleOpenEmoteSheet();
    });

    expect(chatOverlays$.peek().isEmoteSheetMounted).toBe(true);

    expect(KeyboardController.dismiss).toHaveBeenCalledTimes(1);

    act(() => {
      hook.result.current.handleOpenSettingsSheet();
    });

    expect(chatOverlays$.peek().isSettingsSheetMounted).toBe(true);

    expect(chatOverlays$.peek().isEmoteSheetMounted).toBe(false);

    act(() => {
      hook.result.current.handleEmotePress(emote);
    });

    expect(chatOverlays$.peek().selectedEmote).toEqual(emote);

    act(() => {
      hook.result.current.handleMessageLongPress(
        createMessageActionData(message),
      );
    });

    expect(chatOverlays$.peek().selectedMessage).toEqual(
      createMessageActionData(message),
    );

    act(() => {
      hook.result.current.handleUsernamePress(usernameData);
    });

    expect(chatOverlays$.peek().selectedUser).toEqual(usernameData);
  });
});
