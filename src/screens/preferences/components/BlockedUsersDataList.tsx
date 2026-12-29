import { useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import type { ListRenderItem } from '@shopify/flash-list';

import { ActionButton } from '@app/components/action-button/ActionButton';
import {
  FlashList,
  type FlashListRef,
} from '@app/components/flash-list/FlashList';
import { Text } from '@app/components/ui/text/Text';
import { useScrollToTop } from '@app/hooks/use-scroll-to-top';
import { theme } from '@app/styles/themes';
import type { UserBlockList } from '@app/types/twitch/user';

interface BlockedUsersDataListProps {
  data: UserBlockList[];
  onRefresh: () => Promise<void>;
  onUnblock: (user: UserBlockList) => void;
}

export function BlockedUsersDataList({
  data,
  onRefresh,
  onUnblock,
}: BlockedUsersDataListProps) {
  const listRef = useRef<FlashListRef<UserBlockList>>(null);

  useScrollToTop(listRef);

  const renderItem: ListRenderItem<UserBlockList> = ({ item }) => (
    <View style={styles.row}>
      <View style={styles.name}>
        <Text numberOfLines={1}>{item.display_name}</Text>
        <Text type='subhead' color='textSecondary' numberOfLines={1}>
          @{item.user_login}
        </Text>
      </View>
      <ActionButton
        title='Unblock'
        variant='secondary'
        size='small'
        onPress={() => onUnblock(item)}
      />
    </View>
  );

  return (
    <FlashList
      ref={listRef}
      data={data}
      renderItem={renderItem}
      keyExtractor={item => item.user_id}
      contentInsetAdjustmentBehavior='automatic'
      onRefresh={onRefresh}
      contentContainerStyle={styles.content}
      maintainVisibleContentPosition={{ disabled: true }}
    />
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: theme.space24,
  },
  name: {
    flex: 1,
    minWidth: 0,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: theme.space12,
    paddingHorizontal: theme.space16,
    paddingVertical: theme.space12,
  },
});
