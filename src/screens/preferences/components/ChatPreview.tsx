import { StyleSheet, View } from 'react-native';

import { ChatRow } from '@app/components/chat/components/chat-message/ChatRow';
import { SymbolView } from '@app/components/ui/icon/Icon';
import { Text } from '@app/components/ui/text/Text';
import {
  useChatRenderPreferences,
  usePreference,
} from '@app/store/preference-store';
import { theme } from '@app/styles/themes';

import {
  createChatPreviewMessages,
  PREVIEW_VIEWER_LOGIN,
} from '../util/createChatPreviewMessages';

const getMentionColor = () => theme.color.textSecondary;

export function ChatPreview() {
  const preferences = useChatRenderPreferences();
  const timestampFormat = usePreference('chatTimestampFormat');

  return (
    <View pointerEvents='none' testID='chat-preview'>
      {createChatPreviewMessages(preferences, timestampFormat).map(
        (message, index) => (
          <ChatRow
            key={message.id}
            {...message}
            currentUsername={
              preferences.highlightOwnMentions
                ? PREVIEW_VIEWER_LOGIN
                : undefined
            }
            density={preferences.chatDensity}
            fontScale={preferences.chatFontScale}
            getMentionColor={getMentionColor}
            messageDisplay={{
              disableEmoteAnimations: preferences.disableEmoteAnimations,
              isAlternatingRow:
                preferences.showAlternatingChatRows && index % 2 === 1,
              showInlineReplyContext: preferences.showInlineReplyContext,
              showTimestamp: preferences.chatTimestamps,
            }}
            style={styles.row}
          />
        ),
      )}

      {preferences.showUnreadJumpPill ? (
        <View style={styles.jumpPill}>
          <SymbolView
            name='arrow.down'
            size={16}
            tintColor={theme.color.text}
          />
          <Text type='caption' weight='semibold'>
            Jump to latest
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  jumpPill: {
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: theme.color.surfaceElevated,
    borderRadius: theme.radius.full,
    flexDirection: 'row',
    gap: theme.space8,
    marginTop: theme.space12,
    paddingHorizontal: theme.space16,
    paddingVertical: theme.space8,
  },
  row: {
    paddingHorizontal: theme.space16,
  },
});
