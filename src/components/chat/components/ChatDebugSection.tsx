import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import * as Clipboard from 'expo-clipboard';
import { toast } from 'sonner-native';

import { Button } from '@app/components/button/Button';
import { SymbolView } from '@app/components/ui/icon/Icon';
import { Text } from '@app/components/ui/text/Text';
import type { ChatDebugIrcLine } from '@app/store/chat/actions/chat-debug-log';
import { usePreference } from '@app/store/preference-store';
import { theme } from '@app/styles/themes';
import { isDevToolsEnabled } from '@app/utils/dev-tools/isDevToolsEnabled';

interface ChatDebugSectionData {
  payload: unknown;
  ircLines?: ChatDebugIrcLine[];
}

interface ChatDebugSectionProps {
  build: () => ChatDebugSectionData;
  style?: StyleProp<ViewStyle>;
}

export function ChatDebugSection({ build, style }: ChatDebugSectionProps) {
  const chatDebugTools = usePreference('chatDebugTools');
  const data = isDevToolsEnabled && chatDebugTools ? build() : null;

  if (!data) {
    return null;
  }

  const payloadJson = JSON.stringify(data.payload, null, 2);

  const handleCopy = () => {
    const clipboardPayload = data.ircLines
      ? `${payloadJson}\n\n${data.ircLines.map(entry => entry.line).join('\n')}`
      : payloadJson;
    Clipboard.setStringAsync(clipboardPayload)
      .then(() => toast.success('Debug info copied'))
      .catch(() => toast.error("Couldn't copy debug info"));
  };

  return (
    <View style={[styles.card, style]} testID='chat-debug-section'>
      <View style={styles.headerRow}>
        <Text type='caption' color='textSecondary' weight='semibold'>
          Debug
        </Text>
        <Button
          label='Copy debug info'
          style={styles.copyButton}
          onPress={handleCopy}
        >
          <SymbolView
            name='doc.on.doc'
            size={13}
            tintColor={theme.color.textSecondary}
          />
        </Button>
      </View>

      <Text type='caption' color='textSecondary' selectable variant='mono'>
        {payloadJson}
      </Text>

      {data.ircLines ? (
        <>
          <Text type='caption' color='textSecondary' weight='semibold'>
            Raw IRC lines
          </Text>
          {data.ircLines.length === 0 ? (
            <Text type='caption' color='textSecondary'>
              No captured IRC lines
            </Text>
          ) : (
            data.ircLines.map(entry => (
              <Text
                type='caption'
                color='textSecondary'
                key={`${entry.receivedAt}_${entry.line}`}
                selectable
                variant='mono'
              >
                {entry.dropped ? '[DROPPED] ' : ''}
                {entry.line}
              </Text>
            ))
          )}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.color.fill,
    borderCurve: 'continuous',
    borderRadius: theme.radius.lg,
    gap: theme.space8,
    padding: theme.space12,
  },
  copyButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 24,
    minWidth: 24,
  },
  headerRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});
