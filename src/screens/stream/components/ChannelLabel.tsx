import { StyleSheet, View } from 'react-native';

import { Text } from '@app/components/ui/text/Text';
import { theme } from '@app/styles/themes';

import type { LiveChannel } from '../types';

export function ChannelLabel({ channel }: { channel: LiveChannel }) {
  return (
    <View style={styles.label}>
      <Text
        type='subhead'
        weight='semibold'
        numberOfLines={1}
        style={styles.name}
      >
        {channel.name}
      </Text>
      <Text type='subhead' numberOfLines={1} style={styles.title}>
        {channel.stream?.title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    backgroundColor: theme.color.scrim,
    flexDirection: 'row',
    gap: theme.space8,
    paddingHorizontal: theme.space16,
    paddingVertical: theme.space8,
  },
  name: {
    flexShrink: 1,
  },
  title: {
    flex: 1,
  },
});
