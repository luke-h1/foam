import { SettingsLinkRow } from '@app/components/settings-section/SettingsLinkRow';
import { SettingsSection } from '@app/components/settings-section/SettingsSection';
import { Text } from '@app/components/ui/text/Text';
import type { StreamElementsChatStats } from '@app/types/streamelements/stats';
import { formatViewCountCompact } from '@app/utils/string/formatViewCount';

function getTopChatEmote(stats: StreamElementsChatStats) {
  return [
    ...stats.sevenTVEmotes,
    ...stats.bttvEmotes,
    ...stats.ffzEmotes,
    ...stats.twitchEmotes,
  ].reduce<(typeof stats.twitchEmotes)[number] | undefined>(
    (top, emote) => (!top || emote.amount > top.amount ? emote : top),
    undefined,
  );
}

export function ProfileChatStats({
  stats,
}: {
  stats: StreamElementsChatStats;
}) {
  const topEmote = getTopChatEmote(stats);

  return (
    <SettingsSection
      title='Chat'
      footer={
        <Text type='footnote' color='textSecondary'>
          Chat stats from StreamElements
        </Text>
      }
    >
      <SettingsLinkRow
        title='Messages'
        value={formatViewCountCompact(stats.totalMessages)}
      />
      <SettingsLinkRow
        title='Chatters'
        value={formatViewCountCompact(stats.uniqueChatters)}
      />
      {topEmote ? (
        <SettingsLinkRow title='Top emote' value={topEmote.emote} />
      ) : null}
    </SettingsSection>
  );
}
