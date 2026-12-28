import {
  memo,
  type Ref,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';
import { View, type ViewInstance } from 'react-native';
import {
  KeyboardStickyView,
  useReanimatedKeyboardAnimation,
} from 'react-native-keyboard-controller';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useKeyboardChatComposerInset } from '@legendapp/list/keyboard';

import { useAuthContext } from '@app/context/AuthContext';
import { BenchFrameProbe } from '@app/dev/image-benchmark/BenchFrameProbe.gate';
import { useSyncPaintRendererFlag } from '@app/hooks/firebase/use-sync-paint-renderer-flag';
import { preloadKeyboardOnce } from '@app/lib/keyboard';
import { CachedEmotesProvider } from '@app/providers/cached-emotes-provider/CachedEmotesProvider';
import { setChatFrontTrimSuspended } from '@app/store/chat/actions/messages';
import { chatStore$ } from '@app/store/chat/observables/chat-store';
import { useCosmeticBindingsVersion } from '@app/store/chat/react/selectors';
import { useChatRenderPreferences } from '@app/store/preference-store';

import { styles } from './Chat.styles';
import { ChatEmoteReprocessor } from './components/ChatEmoteReprocessor';
import type { ChatInputShellHandle } from './components/ChatInputShell';
import { ChatInputShell } from './components/ChatInputShell';
import type { ChatListRef } from './components/ChatList';
import { ChatMessagePane } from './components/ChatMessagePane';
import { ChatOverlayLayer } from './components/ChatOverlayLayer';
import { ResumeScroll } from './components/ResumeScroll';
import { useChatScroll } from './hooks/use-chat-scroll';
import { useChatSession } from './hooks/use-chat-session';
import { useChatSurface } from './hooks/use-chat-surface';
import { useChatTransientState } from './hooks/use-chat-transient-state';

const ESTIMATED_COMPOSER_HEIGHT = 56;

export interface ChatHandle {
  startWriting: () => void;
}

export interface ChatProps {
  applyTopInset?: boolean;
  channelId: string;
  channelName: string;
  /**
   * See `ChatInputShell`.
   */
  idleComposerHeight?: number;
  onWritingChange?: (isWriting: boolean) => void;
  ref?: Ref<ChatHandle>;
  transparent?: boolean;
  includeHorizontalSafeArea?: boolean;
  // DEV/perf only: drops the live Twitch transports so the synthetic flood is
  // the sole deterministic source; channel emote/badge sets still load so fake messages render real emotes.
  syntheticTransport?: boolean;
}

