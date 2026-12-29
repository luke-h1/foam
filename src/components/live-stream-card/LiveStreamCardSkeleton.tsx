import {
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import type { ReactElement } from 'react';

import { Skeleton } from '@app/components/ui/skeleton/Skeleton';
import { sizeStyles } from '@app/components/ui/text/Text.styles';
import { useSideInsetContentStyle } from '@app/hooks/use-side-inset-content-style';
import type { StreamListLayout } from '@app/store/preference-store';
import { theme } from '@app/styles/themes';

import { COMPACT_THUMBNAIL_WIDTH } from './util/thumbnailSizes';

const BODY_LINE_HEIGHT = sizeStyles.body.lineHeight;
const SUBHEAD_LINE_HEIGHT = sizeStyles.subhead.lineHeight;
const FOOTNOTE_LINE_HEIGHT = sizeStyles.footnote.lineHeight;

function getSkeletonRowHeight(layout: StreamListLayout, width: number) {
  const titleLines = layout === 'media' ? 1 : 2;

  const textHeight =
    BODY_LINE_HEIGHT + SUBHEAD_LINE_HEIGHT * titleLines + FOOTNOTE_LINE_HEIGHT;

  if (layout === 'media') {
    const imageHeight = ((width - theme.space16 * 2) * 9) / 16;

    return theme.space12 * 3 + imageHeight + textHeight;
  }

  return (
    theme.space8 * 2 + Math.max((COMPACT_THUMBNAIL_WIDTH * 9) / 16, textHeight)
  );
}

interface LiveStreamListSkeletonProps {
  header?: ReactElement;
  layout: StreamListLayout;
}

export function LiveStreamListSkeleton({
  header,
  layout,
}: LiveStreamListSkeletonProps) {
  const { height, width } = useWindowDimensions();
  const count = Math.ceil(height / getSkeletonRowHeight(layout, width));
  const contentContainerStyle = useSideInsetContentStyle(styles.content);

  return (
    <ScrollView
      contentInsetAdjustmentBehavior='automatic'
      scrollEnabled={false}
      contentContainerStyle={contentContainerStyle}
      style={styles.container}
    >
      {header}
      {Array.from({ length: count }, (_, index) => (
        <LiveStreamCardSkeleton key={index} layout={layout} />
      ))}
    </ScrollView>
  );
}

function LiveStreamCardSkeleton({ layout }: { layout: StreamListLayout }) {
  if (layout === 'media') {
    return (
      <View style={styles.mediaCard} testID='stream-skeleton'>
        <Skeleton style={styles.mediaImage} />
        <View style={styles.mediaDetailsRow}>
          <Skeleton style={styles.avatar} />
          <TextLines titleLines={1} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.row} testID='stream-skeleton'>
      <Skeleton style={styles.thumbnail} />
      <TextLines titleLines={2} />
    </View>
  );
}

function TextLines({ titleLines }: { titleLines: 1 | 2 }) {
  return (
    <View style={styles.details}>
      <View style={styles.nameLine}>
        <Skeleton style={styles.name} />
      </View>
      <View style={styles.subheadLine}>
        <Skeleton style={styles.titleLong} />
      </View>
      {titleLines === 2 ? (
        <View style={styles.subheadLine}>
          <Skeleton style={styles.titleShort} />
        </View>
      ) : null}
      <View style={styles.footnoteLine}>
        <Skeleton style={styles.meta} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.color.background,
    flex: 1,
  },
  content: {
    paddingBottom: theme.space16,
  },
  row: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: theme.space12,
    paddingHorizontal: theme.space16,
    paddingVertical: theme.space8,
  },
  thumbnail: {
    aspectRatio: 16 / 9,
    borderCurve: 'continuous',
    borderRadius: theme.radius.md,
    width: COMPACT_THUMBNAIL_WIDTH,
  },
  details: {
    flex: 1,
    minWidth: 0,
  },
  nameLine: {
    height: BODY_LINE_HEIGHT,
    justifyContent: 'center',
  },
  subheadLine: {
    height: SUBHEAD_LINE_HEIGHT,
    justifyContent: 'center',
  },
  footnoteLine: {
    height: FOOTNOTE_LINE_HEIGHT,
    justifyContent: 'center',
  },
  name: {
    height: 13,
    width: 96,
  },
  titleLong: {
    height: 11,
    width: '88%',
  },
  titleShort: {
    height: 11,
    width: '56%',
  },
  meta: {
    height: 10,
    width: 112,
  },
  mediaCard: {
    paddingHorizontal: theme.space16,
    paddingVertical: theme.space12,
  },
  mediaImage: {
    aspectRatio: 16 / 9,
    borderCurve: 'continuous',
    borderRadius: theme.radius.md,
    width: '100%',
  },
  mediaDetailsRow: {
    flexDirection: 'row',
    gap: theme.space12,
    marginTop: theme.space12,
  },
  avatar: {
    borderRadius: theme.radius.full,
    height: 36,
    width: 36,
  },
});
