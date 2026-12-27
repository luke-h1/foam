import { View } from 'react-native';

import { styles } from '../ChatRow.styles';
import { getChatTextStyles } from '../ChatText.styles';
import { ChatNoticeMetaRow } from './ChatNoticeMetaRow';
import { UserChatBody, type UserChatBodyProps } from './UserChatBody';

interface AnnouncementChatBodyProps extends Pick<
  UserChatBodyProps,
  | 'badgeList'
  | 'cachedSenderColor'
  | 'onBadgePress'
  | 'onUsernamePress'
  | 'timestamp'
  | 'tokenRenderProps'
  | 'userId'
  | 'username'
  | 'userstateColor'
> {
  accentColor?: string;
  showTimestamp: boolean;
}

export function AnnouncementChatBody({
  accentColor,
  badgeList,
  cachedSenderColor,
  onBadgePress,
  onUsernamePress,
  showTimestamp,
  timestamp,
  tokenRenderProps: rendererArgs,
  userId,
  userstateColor,
  username,
}: AnnouncementChatBodyProps) {
  const resolvedAccentColor = accentColor ?? styles.announcementMetaText.color;

  return (
    <View
      style={[
        styles.announcementColumn,
        getChatTextStyles(rendererArgs.fontScale, rendererArgs.density)
          .stackGap,
      ]}
    >
      <ChatNoticeMetaRow
        density={rendererArgs.density}
        fontScale={rendererArgs.fontScale}
        icon='megaphone.fill'
        label='Announcement'
        labelColor={resolvedAccentColor}
        labelStyle={styles.announcementMetaText}
      />
      <UserChatBody
        replyFlags={{
          canJumpToReplyTarget: false,
          isFirstMessage: false,
          isReplyingToCurrentUser: false,
          shouldRenderInlineReply: false,
          showChannelPointsRewardChrome: false,
          showTimestamp,
        }}
        {...{
          badgeList,
          cachedSenderColor,
          onBadgePress,
          onUsernamePress,
          timestamp,
          tokenRenderProps: rendererArgs,
          userId,
          userstateColor,
          username,
        }}
      />
    </View>
  );
}
