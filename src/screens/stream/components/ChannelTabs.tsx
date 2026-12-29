import { useRef } from 'react';
import {
  type LayoutRectangle,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  View,
} from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { Avatar } from '@app/components/avatar/Avatar';
import { Button } from '@app/components/button/Button';
import { SymbolView } from '@app/components/ui/icon/Icon';
import { Text } from '@app/components/ui/text/Text';
import { theme } from '@app/styles/themes';

import { STREAM_BAR_HEIGHT } from '../constants';
import type { LiveChannel } from '../types';

export interface ChannelTabsProps {
  channels: LiveChannel[];
  currentLogin: string;
  onOpenDetails: () => void;
  onSelect: (login: string) => void;
}

export function ChannelTabs({
  channels,
  currentLogin,
  onOpenDetails,
  onSelect,
}: ChannelTabsProps) {
  const isReducedMotion = useReducedMotion();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const barWidthRef = useRef(0);
  const currentTabRef = useRef<LayoutRectangle>(null);

  const centreCurrentTab = (animated: boolean) => {
    const tab = currentTabRef.current;

    if (!tab || barWidthRef.current === 0) {
      return;
    }

    scrollRef.current?.scrollTo({
      animated,
      x: Math.max(0, tab.x + (tab.width - barWidthRef.current) / 2),
    });
  };

  return (
    <ScrollView
      ref={scrollRef}
      accessibilityLabel='Live channels'
      accessibilityRole='tablist'
      horizontal
      onLayout={event => {
        barWidthRef.current = event.nativeEvent.layout.width;
        centreCurrentTab(false);
      }}
      showsHorizontalScrollIndicator={false}
      style={styles.bar}
      testID='channel-tabs'
    >
      {/* react-doctor-disable-next-line react-doctor/rn-no-scrollview-mapped-list -- at most 40 tabs, and centring one needs its measured position */}
      {channels.map(channel => {
        const isCurrent = channel.login === currentLogin;

        return (
          <View
            key={channel.login}
            onLayout={
              isCurrent
                ? event => {
                    const isFirst = currentTabRef.current === null;

                    currentTabRef.current = event.nativeEvent.layout;
                    centreCurrentTab(!isFirst && !isReducedMotion);
                  }
                : undefined
            }
          >
            <Button
              accessibilityHint={
                isCurrent ? 'Shows channel details' : undefined
              }
              accessibilityRole='tab'
              accessibilityState={{ selected: isCurrent }}
              hitSlop={0}
              label={channel.name}
              onPress={
                isCurrent ? onOpenDetails : () => onSelect(channel.login)
              }
              style={[styles.tab, isCurrent ? styles.currentTab : null]}
            >
              <Avatar uri={channel.avatarUrl} name={channel.name} size={34} />
              {isCurrent ? (
                <>
                  <Text
                    type='subhead'
                    weight='semibold'
                    numberOfLines={1}
                    style={styles.name}
                  >
                    {channel.name}
                  </Text>
                  <SymbolView
                    name='chevron.up'
                    size={12}
                    tintColor={theme.color.textSecondary}
                  />
                </>
              ) : null}
            </Button>
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: theme.color.surface,
    borderCurve: 'continuous',
    borderRadius: theme.radius.full,
    flex: 1,
    height: STREAM_BAR_HEIGHT,
  },
  currentTab: {
    backgroundColor: theme.color.surfaceElevated,
    gap: theme.space8,
    paddingRight: theme.space12,
  },
  name: {
    maxWidth: 160,
  },
  tab: {
    alignItems: 'center',
    borderCurve: 'continuous',
    borderRadius: theme.radius.full,
    flexDirection: 'row',
    height: STREAM_BAR_HEIGHT,
    minWidth: 48,
    paddingHorizontal: 7,
  },
});
