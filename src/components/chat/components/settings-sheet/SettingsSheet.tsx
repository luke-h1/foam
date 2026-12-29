import { memo, useCallback } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChatSheet } from '@app/components/chat/components/sheet/ChatSheet';
import { useChatSheet } from '@app/components/chat/components/sheet/hooks/use-chat-sheet';
import { SheetHeader } from '@app/components/chat/components/sheet/SheetHeader';
import {
  CHAT_SETTINGS_SHEET_DETENT,
  type ChatSheetLayout,
} from '@app/components/chat/components/sheet/util/chatSheetLayout';
import { SettingsLinkRow } from '@app/components/settings-section/SettingsLinkRow';
import { SettingsSection } from '@app/components/settings-section/SettingsSection';
import { SettingsToggleRow } from '@app/components/settings-section/SettingsToggleRow';
import {
  DENSITY_OPTIONS,
  MESSAGE_TOGGLES,
} from '@app/constants/chat-preferences';
import { updatePreferences, usePreference } from '@app/store/preference-store';
import { requestLiveSync } from '@app/store/stream/live-sync-bus';
import { theme } from '@app/styles/themes';

export interface SettingsSheetProps {
  onClearCache: () => void;
  onDismiss: () => void;
  onOpenChatters: () => void;
  onOpenMessageSearch: () => void;
  onOpenSavedPhrases: () => void;
  onRefetchEmotes: () => void;
  onReconnect: () => void;
}

function MessageToggleRow({ row }: { row: (typeof MESSAGE_TOGGLES)[number] }) {
  const value = usePreference(row.key);

  return (
    <SettingsToggleRow
      title={row.label}
      value={value}
      onValueChange={next => updatePreferences({ [row.key]: next })}
    />
  );
}

const SHEET_LAYOUT: ChatSheetLayout = {
  fraction: CHAT_SETTINGS_SHEET_DETENT,
  kind: 'fraction',
};

const SettingsSheetComponent = ({
  onDismiss,
  onOpenChatters,
  onOpenMessageSearch,
  onOpenSavedPhrases,
  onRefetchEmotes,
  onClearCache,
  onReconnect,
}: SettingsSheetProps) => {
  const chatDensity = usePreference('chatDensity');
  const showJoinPartMessages = usePreference('showJoinPartMessages');
  const {
    bottom: bottomInset,
    left: leftInset,
    right: rightInset,
  } = useSafeAreaInsets();
  const { requestClose, runAndClose, sheetRef } = useChatSheet();

  const handleToggleDensity = () =>
    runAndClose(() =>
      updatePreferences({
        chatDensity: chatDensity === 'compact' ? 'comfortable' : 'compact',
      }),
    );

  const handleOpenSavedPhrases = useCallback(() => {
    requestClose();
    onOpenSavedPhrases();
  }, [requestClose, onOpenSavedPhrases]);

  const handleClearCache = () =>
    Alert.alert(
      'Clear cache?',
      'Cached emotes, badges, 7TV cosmetics and images download again when needed.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: () => runAndClose(onClearCache),
        },
      ],
    );

  return (
    <ChatSheet
      ref={sheetRef}
      onDismiss={onDismiss}
      layout={SHEET_LAYOUT}
      testID='chat-settings-sheet-modal'
    >
      <View style={styles.container} testID='chat-settings-sheet'>
        <View style={styles.header}>
          <SheetHeader title='Chat' onClose={requestClose} />
        </View>

        <ScrollView
          nestedScrollEnabled
          style={styles.scroll}
          contentContainerStyle={[
            styles.content,
            {
              paddingBottom: bottomInset + theme.space24,
              ...(leftInset > 0 || rightInset > 0
                ? {
                    paddingLeft: theme.space16 + leftInset,
                    paddingRight: theme.space16 + rightInset,
                  }
                : null),
            },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <SettingsSection>
            <SettingsLinkRow
              title='Search messages'
              onPress={onOpenMessageSearch}
            />
            <SettingsLinkRow title='Chatters' onPress={onOpenChatters} />
            <SettingsLinkRow
              title='Saved phrases'
              onPress={handleOpenSavedPhrases}
            />
          </SettingsSection>

          <SettingsSection title='Appearance'>
            <SettingsLinkRow
              title='Density'
              value={
                DENSITY_OPTIONS.find(option => option.value === chatDensity)
                  ?.label
              }
              onPress={handleToggleDensity}
            />
            {MESSAGE_TOGGLES.map(row => (
              <MessageToggleRow key={row.key} row={row} />
            ))}
            <SettingsToggleRow
              title='Joins and parts'
              value={showJoinPartMessages}
              onValueChange={value =>
                updatePreferences({ showJoinPartMessages: value })
              }
            />
          </SettingsSection>

          <SettingsSection>
            <SettingsLinkRow
              title='Sync to live'
              onPress={() => runAndClose(requestLiveSync)}
            />
            <SettingsLinkRow
              title='Reconnect'
              onPress={() => runAndClose(onReconnect)}
            />
            <SettingsLinkRow
              title='Reload emotes and badges'
              onPress={() => runAndClose(onRefetchEmotes)}
            />
            <SettingsLinkRow
              title='Clear cache'
              onPress={handleClearCache}
              danger
            />
          </SettingsSection>
        </ScrollView>
      </View>
    </ChatSheet>
  );
};

export const SettingsSheet = memo(SettingsSheetComponent);

const styles = StyleSheet.create({
  container: {
    alignSelf: 'stretch',
    flex: 1,
    flexDirection: 'column',
    minHeight: 0,
    width: '100%',
  },
  content: {
    paddingHorizontal: theme.space16,
    paddingTop: theme.space16,
  },
  header: {
    paddingHorizontal: theme.space16,
    paddingTop: theme.space12,
  },
  scroll: {
    flex: 1,
    minHeight: 0,
  },
});
