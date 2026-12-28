/* oxlint-disable local/no-hardcoded-color -- each Twitch notice type has its own colour */
import { theme } from '@app/styles/themes';

export const CHAT_NOTICE_ACCENTS = {
  announcement: '#EB0400',
  channelPoints: '#A78BFA',
  highlight: '#ADADB8',
  subscription: '#FFD700',
  charity: '#00AD03',
  ritual: '#A78BFA',
  firstMessage: '#A78BFA',
  ownMention: '#A78BFA',
  returningChatter: '#38BDF8',
  viewerMilestone: '#A78BFA',
  modAnniversary: '#2DD4BF',
  raid: '#FB923C',
  replyToYou: '#EB0400',
  stvAdded: theme.color.accent,
  stvRemoved: '#EB0400',
} as const;

export function noticeSurfaceTint(hex: string, alpha = 0.06): string {
  const normalized = hex.replace('#', '');

  if (normalized.length !== 6) {
    return `rgba(127, 127, 127, ${alpha})`;
  }

  const r = Number.parseInt(normalized.slice(0, 2), 16);
  const g = Number.parseInt(normalized.slice(2, 4), 16);
  const b = Number.parseInt(normalized.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
