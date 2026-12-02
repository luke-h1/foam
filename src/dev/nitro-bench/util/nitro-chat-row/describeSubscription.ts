import type { MessageToken } from '@app/types/chat/messageToken';
import type { SubscriptionNoticeTokenType } from '@app/utils/chat/subscription-notice-token-types';

type SubscriptionEvent =
  MessageToken<SubscriptionNoticeTokenType>['subscriptionEvent'];

function streakPart(event: SubscriptionEvent): string {
  const streak = 'streakMonths' in event ? event.streakMonths : undefined;
  const shares = 'shouldShareStreak' in event && event.shouldShareStreak;

  if (streak === undefined || streak <= 0 || !shares) {
    return '';
  }

  return `, ${streak} ${streak === 1 ? 'month' : 'months'} in a row`;
}

function monthsPart(event: SubscriptionEvent): string {
  const months = 'months' in event ? event.months : undefined;

  if (months === undefined || months <= 0) {
    return '';
  }

  return ` They've subscribed for ${months} ${months === 1 ? 'month' : 'months'}${streakPart(event)}.`;
}

/**
 * The text `buildSubscriptionNoticeDescription` renders for `sub` and
 * `resub`, the two kinds the bench fixture holds.
 */
export function describeSubscription(event: SubscriptionEvent): string {
  const tier = ('planName' in event ? event.planName : undefined) ?? 'Tier 1';
  const action =
    tier === 'Prime' ? 'Subscribed with Prime.' : `Subscribed with ${tier}.`;

  switch (event.msgId) {
    case 'sub':
      return action;
    case 'resub':
      return `${action}${monthsPart(event)}`;
    default:
      return '';
  }
}
