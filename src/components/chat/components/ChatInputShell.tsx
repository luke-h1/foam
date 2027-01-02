import {
  memo,
  type Ref,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { useWindowDimensions, View } from 'react-native';
import { KeyboardController } from 'react-native-keyboard-controller';

import { toast } from 'sonner-native';

import { getChatUserState } from '@app/components/chat/util/chat-user-state';
import { getCurrentEmoteData } from '@app/store/chat/actions/channel-load';
import {
  getChatDraft,
  setChatDraft,
} from '@app/store/chat/actions/chat-drafts';
import { getMessageBadges } from '@app/store/chat/actions/shared-chat-badges/getMessageBadges';
import { getPreferences } from '@app/store/preference-store';
import type { AnyChatMessageType } from '@app/types/chat/chatMessage';
import type { UserInfoResponse } from '@app/types/twitch/user';
import { createOptimisticMessage } from '@app/utils/chat/message-handlers/createOptimisticMessage';
import { createOptimisticUserState } from '@app/utils/chat/message-handlers/createOptimisticUserState';
import { createUserStateFromTags } from '@app/utils/chat/message-handlers/createUserStateFromTags';
import { parseActionCommand } from '@app/utils/chat/parse-action-message/parseActionCommand';
import { logger } from '@app/utils/logger';

import { useChatImageUpload } from '../hooks/use-chat-image-upload';
import { parseModCommand } from '../util/mod-commands/parseModCommand';
import { runModCommand } from '../util/mod-commands/runModCommand';
import { findSlashCommandDefinition } from '../util/slash-command-definitions/findSlashCommandDefinition';
import { isRefreshCommand } from '../util/slash-command-definitions/isRefreshCommand';
import type { ChatComposerHandle } from './chat-composer/hooks/use-chat-composer-controller';
import { appendWithSpace } from './chat-composer/util/appendWithSpace';
import { formatReplyPrefix } from './chat-composer/util/formatReplyPrefix';
import { ChatInputSection } from './ChatInputSection';
import type { ReplyToData } from './ChatInputSection.types';
import { ChatSignInBar } from './ChatSignInBar';

export interface ChatInputShellHandle {
  focus: () => void;
  appendEmote: (emoteName: string) => void;
  appendMention: (username: string) => void;
  insertPhrase: (text: string) => void;
  clearReply: () => void;
  setReplyTo: (replyTo: ReplyToData | null) => void;
}

interface ChatInputShellProps {
  channelId: string;
  channelName: string;
  /**
   * The space to keep while the viewer is not writing. The composer is hidden
   * then. Without this the composer always shows.
   */
  idleHeight?: number;
  isChatConnected: () => boolean;
  onOpenEmoteSheet: () => void;
  onOpenSettingsSheet: () => void;
  onRefreshCommand: () => void;
  onWritingChange?: (isWriting: boolean) => void;
  processMessageEmotes: (
    text: string,
    userstate: ReturnType<typeof createUserStateFromTags>,
    baseMessage: AnyChatMessageType,
    userId?: string,
    countUnread?: boolean,
  ) => void | Promise<void>;
  sendMessage: (
    channel: string,
    message: string,
    replyParentMsgId?: string,
  ) => void;
  user?: UserInfoResponse;
  includeHorizontalSafeArea?: boolean;
  ref?: Ref<ChatInputShellHandle>;
}

export const ChatInputShell = memo(function ChatInputShell({
  channelId,
  channelName,
  idleHeight,
  isChatConnected,
  onOpenEmoteSheet,
  onOpenSettingsSheet,
  onRefreshCommand,
  onWritingChange,
  processMessageEmotes,
  sendMessage,
  user,
  includeHorizontalSafeArea = true,
  ref,
}: ChatInputShellProps) {
  const chatInputRef = useRef<ChatComposerHandle>(null);
  const { width, height } = useWindowDimensions();
  const isShortLandscapeWindow = width > height && height < 500;
  const draftKey = `${user?.id}:${channelId}`;
  const [initialDraft] = useState(() => getChatDraft(draftKey));
  const [draft, setDraft] = useState(initialDraft);
  const [isFocused, setIsFocused] = useState(false);
  const [isOpenWithoutKeyboard, setIsOpenWithoutKeyboard] = useState(false);
  const { messageInput, replyTo } = draft;
  const messageInputRef = useRef(messageInput);
  const isAuthenticated = Boolean(user?.id && user.login);

  const clearDraft = useCallback(() => {
    messageInputRef.current = '';
    chatInputRef.current?.setText('');
    setDraft({ messageInput: '', replyTo: null });
  }, []);

  const handleComposerTextChange = useCallback((text: string) => {
    messageInputRef.current = text;
    setDraft(prev => ({ ...prev, messageInput: text }));
  }, []);

  const handleFocusChange = useCallback((nextIsFocused: boolean) => {
    setIsFocused(nextIsFocused);
    setIsOpenWithoutKeyboard(false);
  }, []);

  const writeComposerText = useCallback((next: string) => {
    messageInputRef.current = next;
    chatInputRef.current?.setText(next);
    setIsOpenWithoutKeyboard(true);
  }, []);

  const handleImageUploaded = useCallback(
    (url: string) => {
      writeComposerText(appendWithSpace(messageInputRef.current, url));
    },
    [writeComposerText],
  );

  const { isUploading: isUploadingImage, pickAndUpload } =
    useChatImageUpload(handleImageUploaded);

  const hasDraft = messageInput.length > 0 || replyTo !== null;

  const isWriting =
    isFocused || isUploadingImage || (isOpenWithoutKeyboard && hasDraft);

  useEffect(() => {
    setChatDraft(draftKey, draft);
  }, [draft, draftKey]);

  useEffect(() => {
    // react-doctor-disable-next-line react-doctor/no-pass-live-state-to-parent, react-doctor/no-prop-callback-in-effect -- runs only when writing starts or stops, not on each keystroke
    onWritingChange?.(isWriting);

    return () => onWritingChange?.(false);
  }, [isWriting, onWritingChange]);

  const handleAttachImage = useCallback(() => {
    void pickAndUpload();
  }, [pickAndUpload]);

  const handleClearReply = useCallback(() => {
    setDraft(prev => ({ ...prev, replyTo: null }));
  }, []);

  const handleSendMessage = useCallback(() => {
    const currentInput = messageInputRef.current;

    if (!currentInput.trim()) {
      return;
    }

    if (isRefreshCommand(currentInput)) {
      onRefreshCommand();
      clearDraft();
      void KeyboardController.dismiss();
      return;
    }

    // Twitch dropped slash commands from IRC in 2023; known moderation
    // commands run against Helix instead of going out as chat text.
    const modCommand = parseModCommand(currentInput);

    if (modCommand) {
      clearDraft();
      void KeyboardController.dismiss();
      runModCommand(modCommand, channelId, user?.id);
      return;
    }

    // A known command with missing or invalid args parses to null. Show the
    // usage instead of sending it to IRC as plain chat text, where Twitch
    // answers with an "Unrecognized command" notice.
    const [commandName = ''] = currentInput.trim().startsWith('/')
      ? currentInput.trim().slice(1).split(/\s+/)
      : [];

    const definition = commandName
      ? findSlashCommandDefinition(commandName)
      : undefined;

    if (definition) {
      toast.error(
        `Usage: /${definition.name} ${definition.argHint ?? ''}`.trimEnd(),
      );
      return;
    }

    if (!isChatConnected()) {
      logger.chat.warn('Sending chat message while IRC join state is stale');
    }

    const { isAction, text: actionBody } = replyTo
      ? { isAction: false, text: currentInput }
      : parseActionCommand(currentInput);

    if (isAction && !actionBody.trim()) {
      return;
    }

    // Twitch itself prepends `@<parent>` to a reply body for legacy client
    // compatibility, so the text we transmit must stay raw - prefixing it here
    // too broadcasts `@user @user ...`. The optimistic row keeps the prefix so
    // it matches the body Twitch echoes back.
    const transmittedText = currentInput;

    const messageText = replyTo
      ? `${formatReplyPrefix(replyTo.username)}${currentInput}`
      : actionBody;

    const optimisticUserstate = createOptimisticUserState({
      currentUserState: getChatUserState(),
      replyTo,
      user,
    });

    const emoteData = getCurrentEmoteData(channelId);

    const userBadges = getMessageBadges({
      emoteData,
      userstate: optimisticUserstate,
    });

    const optimisticMessage = createOptimisticMessage({
      badges: userBadges,
      channelName,
      isAction,
      messageText,
      replyTo,
      sentAt: Date.now(),
      timestampFormat: getPreferences().chatTimestampFormat,
      user,
      userstate: optimisticUserstate,
    });

    void processMessageEmotes(
      messageText,
      optimisticUserstate,
      optimisticMessage,
      undefined,
      false,
    );

    if (replyTo) {
      try {
        sendMessage(channelName, transmittedText, replyTo.messageId);
      } catch (error) {
        logger.chat.error('issue sending reply', error);
      }
    } else {
      sendMessage(channelName, transmittedText);
    }

    clearDraft();
    void KeyboardController.dismiss();
  }, [
    channelId,
    channelName,
    clearDraft,
    isChatConnected,
    onRefreshCommand,
    processMessageEmotes,
    replyTo,
    sendMessage,
    user,
  ]);

  useImperativeHandle(
    ref,
    () => ({
      focus: () => chatInputRef.current?.focus(),
      appendEmote: (emoteName: string) => {
        if (!isAuthenticated) {
          return;
        }

        writeComposerText(appendWithSpace(messageInputRef.current, emoteName));
      },
      appendMention: (username: string) => {
        if (!isAuthenticated) {
          return;
        }

        writeComposerText(
          appendWithSpace(messageInputRef.current, `@${username}`),
        );

        chatInputRef.current?.focus();
      },
      insertPhrase: (text: string) => {
        if (!isAuthenticated) {
          return;
        }

        writeComposerText(appendWithSpace(messageInputRef.current, text));
        chatInputRef.current?.focus();
      },
      clearReply: handleClearReply,
      setReplyTo: nextReplyTo => {
        if (!isAuthenticated) {
          return;
        }

        setDraft(prev => ({ ...prev, replyTo: nextReplyTo }));
        setIsOpenWithoutKeyboard(true);
      },
    }),
    [handleClearReply, isAuthenticated, writeComposerText],
  );

  if (!isAuthenticated && idleHeight !== undefined) {
    return <View style={{ height: idleHeight }} />;
  }

  if (!isAuthenticated) {
    return (
      <ChatSignInBar
        includeHorizontalSafeArea={includeHorizontalSafeArea}
        onOpenSettingsSheet={onOpenSettingsSheet}
      />
    );
  }

  const isHidden = idleHeight !== undefined && !isWriting;

  return (
    // React Native flattens the plain view, which moves the native field and drops its focus.
    <View
      collapsable={false}
      accessibilityElementsHidden={isHidden}
      importantForAccessibility={isHidden ? 'no-hide-descendants' : 'auto'}
      pointerEvents={isHidden ? 'none' : 'auto'}
      style={
        isHidden
          ? { height: idleHeight, opacity: 0, overflow: 'hidden' }
          : undefined
      }
    >
      <ChatInputSection
        {...{
          channelName,
          initialText: initialDraft.messageInput,
          messageInput,
          onChangeText: handleComposerTextChange,
          onSubmit: handleSendMessage,
          onFocusChange: handleFocusChange,
          onDismiss: () => setIsOpenWithoutKeyboard(false),
          onOpenEmoteSheet,
          onOpenSettingsSheet,
          onAttachImage: isShortLandscapeWindow ? undefined : handleAttachImage,
          isUploadingImage,
          replyTo,
          onClearReply: handleClearReply,
          inputRef: chatInputRef,
          includeHorizontalSafeArea,
        }}
      />
    </View>
  );
});