export const Chat = memo(
  ({
    applyTopInset = true,
    channelName,
    channelId,
    idleComposerHeight,
    onWritingChange,
    ref,
    transparent = false,
    syntheticTransport = false,
    includeHorizontalSafeArea = true,
  }: ChatProps) => {
    const { user } = useAuthContext();
    const preferences = useChatRenderPreferences();
    const insets = useSafeAreaInsets();
    const messages$ = chatStore$.messages;
    const currentUsername = user?.login ?? user?.display_name;

    const {
      closeSearch,
      hasActiveFilters,
      handleClearFilters,
      handleSearchQueryChange,
      handleToggleShowOnlyMentions,
      hiddenPhrases,
      hiddenUsers,
      hidePhraseFromView,
      hideUserFromView,
      highlightedReplyTargetTimeoutRef,
      highlightedUsers,
      searchActive,
      searchQuery,
      setHighlightedReplyTargetMessageId,
      showOnlyMentions,
      toggleHighlightedUser,
    } = useChatTransientState(channelId);

    const listRef = useRef<ChatListRef | null>(null);
    const inputShellRef = useRef<ChatInputShellHandle>(null);
    const composerRef = useRef<ViewInstance>(null);

    useImperativeHandle(ref, () => ({
      startWriting: () => inputShellRef.current?.focus(),
    }));

    const { contentInsetEndAdjustment, onComposerLayout } =
      useKeyboardChatComposerInset(
        listRef,
        // SAFETY: legend-list types the host as Pick<View, 'measure'>; under
        // the Strict API measure lives on ViewInstance.
        composerRef as { current: Pick<ViewInstance, 'measure'> | null },
        idleComposerHeight ?? insets.bottom + ESTIMATED_COMPOSER_HEIGHT,
      );

    const keyboard = useReanimatedKeyboardAnimation();

    const resumeScrollLiftStyle = useAnimatedStyle(() => ({
      transform: [
        {
          translateY:
            keyboard.height.value -
            contentInsetEndAdjustment.value +
            keyboard.progress.value * insets.bottom,
        },
      ],
    }));

    const getMessagesLength = useCallback(
      () => messages$.peek().length,
      [messages$],
    );

    const {
      isAtBottom,
      isScrollingToBottom,
      shouldMaintainScrollAtEnd,
      scrollAnchor,
      scrollHandlers,
      scrollToBottom,
      cleanup: cleanupScroll,
    } = useChatScroll({
      listRef,
      getMessagesLength,
    });

    useEffect(() => {
      preloadKeyboardOnce();
    }, []);

    // While scrolled up (maintainVisibleContentPosition active) pause front-trim
    // of the message window so removing the oldest rows can't re-anchor the list
    // to the top; trimming resumes when the user returns to the bottom.
    useEffect(() => {
      setChatFrontTrimSuspended(!shouldMaintainScrollAtEnd);
      return () => {
        setChatFrontTrimSuspended(false);
      };
    }, [shouldMaintainScrollAtEnd]);

    const {
      emoteLoadStatus,
      forceFlush,
      handleViewableMessagesChange,
      isChatConnected,
      processedMessageIdsRef,
      processMessageEmotes,
      reconnect,
      refetchEmotes,
      reprocessAllMessages,
      sendMessage,
      twitchConnectionState,
    } = useChatSession({
      channelId,
      channelName,
      cleanupScroll,
      listRef,
      messages$,
      preferences,
      scrollAnchor,
      scrollToBottom,
      syntheticTransport,
      user,
    });

    const {
      chatAssetPreferenceKey,
      getItemType,
      handleOpenEmoteSheet,
      handleOpenSettingsSheet,
      handleRefreshEmotesAndBadges,
      handleRefreshPinnedMessage,
      handleResumeScrollToBottom,
      handleUnpinPinnedMessage,
      keyExtractor,
      messageListExtraData,
      overlayProps,
      paneFlags,
      pinnedMessage,
      pinnedMessageBusy,
      renderItem,
    } = useChatSurface({
      channelId,
      channelName,
      forceFlush,
      hiddenUsers,
      hidePhraseFromView,
      hideUserFromView,
      highlightedReplyTargetTimeoutRef,
      highlightedUsers,
      inputShellRef,
      listRef,
      messages$,
      noteScrollAwayIntent: scrollAnchor.noteScrollAwayIntent,
      preferences,
      reconnect,
      refetchEmotes,
      reprocessAllMessages,
      scrollToBottom,
      setHighlightedReplyTargetMessageId,
      shouldMaintainScrollAtEnd,
      showOnlyMentions,
      toggleHighlightedUser,
      twitchConnectionState,
      user,
    });

    useSyncPaintRendererFlag();
    const cosmeticBindingsVersion = useCosmeticBindingsVersion();
    const emoteReprocessKey = `${chatAssetPreferenceKey}|${cosmeticBindingsVersion}`;

    return (
      <CachedEmotesProvider channelId={channelId}>
        <View
          style={[
            styles.wrapper,
            transparent && styles.wrapperTransparent,
            applyTopInset && { paddingTop: insets.top },
          ]}
        >
          {syntheticTransport ? <BenchFrameProbe /> : null}
          <ChatEmoteReprocessor
            {...{
              channelId,
              emoteLoadStatus,
              messages$,
              processedMessageIdsRef,
              reprocessKey: emoteReprocessKey,
              userLogin: user?.login,
            }}
          />
          <View style={styles.keyboardAvoidingView}>
            <View style={styles.chatContainer}>
              <ChatMessagePane
                {...{
                  channelId,
                  channelName,
                  contentInsetEndAdjustment,
                  currentUsername,
                  hiddenUsers,
                  hiddenPhrases,
                  paneFlags,
                  listRef,
                  scrollHandlers,
                  renderItem,
                  keyExtractor,
                  getItemType,
                  messageListExtraData,
                  onClearFilters: handleClearFilters,
                  hasActiveFilters,
                  onCloseSearch: closeSearch,
                  onSearchQueryChange: handleSearchQueryChange,
                  onRefreshPinnedMessage: handleRefreshPinnedMessage,
                  onToggleShowOnlyMentions: handleToggleShowOnlyMentions,
                  onUnpinPinnedMessage: handleUnpinPinnedMessage,
                  onViewableMessagesChange: handleViewableMessagesChange,
                  pinnedMessage,
                  pinnedMessageBusy,
                  searchActive,
                  searchQuery,
                }}
              />

              {preferences.showUnreadJumpPill &&
              !isAtBottom &&
              !isScrollingToBottom ? (
                <Animated.View
                  pointerEvents='box-none'
                  style={[styles.resumeScrollLift, resumeScrollLiftStyle]}
                >
                  <ResumeScroll onScrollToBottom={handleResumeScrollToBottom} />
                </Animated.View>
              ) : null}
            </View>

            <KeyboardStickyView
              offset={{ closed: 0, opened: insets.bottom }}
              style={styles.inputStickyView}
            >
              <View
                collapsable={false}
                onLayout={onComposerLayout}
                ref={composerRef}
              >
                <ChatInputShell
                  key={user?.id ?? 'signed-out'}
                  {...{
                    ref: inputShellRef,
                    channelId,
                    channelName,
                    idleHeight: idleComposerHeight,
                    isChatConnected,
                    onOpenEmoteSheet: handleOpenEmoteSheet,
                    onOpenSettingsSheet: handleOpenSettingsSheet,
                    onRefreshCommand: handleRefreshEmotesAndBadges,
                    onWritingChange,
                    processMessageEmotes,
                    sendMessage,
                    user,
                    includeHorizontalSafeArea,
                  }}
                />
              </View>
            </KeyboardStickyView>

            <ChatOverlayLayer {...overlayProps} />
          </View>
        </View>
      </CachedEmotesProvider>
    );
  },
);
