import { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ListRenderItem } from '@shopify/flash-list';

import { ActionButton } from '@app/components/action-button/ActionButton';
import { Avatar } from '@app/components/avatar/Avatar';
import { BottomSheet } from '@app/components/bottom-sheet/BottomSheet';
import { useChatSheet } from '@app/components/chat/components/sheet/hooks/use-chat-sheet';
import { FlashList } from '@app/components/flash-list/FlashList';
import { PressableArea } from '@app/components/pressable-area/PressableArea';
import { Text } from '@app/components/ui/text/Text';
import { theme } from '@app/styles/themes';
import { elapsedStreamTime } from '@app/utils/date-time/elapsedStreamTime';

import type { LiveChannel } from '../types';

interface ChannelSheetProps {
  channels: LiveChannel[];
  current: LiveChannel;
  height: number;
  onDismiss: () => void;
  onOpenChatSettings: (() => void) | undefined;
  onOpenProfile: () => void;
  onSelect: (login: string) => void;
}

export function ChannelSheet({
  channels,
  current,
  height,
  onDismiss,
  onOpenChatSettings,
  onOpenProfile,
  onSelect,
}: ChannelSheetProps) {
  const insets = useSafeAreaInsets();
  const { requestClose, runAndClose, sheetRef } = useChatSheet();
  const afterDismissRef = useRef<() => void>(undefined);

  /**
   * iOS cannot present a second sheet or push a screen while this one is up.
   */
  const closeThen = (action: () => void) => {
    afterDismissRef.current = action;
    requestClose();
  };

  const { stream } = current;

  const renderItem: ListRenderItem<LiveChannel> = ({ item }) => (
    <PressableArea
      accessibilityLabel={`${item.name}, ${item.stream?.title ?? ''}`}
      feedback='highlight'
      onPress={() => runAndClose(() => onSelect(item.login))}
    >
      <View style={styles.row}>
        <Avatar uri={item.avatarUrl} name={item.name} size={40} />
        <View style={styles.text}>
          <Text type='headline' numberOfLines={1}>
            {item.name}
          </Text>
          <Text type='subhead' color='textSecondary' numberOfLines={1}>
            {item.stream?.title}
          </Text>
        </View>
      </View>
    </PressableArea>
  );

  return (
    <BottomSheet
      ref={sheetRef}
      enableFixedSnapPoints
      isPresented
      onDismiss={() => {
        onDismiss();
        afterDismissRef.current?.();
      }}
      showDragIndicator
      snapPoints={[{ height }]}
      testID='channel-sheet'
    >
      <View style={{ height }}>
        <View style={styles.header}>
          <Avatar uri={current.avatarUrl} name={current.name} size={48} />
          <View style={styles.text}>
            <Text type='title' numberOfLines={1}>
              {current.name}
            </Text>
            {stream ? (
              <>
                <Text type='subhead' numberOfLines={2}>
                  {stream.title}
                </Text>
                <Text type='subhead' color='textSecondary' tabular>
                  {[stream.game_name, elapsedStreamTime(stream.started_at)]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
              </>
            ) : null}
          </View>
        </View>

        <View style={styles.actions}>
          <ActionButton
            onPress={() => closeThen(onOpenProfile)}
            size='small'
            style={styles.action}
            title='Profile'
            variant='secondary'
          />
          {onOpenChatSettings ? (
            <ActionButton
              onPress={() => closeThen(onOpenChatSettings)}
              size='small'
              style={styles.action}
              title='Chat settings'
              variant='secondary'
            />
          ) : null}
        </View>

        <FlashList
          nestedScrollEnabled
          // react-doctor-disable-next-line react-doctor/rn-scrollview-dynamic-padding -- the safe area does not change while the list scrolls
          contentContainerStyle={{ paddingBottom: insets.bottom }}
          data={channels.filter(channel => channel.login !== current.login)}
          keyExtractor={channel => channel.login}
          renderItem={renderItem}
        />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  action: {
    flex: 1,
    minHeight: theme.touchTarget,
  },
  actions: {
    flexDirection: 'row',
    gap: theme.space8,
    paddingBottom: theme.space12,
    paddingHorizontal: theme.space16,
    paddingTop: theme.space16,
  },
  header: {
    flexDirection: 'row',
    gap: theme.space12,
    paddingHorizontal: theme.space16,
    paddingTop: theme.space24,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: theme.space12,
    minHeight: 56,
    paddingHorizontal: theme.space16,
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
});
