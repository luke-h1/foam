import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import * as Device from 'expo-device';
import { useKeepAwake } from 'expo-keep-awake';
import { useLocalSearchParams } from 'expo-router';

import { ChatRowItem } from '@app/components/chat/components/chat-message/ChatRowItem';
import {
  ChatList,
  type ChatListRef,
  type ChatListRenderItemInfo,
  type ChatListScrollHandlers,
} from '@app/components/chat/components/ChatList';
import type { ChatRowDisplayFlags } from '@app/components/chat/types/chat-ui-flags';
import { getChatRowItemType } from '@app/components/chat/util/chatRowItemType';
import { CHAT_BENCH_MESSAGES } from '@app/dev/nitro-bench/__fixtures__/chatBench.fixture';
import {
  benchLog,
  type BenchRun,
  type BenchScenarioResult,
  DEFAULT_BENCH_SERVER,
  postBenchRun,
  setBenchServer,
} from '@app/dev/nitro-bench/benchProtocol';
import { runBenchScenarios } from '@app/dev/nitro-bench/benchRunner';
import { useBenchListDriver } from '@app/dev/nitro-bench/hooks/use-bench-list-driver';
import { rebaseBenchFixture } from '@app/dev/nitro-bench/util/rebaseBenchFixture';
import { toNitroChatRows } from '@app/dev/nitro-bench/util/toNitroChatRows';
import type { AnyChatMessageType } from '@app/types/chat/chatMessage';
import type { MessageToken } from '@app/types/chat/messageToken';
import { getChatMessageListKey } from '@app/utils/chat/message-identity/getChatMessageListKey';
import { isRenderableChatMessage } from '@app/utils/chat/message-identity/isRenderableChatMessage';
import { resolveMentionColor } from '@app/utils/chat/resolveMentionColor';
import { BenchMarker } from '@modules/bench-probe/src/BenchProbeModule';
import { NitroChatList } from '@modules/nitro-chat-list/src';

const BENCH_DEVICE = `${Device.modelName ?? Device.modelId}${Device.isDevice ? '' : ' simulator'}, iOS ${Device.osVersion}`;

const BENCH_CHANNEL_ID = '204730616';

const NO_HIGHLIGHTED_USERS: ReadonlySet<string> = new Set();

const ANIMATED_FLAGS: ChatRowDisplayFlags = {
  animate: false,
  disableEmoteAnimations: false,
  fontScale: 'default',
  showAlternatingChatRows: false,
  showInlineReplyContext: true,
  showTimestamps: true,
};

const STATIC_FLAGS: ChatRowDisplayFlags = {
  ...ANIMATED_FLAGS,
  disableEmoteAnimations: true,
};

const noop = () => {};

const SCROLL_HANDLERS: ChatListScrollHandlers = {
  onContentSizeChange: noop,
  onEndReached: noop,
  onMomentumScrollBegin: noop,
  onMomentumScrollEnd: noop,
  onScroll: noop,
  onScrollBeginDrag: noop,
  onScrollEndDrag: noop,
};

const parseTextForEmotes = (text: string): MessageToken[] => [
  { type: 'text', content: text },
];

const getItemType = (item: AnyChatMessageType) =>
  getChatRowItemType(item, { showInlineReplyContext: true });

function renderRow(
  { item, index }: ChatListRenderItemInfo,
  displayFlags: ChatRowDisplayFlags,
) {
  if (!isRenderableChatMessage(item)) {
    return null;
  }

  return (
    <>
      {BenchMarker ? (
        <BenchMarker marker={item.message_id} style={styles.marker} />
      ) : null}
      <ChatRowItem
        {...{
          chatDensity: 'comfortable',
          channelId: BENCH_CHANNEL_ID,
          currentUsernameNormalized: '',
          displayFlags,
          getMentionColor: resolveMentionColor,
          highlightedUserSet: NO_HIGHLIGHTED_USERS,
          index,
          message: item,
          onBadgePress: noop,
          onMessageLongPress: noop,
          onReplyContextPress: noop,
          onUsernamePress: noop,
          parseTextForEmotes,
        }}
      />
    </>
  );
}

function formatResult(result: BenchScenarioResult): string {
  const frames = result.nativeFrames
    ? ` fps ${result.nativeFrames.fps} long ${result.nativeFrames.longFrames}`
    : '';

  return `${result.scenario}: present med ${result.presentMs.median}ms p95 ${result.presentMs.p95}ms${frames}`;
}

