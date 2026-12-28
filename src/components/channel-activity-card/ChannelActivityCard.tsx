import { StyleSheet, View } from 'react-native';

import { PressableArea } from '@app/components/pressable-area/PressableArea';
import { Text } from '@app/components/ui/text/Text';
import { theme } from '@app/styles/themes';
import { openLinkInBrowser } from '@app/utils/browser/openLinkInBrowser';

interface ChannelActivityOption {
  id: string;
  title: string;
  detail: string;
  percentage: number;
  hasVotes: boolean;
  color: string;
}

interface ChannelActivityCardProps {
  status: string;
  title: string;
  options: ChannelActivityOption[];
  footer: string;
  twitchAction?: string;
  channelLogin: string;
}

export function ChannelActivityCard({
  status,
  title,
  options,
  footer,
  twitchAction,
  channelLogin,
}: ChannelActivityCardProps) {
  return (
    <View style={styles.container}>
      <View>
        <Text type='footnote' color='textSecondary' tabular>
          {status}
        </Text>
        <Text type='body' weight='semibold'>
          {title}
        </Text>
      </View>

      {options.map(option => (
        <View key={option.id} style={styles.option}>
          <View style={styles.row}>
            <Text type='subhead' numberOfLines={1} style={styles.optionTitle}>
              {option.title}
            </Text>
            <Text type='footnote' color='textSecondary' tabular>
              {option.detail}
            </Text>
          </View>
          <View style={styles.track}>
            <View
              style={[
                styles.fill,
                {
                  backgroundColor: option.color,
                  width: `${Math.max(option.percentage, option.hasVotes ? 4 : 0)}%`,
                },
              ]}
            />
          </View>
        </View>
      ))}

      <View style={styles.row}>
        <Text type='footnote' color='textSecondary' tabular>
          {footer}
        </Text>
        {twitchAction ? (
          <PressableArea
            hitSlop={16}
            onPress={() =>
              openLinkInBrowser(`https://www.twitch.tv/${channelLogin}`)
            }
          >
            <Text type='footnote' color='accent' weight='semibold'>
              {twitchAction}
            </Text>
          </PressableArea>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.color.surface,
    gap: theme.space12,
    paddingHorizontal: theme.space16,
    paddingVertical: theme.space12,
  },
  fill: {
    borderRadius: theme.radius.full,
    height: '100%',
  },
  option: {
    gap: theme.space4,
  },
  optionTitle: {
    flex: 1,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: theme.space12,
    justifyContent: 'space-between',
  },
  track: {
    backgroundColor: theme.color.fill,
    borderRadius: theme.radius.full,
    height: 4,
    overflow: 'hidden',
  },
});
