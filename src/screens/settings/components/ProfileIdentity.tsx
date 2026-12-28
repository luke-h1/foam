import { StyleSheet, View } from 'react-native';

import { Avatar } from '@app/components/avatar/Avatar';
import { Text } from '@app/components/ui/text/Text';
import { theme } from '@app/styles/themes';
import type { UserInfoResponse } from '@app/types/twitch/user';

import { formatMemberSince } from '../util/profileActions';

export function ProfileIdentity({ user }: { user: UserInfoResponse }) {
  const memberSince = formatMemberSince(user.created_at);

  return (
    <View style={styles.row}>
      <Avatar
        uri={user.profile_image_url || undefined}
        name={user.display_name}
        size={52}
      />
      <View style={styles.text}>
        <Text type='headline' numberOfLines={1}>
          {user.display_name}
        </Text>
        <Text type='subhead' color='textSecondary' numberOfLines={1}>
          @{user.login}
          {memberSince ? ` · Joined ${memberSince}` : ''}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: theme.space12,
  },
  text: {
    flex: 1,
    gap: theme.space4,
  },
});