const renderAnimatedItem = (info: ChatListRenderItemInfo) =>
  renderRow(info, ANIMATED_FLAGS);

const renderStaticItem = (info: ChatListRenderItemInfo) =>
  renderRow(info, STATIC_FLAGS);

/**
 * Renders Foam's production chat list and row renderer over the shared
 * bench fixture, and runs the same scenarios as the Nitro UI port.
 * `?list=nitro` renders the native Nitro hybrid view list instead, and
 * `?emotes=static` turns emote animation off for a like-for-like run.
 * `?server=http://<mac-lan-ip>:4567` points a physical device at the bench
 * server.
 */
export function NitroBenchScreen() {
  useKeepAwake();
  const insets = useSafeAreaInsets();
  const { auto, list, emotes, server } = useLocalSearchParams<{
    auto?: string;
    list?: string;
    emotes?: string;
    server?: string;
  }>();
  const benchServer = server ?? DEFAULT_BENCH_SERVER;

  const fixture = useMemo(
    () => rebaseBenchFixture(CHAT_BENCH_MESSAGES, benchServer),
    [benchServer],
  );

  const useNativeList = list === 'nitro';
  const staticEmotes = emotes === 'static' || useNativeList;
  const listRef = useRef<ChatListRef | null>(null);
  const contentInsetEndAdjustment = useSharedValue(0);
  const { driver, data, listKey } = useBenchListDriver(listRef);
  const [status, setStatus] = useState('idle');
  const [lines, setLines] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const autoStarted = useRef(false);

  const run = async () => {
    if (busy) {
      return;
    }

    setBusy(true);
    setLines([]);
    setBenchServer(benchServer);

    try {
      const startedAt = Date.now();

      const scenarios = await runBenchScenarios({
        driver,
        fixture,
        onProgress: setStatus,
      });

      setLines(scenarios.map(formatResult));

      const benchRun: BenchRun = {
        host: 'react-native',
        variant: useNativeList
          ? 'release-nitro-hybrid-list-static'
          : `release-legend-list${staticEmotes ? '-static' : ''}`,
        layoutEngine: useNativeList ? 'uikit' : 'yoga',
        device: BENCH_DEVICE,
        startedAt,
        scenarios,
      };

      const saved = await postBenchRun(benchRun);
      benchLog(`saved ${saved}`);
      setStatus('all done');
    } catch (error) {
      benchLog(`bench failed: ${String(error)}`);
      setStatus(`failed: ${String(error)}`);
    }

    setBusy(false);
  };

  const autoRun = useEffectEvent(() => void run());

  useEffect(() => {
    if (!auto || autoStarted.current) {
      return undefined;
    }

    autoStarted.current = true;
    const timer = setTimeout(autoRun, 1500);

    return () => clearTimeout(timer);
  }, [auto]);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable
          disabled={busy}
          onPress={() => void run()}
          style={styles.runButton}
          testID='nitro-bench-run'
        >
          <Text
            style={styles.status}
          >{`react-native ${useNativeList ? 'nitro list' : 'legend list'}${staticEmotes ? ' static' : ''} · ${status}`}</Text>
        </Pressable>
        {lines.map(line => (
          <Text key={line} style={styles.line}>
            {line}
          </Text>
        ))}
      </View>
      <View style={styles.list}>
        {useNativeList ? (
          <NitroChatList
            key={listKey}
            marker={data.at(-1)?.message_id}
            rows={toNitroChatRows(data)}
            style={styles.list}
          />
        ) : (
          <ChatList
            key={listKey}
            contentInsetEndAdjustment={contentInsetEndAdjustment}
            data={data}
            dataKey='nitro-bench'
            listRef={listRef}
            shouldMaintainScrollAtEnd
            scrollHandlers={SCROLL_HANDLERS}
            renderItem={staticEmotes ? renderStaticItem : renderAnimatedItem}
            keyExtractor={getChatMessageListKey}
            getItemType={getItemType}
            contentContainerStyle={[
              styles.listContent,
              { paddingBottom: insets.bottom + 8 },
            ]}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingBottom: 6, paddingHorizontal: 8 },
  line: { color: '#ADADB8', fontFamily: 'Menlo', fontSize: 10 },
  list: { flex: 1 },
  listContent: { flexGrow: 1 },
  marker: { height: 0, width: 0 },
  root: { backgroundColor: '#000', flex: 1 },
  runButton: { paddingVertical: 4 },
  status: {
    color: '#3ddc84',
    fontFamily: 'Menlo',
    fontSize: 13,
    fontWeight: '700',
  },
});
