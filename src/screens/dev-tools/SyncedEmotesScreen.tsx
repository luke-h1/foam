import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ActionButton } from '@app/components/action-button/ActionButton';
import { ChatInlineImage } from '@app/components/chat/components/chat-message/renderers/ChatInlineImage';
import { getChatScale } from '@app/components/chat/components/chat-message/util/chatScale';
import {
  createRowVisibilityStore,
  RowVisibilityContext,
} from '@app/components/chat/components/chat-message/util/rowVisibility';
import { Text } from '@app/components/ui/text/Text';
import { setSharedAnimationEnabled } from '@app/lib/expo-image/setSharedAnimationEnabled';
import { usePreference } from '@app/store/preference-store';
import { theme } from '@app/styles/themes';

const emoteUrls = [
  'https://cdn.7tv.app/emote/01GZ577RM8000DE3H3K22S8S7G/4x.avif',
  'https://cdn.7tv.app/emote/01FZ975PV8000B4AWRZNMVNEXN/2x.avif',
];

const copiesPerRow = 5;
const staggerMs = 400;

let sharedClockEnabled = true;

export function SyncedEmotesScreen() {
  const [remount, setRemount] = useState({ generation: 0, staggered: false });
  const [sharedClock, setSharedClock] = useState(sharedClockEnabled);
  const chatDensity = usePreference('chatDensity');
  const chatFontScale = usePreference('chatFontScale');

  const { emoteSize } = getChatScale(chatFontScale, chatDensity);

  const remountCells = (staggered: boolean) => {
    setRemount(prev => ({ generation: prev.generation + 1, staggered }));
  };

  const toggleSharedClock = async () => {
    const next = !sharedClock;
    sharedClockEnabled = next;
    setSharedClock(next);

    await setSharedAnimationEnabled(next);

    remountCells(false);
  };

  return (
    <ScrollView
      style={styles.screenContainer}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior='automatic'
    >
      <Text type='footnote' color='textSecondary'>
        Every copy of an emote must show the same frame.
      </Text>
      <View style={styles.actions}>
        <ActionButton
          title='Remount'
          variant='secondary'
          size='small'
          onPress={() => remountCells(false)}
        />
        <ActionButton
          title='Staggered remount'
          variant='secondary'
          size='small'
          onPress={() => remountCells(true)}
        />
        <ActionButton
          title={`Shared clock: ${sharedClock ? 'on' : 'off'}`}
          variant='secondary'
          size='small'
          onPress={() => void toggleSharedClock()}
        />
      </View>
      {emoteUrls.map(url => (
        <View key={url} style={styles.row}>
          {Array.from({ length: copiesPerRow }, (_, column) => (
            <SyncedEmoteCell
              key={`${remount.generation}:${column}`}
              emoteSize={emoteSize}
              mountDelayMs={remount.staggered ? column * staggerMs : 0}
              sourceUrl={url}
            />
          ))}
        </View>
      ))}
    </ScrollView>
  );
}

interface SyncedEmoteCellProps {
  emoteSize: number;
  mountDelayMs: number;
  sourceUrl: string;
}

function SyncedEmoteCell({
  emoteSize,
  mountDelayMs,
  sourceUrl,
}: SyncedEmoteCellProps) {
  const [visibility] = useState(createRowVisibilityStore);
  const [mounted, setMounted] = useState(mountDelayMs === 0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (mountDelayMs === 0) {
      return undefined;
    }

    const timer = setTimeout(() => setMounted(true), mountDelayMs);
    return () => clearTimeout(timer);
  }, [mountDelayMs]);

  const handlePress = () => {
    const nextPaused = !paused;
    setPaused(nextPaused);
    visibility.setVisible(!nextPaused);
  };

  return (
    <Pressable
      onPress={handlePress}
      style={[styles.cell, paused && styles.cellPaused]}
    >
      {mounted ? (
        <RowVisibilityContext.Provider value={visibility}>
          <ChatInlineImage
            sourceUrl={sourceUrl}
            style={{ height: emoteSize, width: emoteSize }}
          />
        </RowVisibilityContext.Provider>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.space8,
  },
  cell: {
    alignItems: 'center',
    backgroundColor: theme.color.surface,
    borderCurve: 'continuous',
    borderRadius: theme.radius.sm,
    height: 56,
    justifyContent: 'center',
    width: 56,
  },
  cellPaused: {
    opacity: 0.5,
  },
  content: {
    gap: theme.space12,
    padding: theme.space16,
  },
  row: {
    flexDirection: 'row',
    gap: theme.space8,
  },
  screenContainer: { backgroundColor: theme.color.background, flex: 1 },
});
