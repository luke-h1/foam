import { memo, useCallback, useMemo, useRef } from 'react';
import { View } from 'react-native';

import type { TextFieldRef } from '@expo/ui/swift-ui';

import { Text } from '@app/components/ui/text/Text';

import { chatComposerStyles } from './ChatComposer.styles';
import type { ChatComposerProps } from './ChatComposer.types';
import { CommandSuggestionRail } from './CommandSuggestionRail';
import { ComposerIconButton } from './components/ComposerIconButton.ios';
import { ComposerInput } from './components/ComposerInput.ios';
import { ComposerOverflowButton } from './components/ComposerOverflowButton';
import { EmoteSuggestionRail } from './EmoteSuggestionRail';
import { useChatComposerController } from './hooks/use-chat-composer-controller';
import { UserSuggestionRail } from './UserSuggestionRail';
import { buildComposerOverflowActions } from './util/buildComposerOverflowActions';
import { COMPOSER_GLYPH_SIZE } from './util/composerSizing';

function ChatComposerComponent({
  onChangeText,
  onSubmit,
  onFocusChange,
  onPressAdd,
  onAttachImage,
  onOpenSettings,
  isUploadingImage,
  initialText,
  placeholder,
  canSend,
  reservedCharacters,
  ref,
}: ChatComposerProps) {
  const inputRef = useRef<TextFieldRef>(null);

  const focusInput = useCallback(() => {
    void inputRef.current?.focus();
  }, []);

  const blurInput = useCallback(() => {
    void inputRef.current?.blur();
  }, []);

  const {
    text,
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
  } = useChatComposerController({
    onChangeText,
    onSubmit,
    onFocusChange,
    initialText,
    canSend,
    reservedCharacters,
    ref,
    focusInput,
    blurInput,
    applyCursor: cursor => {
      void inputRef.current?.setSelection(cursor, cursor);
    },
  });

  const overflowActions = useMemo(
    () =>
      buildComposerOverflowActions({
        canRecallLastMessage,
        isUploadingImage,
        onAttachImage,
        onOpenSettings,
        onRecallLastMessage: recallLastMessage,
      }),
    [
      canRecallLastMessage,
      isUploadingImage,
      onAttachImage,
      onOpenSettings,
      recallLastMessage,
    ],
  );

  return (
    <View style={chatComposerStyles.mainContainer}>
      {showEmoteRail ? (
        <EmoteSuggestionRail
          onSelect={handleEmotePress}
          searchTerm={wordInfo.searchTerm}
        />
      ) : null}
      {showUserRail ? (
        <UserSuggestionRail
          onSelect={handleUserSelect}
          searchTerm={wordInfo.searchTerm}
        />
      ) : null}
      {showCommandRail ? (
        <CommandSuggestionRail
          onSelect={handleCommandSelect}
          searchTerm={wordInfo.searchTerm}
        />
      ) : null}

      {showCharacterCount ? (
        <Text
          type='caption'
          weight='semibold'
          style={[
            chatComposerStyles.characterCount,
            isOverLimit
              ? chatComposerStyles.characterCountOverLimit
              : undefined,
          ]}
        >
          {remainingCharacters}
        </Text>
      ) : null}

      <View style={chatComposerStyles.row}>
        <ComposerOverflowButton
          {...{ actions: overflowActions, busy: isUploadingImage }}
        />

        <View
          style={[
            chatComposerStyles.pill,
            isOverLimit ? chatComposerStyles.pillOverLimit : undefined,
          ]}
        >
          <View style={chatComposerStyles.inputWrapper}>
            <ComposerInput
              ref={inputRef}
              placeholder={placeholder}
              value={text}
              onBlur={() => handleFocusChange(false)}
              onChangeText={handleChangeText}
              onFocus={() => handleFocusChange(true)}
              onSelectionChange={handleSelectionChange}
              onSubmit={handleSubmit}
            />
          </View>

          {onPressAdd ? (
            <View style={chatComposerStyles.pillGlyphSlot}>
              <ComposerIconButton
                icon='face.smiling'
                iconSize={20}
                label='Open emote picker'
                onPress={onPressAdd}
                quiet
                size={COMPOSER_GLYPH_SIZE}
              />
            </View>
          ) : null}
        </View>

        {canSend ? (
          <ComposerIconButton
            disabled={!submitEnabled}
            icon='arrow.up'
            iconSize={16}
            label='Send message'
            onPress={handleSubmit}
            prominent
          />
        ) : null}
      </View>
    </View>
  );
}

export const ChatComposer = memo(ChatComposerComponent);
