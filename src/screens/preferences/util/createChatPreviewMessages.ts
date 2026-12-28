/* oxlint-disable local/no-hardcoded-color -- sample usernames use Twitch chat colours */
import type { EmoteRenderPreferences } from '@app/store/preference-store';
import type { ChatMessageType } from '@app/types/chat/chatMessage';
import type { ChatTimestampFormat } from '@app/types/chat/chatTimestampFormat';
import type { UserStateTags } from '@app/types/chat/irc-tags/userstate';
import type { MessageToken } from '@app/types/chat/messageToken';
import { processEmotes } from '@app/utils/chat/emoteProcessor';
import { createChatTimestamp } from '@app/utils/chat/message-handlers/createChatTimestamp';
import { getEmojiEmotes } from '@app/utils/emoji/emojiEmotes';

import { previewBadges, previewEmotes } from './chatPreviewFixtures';

type ChatPreviewMessage = ChatMessageType<'usernotice'>;

interface CreatePreviewMessageOptions extends Partial<
  Pick<ChatPreviewMessage, 'badges' | 'parentDisplayName' | 'replyBody'>
> {
  color: string;
  displayName: string;
  message: MessageToken[];
  timestamp: string;
}

export const PREVIEW_VIEWER_LOGIN = 'you';

const PREVIEW_TIME = new Date(2026, 0, 1, 20, 15);

function createPreviewMessage({
  badges = [],
  color,
  displayName,
  message,
  parentDisplayName = '',
  replyBody = '',
  timestamp,
}: CreatePreviewMessageOptions): ChatPreviewMessage {
  const login = displayName.toLowerCase();
  const id = `preview-${login}`;
  const replyParentLogin = parentDisplayName.toLowerCase();

  const userstate: UserStateTags = {
    'display-name': displayName,
    login,
    username: displayName,
    'user-id': id,
    id,
    color,
    badges: {},
    'badges-raw': '',
    mod: '0',
    subscriber: '0',
    turbo: '0',
    'emote-sets': '',
    'user-type': '',
    'first-msg': '0',
    'reply-parent-msg-id': '',
    'reply-parent-msg-body': replyBody,
    'reply-parent-display-name': parentDisplayName,
    'reply-parent-user-login': replyParentLogin,
  };

  return {
    id,
    userstate,
    message,
    badges,
    channel: 'preview',
    message_id: id,
    message_nonce: `${id}-nonce`,
    sender: login,
    parentDisplayName,
    replyParentLogin,
    replyBody,
    parentColor: undefined,
    timestamp,
  };
}

export function createChatPreviewMessages(
  preferences: EmoteRenderPreferences,
  timestampFormat: ChatTimestampFormat,
): ChatPreviewMessage[] {
  const timestamp = createChatTimestamp(timestampFormat, PREVIEW_TIME);

  const tokenize = (inputString: string) =>
    processEmotes({
      inputString,
      userstate: null,
      emojiEmotes: getEmojiEmotes(preferences.emojiStyle).filter(
        emote => emote.name === ':fire:',
      ),
      sevenTvChannelEmotes: preferences.show7TvEmotes
        ? [previewEmotes['7tv']]
        : [],
      sevenTvGlobalEmotes: [],
      twitchChannelEmotes: preferences.showTwitchEmotes
        ? [previewEmotes.twitch]
        : [],
      twitchGlobalEmotes: [],
      ffzChannelEmotes: preferences.showFFzEmotes ? [previewEmotes.ffz] : [],
      ffzGlobalEmotes: [],
      bttvChannelEmotes: preferences.showBttvEmotes ? [previewEmotes.bttv] : [],
      bttvGlobalEmotes: [],
    });

  return [
    createPreviewMessage({
      badges: [
        ...(preferences.showTwitchBadges ? [previewBadges.twitch] : []),
        ...(preferences.show7tvBadges ? [previewBadges['7tv']] : []),
        ...(preferences.showBttvBadges ? [previewBadges.bttv] : []),
        ...(preferences.showFFzBadges ? [previewBadges.ffz] : []),
      ],
      color: '#1E90FF',
      displayName: 'Robin',
      message: tokenize('yePls catJAM OMEGALUL Kappa'),
      timestamp,
    }),
    createPreviewMessage({
      color: '#3CB371',
      displayName: 'Sam',
      message: tokenize('Best run yet :fire:'),
      parentDisplayName: 'Robin',
      replyBody: 'How was that?',
      timestamp,
    }),
    createPreviewMessage({
      color: '#C084FC',
      displayName: 'Alex',
      message: tokenize(`@${PREVIEW_VIEWER_LOGIN} are you watching?`),
      timestamp,
    }),
  ];
}
