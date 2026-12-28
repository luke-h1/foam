import { memo } from 'react';

import { useCountdownLabel } from '@app/hooks/use-countdown-label';
import { theme } from '@app/styles/themes';
import type { ChannelPollState } from '@app/types/twitch/poll';

import { ChannelActivityCard } from './ChannelActivityCard';

interface ChannelPollCardProps {
  channelLogin: string;
  poll: ChannelPollState;
}

export const ChannelPollCard = memo(
  ({ channelLogin, poll }: ChannelPollCardProps) => {
    const timeLabel = useCountdownLabel(
      poll.isActive ? poll.endsAt : undefined,
      'Ending…',
    );

    const status = poll.isActive ? 'Poll' : 'Poll result';

    const extraVotes = poll.channelPointsVotingEnabled
      ? ` · ${poll.channelPointsPerVote} points per extra vote`
      : '';

    return (
      <ChannelActivityCard
        channelLogin={channelLogin}
        footer={`${poll.totalVotes} votes${extraVotes}`}
        options={poll.choices.map(choice => ({
          id: choice.id,
          title: choice.title,
          detail: `${choice.percentage}% · ${choice.votes}`,
          percentage: choice.percentage,
          hasVotes: choice.votes > 0,
          color: theme.color.accent,
        }))}
        status={timeLabel ? `${status} · ${timeLabel}` : status}
        title={poll.title}
        twitchAction={poll.isActive ? 'Vote on Twitch' : undefined}
      />
    );
  },
);
