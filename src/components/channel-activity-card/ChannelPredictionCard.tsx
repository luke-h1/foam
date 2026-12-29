import { memo } from 'react';

import { useCountdownLabel } from '@app/hooks/use-countdown-label';
import { theme } from '@app/styles/themes';
import type { ChannelPredictionState } from '@app/types/twitch/prediction';

import { ChannelActivityCard } from './ChannelActivityCard';

interface ChannelPredictionCardProps {
  channelLogin: string;
  prediction: ChannelPredictionState;
}

function getOutcomeColor(
  color: ChannelPredictionState['outcomes'][number]['color'],
) {
  switch (color) {
    case 'blue':
      // oxlint-disable-next-line local/no-hardcoded-color -- Twitch assigns this colour to the outcome
      return '#3B82F6';
    case 'pink':
      // oxlint-disable-next-line local/no-hardcoded-color -- Twitch assigns this colour to the outcome
      return '#EC4899';
    default:
      return theme.color.textSecondary;
  }
}

function getStatusLabel(prediction: ChannelPredictionState): string {
  if (prediction.isActive) {
    return 'Prediction';
  }

  if (prediction.isLocked) {
    return 'Prediction locked';
  }

  return prediction.status === 'resolved'
    ? 'Prediction result'
    : 'Prediction canceled';
}

export const ChannelPredictionCard = memo(
  ({ channelLogin, prediction }: ChannelPredictionCardProps) => {
    const timeLabel = useCountdownLabel(
      prediction.isActive ? prediction.locksAt : undefined,
      'Locking…',
    );

    const status = getStatusLabel(prediction);
    const isOpen = prediction.isActive || prediction.isLocked;

    return (
      <ChannelActivityCard
        channelLogin={channelLogin}
        footer={`${prediction.totalChannelPoints} points`}
        options={prediction.outcomes.map(outcome => ({
          id: outcome.id,
          title: outcome.isWinner ? `${outcome.title} · Won` : outcome.title,
          detail: `${outcome.percentage}% · ${outcome.channelPoints} points · ${outcome.users} users`,
          percentage: outcome.percentage,
          hasVotes: outcome.channelPoints > 0,
          color: getOutcomeColor(outcome.color),
        }))}
        status={timeLabel ? `${status} · ${timeLabel}` : status}
        title={prediction.title}
        twitchAction={isOpen ? 'Predict on Twitch' : undefined}
      />
    );
  },
);
