import type { NoticeTags } from '@app/types/chat/irc-tags/notice';

function extractFirstNumber(text: string): number | null {
  const match = text.match(/(\d+)/);

  if (!match) {
    return null;
  }

  const parsed = Number.parseInt(match[1] ?? '', 10);
  return Number.isNaN(parsed) ? null : parsed;
}

export function formatNoticeMessage(
  tags: Partial<NoticeTags> | Record<string, string>,
  messageText: string,
): string | null {
  const noticeId = tags['msg-id'];
  const trimmed = messageText.trim();

  if (!noticeId) {
    return trimmed || null;
  }

  switch (noticeId) {
    case 'msg_banned':
      return 'You are permanently banned from this channel.';
    case 'msg_bad_characters':
      return 'Your message has unsupported characters.';
    case 'msg_channel_blocked':
      return "You can't chat in this channel right now.";
    case 'msg_channel_suspended':
      return 'This channel is unavailable or suspended.';
    case 'msg_duplicate':
      return 'You already sent that message.';
    case 'msg_emoteonly':
      return 'Emote-only mode is on.';
    case 'msg_followersonly':
    case 'msg_followersonly_zero':
      return 'Followers-only mode is on. Follow to chat.';
    case 'msg_followersonly_followed':
      return 'Followers-only mode is on. Keep following to chat.';
    case 'msg_r9k':
      return 'Unique-chat mode is on. Send something different.';
    case 'msg_ratelimit':
      return 'You are sending messages too fast. Wait a moment.';
    case 'msg_rejected':
      return 'AutoMod held your message for review.';
    case 'msg_rejected_mandatory':
      return "The channel's moderation settings blocked your message.";
    case 'msg_requires_verified_phone_number':
      return 'Verify your phone number to chat in this channel.';
    case 'msg_slowmode': {
      const seconds = extractFirstNumber(trimmed);
      return seconds !== null
        ? `Slow mode is on. Wait ${seconds}s.`
        : 'Slow mode is on. Wait before you send again.';
    }
    case 'msg_subsonly':
      return 'Subscribers-only mode is on.';
    case 'msg_suspended':
      return "You don't have permission to do that.";
    case 'msg_timedout': {
      const seconds = extractFirstNumber(trimmed);
      return seconds !== null
        ? `You are timed out for ${seconds}s.`
        : 'You are timed out.';
    }
    case 'msg_verified_email':
      return 'Verify your account to chat in this channel.';
    case 'tos_ban':
      return (
        trimmed || 'This channel is closed for Terms of Service violations.'
      );
    case 'unrecognized_cmd':
      return trimmed || 'Unrecognized command.';
    default:
      return trimmed || null;
  }
}
