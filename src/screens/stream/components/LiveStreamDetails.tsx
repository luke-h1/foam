import { StyleSheet, View } from 'react-native';

import { Avatar } from '@app/components/avatar/Avatar';
import { PressableArea } from '@app/components/pressable-area/PressableArea';
import { SymbolView } from '@app/components/ui/icon/Icon';
import { Text } from '@app/components/ui/text/Text';
import { theme } from '@app/styles/themes';
import { pushRouteOnce } from '@app/utils/navigation/pushRouteOnce';

interface LiveStreamDetailsProps {
  category: string | undefined;
  login: string;
  name: string;
  profileImageUrl: string | undefined;
  title: string | undefined;
}

export function LiveStreamDetails({
  category,
  login,
  name,
  profileImageUrl,
  title,
}: LiveStreamDetailsProps) {
  const handlePress = () => {
    pushRouteOnce({
      pathname: '/streams/streamer-profile/[id]',
      params: { id: login },
    });
  };

  return (
    <PressableArea
      accessibilityHint='Opens the profile'
      accessibilityLabel={[name, title, category].filter(Boolean).join(', ')}
      feedback='highlight'
      onPress={handlePress}
      testID='live-stream-details'
    >
      <View style={styles.row}>
        <Avatar uri={profileImageUrl} name={name} size={36} />
        <View style={styles.text}>
          <View style={styles.nameLine}>
            <Text
              type='callout'
              weight='semibold'
              numberOfLines={1}
              style={styles.name}
            >
              {name}
            </Text>
            <Text
              type='footnote'
              color='gray.textLow'
              numberOfLines={1}
              style={styles.category}
            >
              {category}
            </Text>
          </View>
          <Text type='footnote' color='gray.textLow' numberOfLines={1}>
            {title}
          </Text>
        </View>
        <SymbolView
          name='chevron.right'
          size={12}
          tintColor={theme.color.textSecondary.dark}
        />
      </View>
    </PressableArea>
  );
}

const styles = StyleSheet.create({
  category: {
    flexShrink: 2,
  },
  name: {
    flexShrink: 1,
  },
  nameLine: {
    alignItems: 'baseline',
    flexDirection: 'row',
    gap: theme.space8,
  },
  row: {
    alignItems: 'center',
    borderBottomColor: theme.color.border.dark,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: theme.space12,
    paddingHorizontal: theme.space12,
    paddingVertical: theme.space8,
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
});
