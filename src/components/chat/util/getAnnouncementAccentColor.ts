/* oxlint-disable local/no-hardcoded-color -- Twitch defines the announcement colours */
import { theme } from '@app/styles/themes';

import { CHAT_NOTICE_ACCENTS } from './chatNoticeAccents';

export function getAnnouncementAccentColor(msgParamColor?: string): string {
  switch (msgParamColor?.toUpperCase()) {
    case 'BLUE':
      return '#1475E1';
    case 'GREEN':
      return CHAT_NOTICE_ACCENTS.charity;
    case 'ORANGE':
      return '#FF6905';
    case 'PURPLE':
      return theme.color.twitch;
    default:
      return CHAT_NOTICE_ACCENTS.announcement;
  }
}
