import {
  type Ref,
  useCallback,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';

import type { SlashCommandDefinition } from '@app/components/chat/util/slash-command-definitions/types';
import { impact } from '@app/lib/haptics';
import type { ChatUser } from '@app/types/chat/chatMessage';
import type { SanitisedEmote } from '@app/types/emote';
import {
  MAX_MESSAGE_LENGTH,
  messageLength,
} from '@app/utils/chat/maxMessageLength';

import { getEditCursorPosition } from '../util/getEditCursorPosition';
import { useWordInfo } from './use-word-info';

export interface ChatComposerHandle {
  focus: () => void;
  blur: () => void;
  setText: (text: string) => void;
}

const CHARACTER_COUNT_VISIBLE_FROM = MAX_MESSAGE_LENGTH - 50;

interface UseChatComposerControllerOptions {
  /**
   * Hidden characters the send path prepends (the `@user ` on a reply), counted
   * so the composer cannot green-light a message Twitch will drop for length.
   */
  reservedCharacters?: number;
  onChangeText?: (text: string) => void;
  onSubmit?: () => void;
  onFocusChange?: (isFocused: boolean) => void;
  initialText?: string;
  canSend: boolean;
  ref?: Ref<ChatComposerHandle>;
  focusInput: () => void;
  blurInput: () => void;
  applyCursor?: (cursor: number) => void;
}

export function useChatComposerController({
  reservedCharacters = 0,
  onChangeText,
  onSubmit,
  onFocusChange,
  initialText = '',
  canSend,
  ref,
  focusInput,
  blurInput,
  applyCursor,
}: UseChatComposerControllerOptions) {
  const [text, setText] = useState(initialText);
  const textRef = useRef(initialText);
  const [cursorPosition, setCursorPosition] = useState(initialText.length);

  const [selection, setSelection] = useState<
    { start: number; end: number } | undefined
  >(undefined);

  const [isFocused, setIsFocused] = useState(false);
  const [lastSentMessage, setLastSentMessage] = useState('');

  const hasText = text.length > 0;
  const wireLength = messageLength(text) + reservedCharacters;
  const isOverLimit = wireLength > MAX_MESSAGE_LENGTH;
  const submitEnabled = canSend && !isOverLimit;
  const remainingCharacters = MAX_MESSAGE_LENGTH - wireLength;
  const showCharacterCount = wireLength >= CHARACTER_COUNT_VISIBLE_FROM;
  const canRecallLastMessage = !hasText && lastSentMessage.length > 0;

  const { wordInfo, isUserMention, isEmoteSearch, isCommandSearch } =
    useWordInfo({
      text,
      cursorPosition,
    });

  const showUserRail = isFocused && isUserMention;
  const showEmoteRail = isFocused && isEmoteSearch;
  const showCommandRail = isFocused && isCommandSearch;

  const writeText = useCallback(
    (next: string, nextCursor?: number) => {
      textRef.current = next;
      setText(next);
      const cursor = nextCursor ?? next.length;
      setCursorPosition(cursor);
      applyCursor?.(cursor);
      onChangeText?.(next);
    },
    [applyCursor, onChangeText],
  );

  useImperativeHandle(
    ref,
    () => ({
      focus: focusInput,
      blur: blurInput,
      setText: (next: string) => {
        writeText(next);
      },
    }),
    [blurInput, focusInput, writeText],
  );

  const handleChangeText = useCallback(
    (next: string) => {
      const previous = textRef.current;

      if (previous === next) {
        return;
      }

      textRef.current = next;
      setText(next);
      setCursorPosition(getEditCursorPosition(previous, next));
      setSelection(undefined);
      onChangeText?.(next);
    },
    [onChangeText],
  );

  const handleFocusChange = useCallback(
    (nextIsFocused: boolean) => {
      setIsFocused(nextIsFocused);
      onFocusChange?.(nextIsFocused);
    },
    [onFocusChange],
  );

  const handleSelectionChange = useCallback((start: number) => {
    setCursorPosition(start);
  }, []);

  const handleSubmit = useCallback(() => {
    const latestLength = messageLength(textRef.current) + reservedCharacters;

    if (!canSend || latestLength > MAX_MESSAGE_LENGTH) {
      return;
    }

    const sent = textRef.current.trim();

    if (sent) {
      setLastSentMessage(sent);
    }

    impact('light');
    onSubmit?.();
    blurInput();
  }, [blurInput, canSend, onSubmit, reservedCharacters]);

  const recallLastMessage = useCallback(() => {
    if (!lastSentMessage) {
      return;
    }

    writeText(lastSentMessage);
    focusInput();
  }, [focusInput, lastSentMessage, writeText]);

  const handleEmotePress = useCallback(
    (emote: SanitisedEmote) => {
      const beforeWord = text.substring(0, wordInfo.start);
      const afterWord = text.substring(wordInfo.end);
      const newText = `${beforeWord}${emote.name}${afterWord}`;
      const newCursor = wordInfo.start + emote.name.length;
      writeText(newText, newCursor);
    },
    [text, wordInfo.end, wordInfo.start, writeText],
  );

  const handleUserSelect = useCallback(
    (user: ChatUser) => {
      const beforeWord = text.substring(0, wordInfo.start);
      const afterWord = text.substring(wordInfo.end);
      const newText = `${beforeWord}${user.name} ${afterWord}`;
      const newCursor = wordInfo.start + user.name.length + 1;
      writeText(newText, newCursor);
    },
    [text, wordInfo.end, wordInfo.start, writeText],
  );

  const handleCommandSelect = useCallback(
    (command: SlashCommandDefinition) => {
      const beforeWord = text.substring(0, wordInfo.start);
      const afterWord = text.substring(wordInfo.end);
      const newText = `${beforeWord}/${command.name} ${afterWord}`;
      const newCursor = wordInfo.start + command.name.length + 2;
      writeText(newText, newCursor);
    },
    [text, wordInfo.end, wordInfo.start, writeText],
  );

  return {
    text,
    selection,
    setSelection,
    handleFocusChange,
    showUserRail,
    showEmoteRail,
    showCommandRail,
    wordInfo,
    submitEnabled,
    isOverLimit,
    remainingCharacters,
    showCharacterCount,
    canRecallLastMessage,
    recallLastMessage,
    handleChangeText,
    handleSelectionChange,
    handleSubmit,
    handleEmotePress,
    handleUserSelect,
    handleCommandSelect,
  };
}
