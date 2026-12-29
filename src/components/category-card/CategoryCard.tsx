import { memo, useCallback } from 'react';
import { StyleSheet } from 'react-native';

import { router } from 'expo-router';

import { Text } from '@app/components/ui/text/Text';
import { impact } from '@app/lib/haptics';
import { showActionMenu } from '@app/store/overlays/show-action-menu';
import { theme } from '@app/styles/themes';
import type { Category } from '@app/types/twitch/category';
import { shareDeepLink } from '@app/utils/sharing/shareDeepLink';
import { getTwitchThumbnailUrl } from '@app/utils/twitch/getTwitchThumbnailUrl';

import { Button } from '../button/Button';
import { Image } from '../image/Image';
import {
  BOX_ART_SOURCE_SIZE,
  IMAGE_ASPECT_RATIO,
  TITLE_MAX_LINES,
} from './constants';

interface Props {
  category: Category;
}

function CategoryCardComponent({ category }: Props) {
  const handlePress = useCallback(() => {
    router.push(`/category/${category.id}`);
  }, [category.id]);

  const handleLongPress = useCallback(() => {
    impact('medium');

    showActionMenu({
      title: category.name,
      actions: [
        {
          label: 'Share category',
          onPress: () => {
            void shareDeepLink({
              kind: 'category',
              id: category.id,
              name: category.name,
            });
          },
        },
      ],
    });
  }, [category.id, category.name]);

  if (!category.id) {
    return null;
  }

  return (
    <Button
      label={`${category.name} category`}
      onPress={handlePress}
      onLongPress={handleLongPress}
      style={styles.container}
    >
      <Image
        source={getTwitchThumbnailUrl(
          category.box_art_url,
          BOX_ART_SOURCE_SIZE,
        )}
        style={styles.image}
        containerStyle={styles.image}
        contentFit='cover'
      />
      <Text
        type='subhead'
        weight='medium'
        numberOfLines={TITLE_MAX_LINES}
        style={styles.title}
      >
        {category.name}
      </Text>
    </Button>
  );
}

export const CategoryCard = memo(CategoryCardComponent);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingBottom: theme.space16,
    paddingHorizontal: theme.space8,
  },
  image: {
    aspectRatio: IMAGE_ASPECT_RATIO,
    borderCurve: 'continuous',
    borderRadius: theme.radius.md,
    overflow: 'hidden',
    width: '100%',
  },
  title: {
    marginTop: theme.space8,
  },
});
