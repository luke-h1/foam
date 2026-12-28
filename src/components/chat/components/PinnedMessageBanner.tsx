import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@app/components/button/Button';
import { SymbolView } from '@app/components/ui/icon/Icon';
import { Text } from '@app/components/ui/text/Text';
import { theme } from '@app/styles/themes';

import type { PinnedChatMessageViewModel } from '../util/pinnedChatMessageViewModel';

interface PinnedMessageBannerProps {
  canModerateChat: boolean;
  onRefresh: () => void;
  onUnpin: () => void;
  pinnedMessage: PinnedChatMessageViewModel | null;
  pinnedMessageBusy: boolean;
}

export const PinnedMessageBanner = memo(
  ({
    canModerateChat,
    onRefresh,
    onUnpin,
    pinnedMessage,
    pinnedMessageBusy,
  }: PinnedMessageBannerProps) => {
    if (!pinnedMessage?.text.trim()) {
      return null;
    }

    return (
      <View style={styles.banner}>
        <View style={styles.message}>
          <Text type='caption' color='textSecondary' numberOfLines={1}>
            {pinnedMessage.senderName
              ? `${pinnedMessage.senderName} pinned`
              : 'Pinned'}
          </Text>
          <Text type='footnote' numberOfLines={2}>
            {pinnedMessage.text}
          </Text>
        </View>
        {canModerateChat ? (
          <>
            <Button
              disabled={pinnedMessageBusy}
              label='Refresh pin'
              onPress={onRefresh}
              style={styles.action}
            >
              <SymbolView
                name='arrow.clockwise'
                tintColor={theme.color.textSecondary}
                size={16}
              />
            </Button>
            <Button
              disabled={pinnedMessageBusy}
              label='Unpin message'
              onPress={onUnpin}
              style={styles.action}
            >
              <SymbolView
                name='xmark'
                tintColor={theme.color.textSecondary}
                size={16}
              />
            </Button>
          </>
        ) : null}
      </View>
    );
  },
);

const styles = StyleSheet.create({
  action: {
    alignItems: 'center',
    height: theme.touchTarget,
    justifyContent: 'center',
    width: theme.touchTarget,
  },
  banner: {
    alignItems: 'center',
    backgroundColor: theme.color.surface,
    flexDirection: 'row',
    paddingHorizontal: theme.space16,
    paddingVertical: theme.space8,
  },
  message: {
    flex: 1,
    minWidth: 0,
  },
});
