import { memo } from 'react';

import { Button } from '@app/components/button/Button';
import type { EmoteMenuSet } from '@app/components/chat/components/emote-sheet/util/emoteMenuData';
import { Text } from '@app/components/ui/text/Text';

import { EmoteMenuIcon } from './EmoteMenuIcon';
import { emoteSheetStyles as styles } from './EmoteSheet.styles';

function SetRailIcon({
  isActive,
  set,
}: {
  isActive: boolean;
  set: EmoteMenuSet;
}) {
  if (set.icon.startsWith('emoji:') || set.icon.startsWith('avatar:')) {
    return <EmoteMenuIcon icon={set.icon} isActive={isActive} />;
  }

  return (
    <Text
      type='caption'
      weight='semibold'
      color={isActive ? 'text' : 'textSecondary'}
    >
      {set.shortLabel}
    </Text>
  );
}

function SetRailButtonComponent({
  isActive,
  onScrollToSet,
  set,
}: {
  isActive: boolean;
  onScrollToSet: (setId: string) => void;
  set: EmoteMenuSet;
}) {
  return (
    <Button
      haptic='selection'
      style={[styles.setRailButton, isActive && styles.setRailButtonActive]}
      onPress={() => onScrollToSet(set.id)}
    >
      <SetRailIcon isActive={isActive} set={set} />
    </Button>
  );
}

export const SetRailButton = memo(SetRailButtonComponent);
