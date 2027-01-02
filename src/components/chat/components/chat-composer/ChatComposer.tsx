import { memo, useCallback, useEffect, useMemo, useRef } from 'react';
import {
  Keyboard,
  Text as NativeText,
  TextInput,
  type TextInputInstance,
  View,
} from 'react-native';

import { PressableScale } from 'pressto';

import { SymbolView } from '@app/components/ui/icon/Icon';
import { Text } from '@app/components/ui/text/Text';
import { theme } from '@app/styles/themes';

import { chatComposerStyles as styles } from './ChatComposer.styles';
import type { ChatComposerProps } from './ChatComposer.types';
import { CommandSuggestionRail } from './CommandSuggestionRail';
import { ComposerOverflowButton } from './components/ComposerOverflowButton';
import { EmoteSuggestionRail } from './EmoteSuggestionRail';
import { useChatComposerController } from './hooks/use-chat-composer-controller';
import { UserSuggestionRail } from './UserSuggestionRail';
import { buildComposerOverflowActions } from './util/buildComposerOverflowActions';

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
  const inputRef = useRef<TextInputInstance>(null);

  const focusInput = useCallback(() => {
    inputRef.current?.focus();
  }, []);

  const blurInput = useCallback(() => {
    inputRef.current?.blur();
  }, []);

  // The Android back button hides the keyboard but keeps the field focused.
  useEffect(() => {
    const subscription = Keyboard.addListener('keyboardDidHide', blurInput);

    return () => subscription.remove();
  }, [blurInput]);

  const {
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
      setSelection({
        start: cursor,
        end: cursor,
      });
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
    <View style={styles.mainContainer}>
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
            styles.characterCount,
            isOverLimit ? styles.characterCountOverLimit : undefined,
          ]}
        >
          {remainingCharacters}
        </Text>
      ) : null}

      <View style={styles.row}>
        <ComposerOverflowButton
          {...{ actions: overflowActions, busy: isUploadingImage }}
        />

        <View
          style={[styles.pill, isOverLimit ? styles.pillOverLimit : undefined]}
        >
          <View style={styles.inputWrapper}>
            <TextInput
              ref={inputRef}
              autoCapitalize='none'
              autoComplete='off'
              autoCorrect={false}
              blurOnSubmit
              multiline
              onChangeText={handleChangeText}
              onFocus={() => handleFocusChange(true)}
              onBlur={() => handleFocusChange(false)}
              onSelectionChange={event =>
                handleSelectionChange(event.nativeEvent.selection.start)
              }
              onSubmitEditing={handleSubmit}
              selection={selection}
              value={text}
              accessibilityLabel='Send a message'
              accessibilityHint={placeholder}
              returnKeyType='send'
              cursorColor={theme.color.accent}
              selectionColor={theme.color.textSelection}
              selectionHandleColor={theme.color.accent}
              style={styles.input}
              submitBehavior='blurAndSubmit'
              /**
               * Android: without this, landscape drops into the fullscreen IME
               * editor, covering the stream and chat.
               */
              disableFullscreenUI
              underlineColorAndroid='transparent'
            />

            {/**
             * Android sizes a multiline input to fit its wrapped hint, so a
             * narrow landscape pane grows the composer. Draw the placeholder
             * on one line instead.
             */}
            {text.length === 0 ? (
              <NativeText
                importantForAccessibility='no-hide-descendants'
                numberOfLines={1}
                pointerEvents='none'
                style={styles.placeholder}
              >
                {placeholder}
              </NativeText>
            ) : null}
          </View>

          {onPressAdd ? (
            <PressableScale
              accessibilityLabel='Open emote picker'
              accessibilityRole='button'
              style={styles.pillGlyphSlot}
              onPress={onPressAdd}
            >
              <SymbolView
                name='face.smiling'
                size={22}
                tintColor={theme.color.textSecondary}
              />
            </PressableScale>
          ) : null}
        </View>

        {canSend ? (
          <PressableScale
            style={[
              styles.submitButton,
              {
                backgroundColor: submitEnabled
                  ? theme.color.accent
                  : theme.color.fill,
              },
            ]}
            accessibilityLabel='Send message'
            accessibilityRole='button'
            accessibilityState={{ disabled: !submitEnabled }}
            onPress={handleSubmit}
          >
            <SymbolView
              name='arrow.up'
              size={20}
              tintColor={
                submitEnabled ? theme.color.onAccent : theme.color.textSecondary
              }
            />
          </PressableScale>
        ) : null}
      </View>
    </View>
  );
}

export const ChatComposer = memo(ChatComposerComponent);
