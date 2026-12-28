import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, FadeOutDown } from 'react-native-reanimated';

import { Button } from '@app/components/button/Button';
import { PaintedUsername } from '@app/components/chat/components/chat-message/cosmetic-username/PaintedUsername';
import type { ReplyToData } from '@app/components/chat/components/ChatInputSection.types';
import { MessageTokenLine } from '@app/components/chat/components/message-token-line/MessageTokenLine';
import { chatEntranceSpring } from '@app/components/chat/util/chatEntranceSpring';
import { SymbolView } from '@app/components/ui/icon/Icon';
import { Text } from '@app/components/ui/text/Text';
import { sizeStyles } from '@app/components/ui/text/Text.styles';
import { theme } from '@app/styles/themes';
import { lightenColor } from '@app/utils/color/lightenColor';
import { truncate } from '@app/utils/string/truncate';

const replyPreviewEntering = chatEntranceSpring(FadeInUp);
const replyPreviewExiting = FadeOutDown.duration(140);

const MAX_PREVIEW_TOKENS = 24;

function ReplyPreviewMessage({ replyTo }: { replyTo: ReplyToData }) {
  if (replyTo.messageParts?.length) {
    return (
      <MessageTokenLine
        emoteSize={18}
        style={styles.messageLine}
        textStyle={sizeStyles.footnote}
        tokens={replyTo.messageParts.slice(0, MAX_PREVIEW_TOKENS)}
      />
    );
  }

  if (!replyTo.message) {
    return null;
  }

  return (
    <Text type='footnote' numberOfLines={1}>
      {truncate(replyTo.message.trim() || replyTo.message, 72)}
    </Text>
  );
}

interface ReplyPreviewProps {
  onClearReply: () => void;
  replyTo: ReplyToData;
}

export const ReplyPreview = memo(function ReplyPreview({
  onClearReply,
  replyTo,
}: ReplyPreviewProps) {
  return (
    <Animated.View
      entering={replyPreviewEntering}
      exiting={replyPreviewExiting}
      style={styles.shell}
    >
      <View style={styles.content}>
        <View style={styles.labelRow}>
          <Text type='caption' color='textSecondary'>
            Replying to
          </Text>
          <PaintedUsername
            showColon={false}
            {...{
              fallbackColor: replyTo.color
                ? lightenColor(replyTo.color)
                : undefined,
              isModerated: false,
              userId: replyTo.userId,
              username: replyTo.username,
              usernameTextStyle: styles.paintedUsername,
            }}
          />
        </View>
        <ReplyPreviewMessage replyTo={replyTo} />
      </View>
      <Button
        accessibilityLabel='Cancel reply'
        onPress={onClearReply}
        style={styles.dismissButton}
      >
        <SymbolView
          name='xmark'
          size={16}
          tintColor={theme.color.textSecondary}
        />
      </Button>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  content: {
    flex: 1,
    minWidth: 0,
  },
  dismissButton: {
    alignItems: 'center',
    height: theme.touchTarget,
    justifyContent: 'center',
    width: theme.touchTarget,
  },
  labelRow: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.space4,
  },
  messageLine: {
    maxHeight: sizeStyles.footnote.lineHeight,
    overflow: 'hidden',
  },
  paintedUsername: {
    ...sizeStyles.caption,
    fontWeight: '700',
  },
  shell: {
    alignItems: 'center',
    backgroundColor: theme.color.surface,
    borderCurve: 'continuous',
    borderRadius: theme.radius.lg,
    flexDirection: 'row',
    marginHorizontal: theme.space12,
    paddingLeft: theme.space16,
    paddingVertical: theme.space8,
  },
});
