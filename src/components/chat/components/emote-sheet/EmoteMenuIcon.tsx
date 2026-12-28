import { memo } from 'react';
import { StyleSheet } from 'react-native';

import { BrandIcon } from '@app/components/brand-icon/BrandIcon';
import { isBrandIcon } from '@app/components/brand-icon/util/isBrandIcon';
import type { EmoteMenuIcon as EmoteMenuIconType } from '@app/components/chat/components/emote-sheet/util/emoteMenuData';
import { Image } from '@app/components/image/Image';
import { SymbolView } from '@app/components/ui/icon/Icon';
import { Text } from '@app/components/ui/text/Text';
import { theme } from '@app/styles/themes';

interface EmoteMenuIconProps {
  fallbackLabel?: string;
  icon: EmoteMenuIconType;
  isActive: boolean;
}

function EmoteMenuIconComponent({
  fallbackLabel,
  icon,
  isActive,
}: EmoteMenuIconProps) {
  if (icon.startsWith('avatar:')) {
    return (
      <Image
        source={icon.slice(7)}
        cacheVariant='avatar'
        style={styles.avatarIcon}
        containerStyle={styles.avatarIconContainer}
        transition={100}
      />
    );
  }

  if (icon.startsWith('emoji:')) {
    return <Text>{icon.slice(6)}</Text>;
  }

  if (icon === 'ffz') {
    return (
      <Text
        type='caption'
        weight='bold'
        color={isActive ? 'text' : 'textSecondary'}
      >
        FFZ
      </Text>
    );
  }

  if (icon === 'twitch') {
    return (
      <SymbolView
        name='play.tv.fill'
        size={16}
        tintColor={isActive ? theme.color.text : theme.color.textSecondary}
      />
    );
  }

  if (isBrandIcon(icon)) {
    return (
      <BrandIcon
        name={icon}
        size='sm'
        color={isActive ? theme.color.text : theme.color.textSecondary}
      />
    );
  }

  return fallbackLabel ? (
    <Text type='caption' weight='bold'>
      {fallbackLabel}
    </Text>
  ) : null;
}

export const EmoteMenuIcon = memo(EmoteMenuIconComponent);

const styles = StyleSheet.create({
  avatarIcon: {
    borderCurve: 'continuous',
    borderRadius: theme.radius.full,
    height: 24,
    width: 24,
  },
  avatarIconContainer: {
    borderCurve: 'continuous',
    borderRadius: theme.radius.full,
    height: 24,
    overflow: 'hidden',
    width: 24,
  },
});
