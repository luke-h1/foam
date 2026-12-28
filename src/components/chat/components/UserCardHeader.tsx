import { StyleSheet, View } from 'react-native';

import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';

import { Avatar } from '@app/components/avatar/Avatar';
import { Text } from '@app/components/ui/text/Text';
import { sizeStyles } from '@app/components/ui/text/Text.styles';
import { userQueryOptions } from '@app/lib/react-query/queries/twitch';
import {
  useUserPaint,
  useUserSevenTvBadge,
} from '@app/store/chat/react/user-cosmetics';
import { theme } from '@app/styles/themes';
import { normaliseChatUsername } from '@app/utils/chat/chat-usernames/normaliseChatUsername';
import { formatDate } from '@app/utils/date-time/date';

import { useEnsureSevenTvCosmetics } from '../hooks/use-ensure-seven-tv-cosmetics';
import { PaintedUsername } from './chat-message/cosmetic-username/PaintedUsername';

interface UserCardHeaderProps {
  fallbackColor?: string;
  login?: string;
  userId?: string;
  username: string;
}

export function UserCardHeader({
  fallbackColor,
  login,
  userId,
  username,
}: UserCardHeaderProps) {
  const normalisedUsername = normaliseChatUsername(username);
  const queryLogin = login ?? normalisedUsername;

  const { data: user } = useQuery({
    ...userQueryOptions(queryLogin),
    enabled: Boolean(queryLogin),
  });

  useEnsureSevenTvCosmetics(userId);

  const paint = useUserPaint(userId);
  const sevenTvBadge = useUserSevenTvBadge(userId);

  const accountLine = [
    login && login !== normalisedUsername ? `@${login}` : null,
    user?.created_at
      ? `Joined ${formatDate(user.created_at, 'MMMM d yyyy')}`
      : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const cosmeticsLine = [sevenTvBadge?.title, paint?.name]
    .filter(Boolean)
    .join(' · ');

  return (
    <View style={styles.container}>
      <Avatar uri={user?.profile_image_url} name={username} size={56} />
      <View style={styles.text}>
        <PaintedUsername
          isModerated={false}
          showColon={false}
          username={username}
          userId={userId}
          fallbackColor={fallbackColor ?? theme.color.text}
          usernameTextStyle={sizeStyles.title}
        />
        {accountLine ? (
          <Text type='footnote' color='textSecondary'>
            {accountLine}
          </Text>
        ) : null}
        {cosmeticsLine ? (
          <View style={styles.cosmetics}>
            {sevenTvBadge?.url ? (
              <Image
                source={{ uri: sevenTvBadge.url }}
                useAppleWebpCodec={false}
                style={styles.badgeImage}
              />
            ) : null}
            <Text type='footnote' color='textSecondary' style={styles.shrink}>
              {cosmeticsLine}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  badgeImage: {
    height: 16,
    width: 16,
  },
  container: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: theme.space12,
  },
  cosmetics: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: theme.space4,
  },
  shrink: {
    flexShrink: 1,
  },
  text: {
    flex: 1,
    gap: theme.space4,
    minWidth: 0,
  },
});
