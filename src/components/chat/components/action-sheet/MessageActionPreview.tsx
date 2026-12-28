import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { MessageTokenLine } from '@app/components/chat/components/message-token-line/MessageTokenLine';
import { sizeStyles } from '@app/components/ui/text/Text.styles';
import { theme } from '@app/styles/themes';
import type { MessageToken } from '@app/types/chat/messageToken';

import { PaintedUsername } from '../chat-message/cosmetic-username/PaintedUsername';

const PREVIEW_MAX_LINES = 3;

interface MessageActionPreviewProps {
  message: MessageToken[];
  username?: string;
  usernameColor?: string;
}

export const MessageActionPreview = memo(function MessageActionPreview({
  message,
  username,
  usernameColor,
}: MessageActionPreviewProps) {
  return (
    <View style={styles.previewCard}>
      <MessageTokenLine
        tokens={message}
        emoteSize={sizeStyles.body.lineHeight}
        style={styles.previewLines}
      >
        {username ? (
          <PaintedUsername
            isModerated={false}
            {...{
              username,
              fallbackColor: usernameColor,
              usernameTextStyle: sizeStyles.body,
            }}
          />
        ) : null}
      </MessageTokenLine>
    </View>
  );
});

const styles = StyleSheet.create({
  previewLines: {
    maxHeight: PREVIEW_MAX_LINES * sizeStyles.body.lineHeight,
    overflow: 'hidden',
  },
  previewCard: {
    backgroundColor: theme.color.surfaceElevated,
    borderCurve: 'continuous',
    borderRadius: theme.radius.lg,
    gap: theme.space8,
    marginBottom: theme.space24,
    paddingHorizontal: theme.space16,
    paddingVertical: theme.space12,
  },
});
