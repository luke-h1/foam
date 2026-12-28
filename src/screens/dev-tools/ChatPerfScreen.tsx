import { useEffect, useRef, useState } from 'react';
import { StyleSheet, TextInput, type TextInputProps, View } from 'react-native';
import Animated, {
  type SharedValue,
  useAnimatedProps,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useKeepAwake } from 'expo-keep-awake';
import { useLocalSearchParams } from 'expo-router';

import { ActionButton } from '@app/components/action-button/ActionButton';
import { Chat } from '@app/components/chat/Chat';
import { Text } from '@app/components/ui/text/Text';
import { sizeStyles } from '@app/components/ui/text/Text.styles';
import {
  type ChatHotspotResult,
  runChatHotspotBenchmarks,
} from '@app/dev/chat-hotspot-bench/scenarios';
import { SUITE_TOTAL_MS } from '@app/dev/image-benchmark/chat-perf-suite';
import { useChatPerfSuite } from '@app/dev/image-benchmark/hooks/use-chat-perf-suite';
import { resetFloodReplay } from '@app/dev/image-benchmark/hooks/use-synthetic-chat-flood';
import { LiveChatPerfOverlay } from '@app/dev/image-benchmark/LiveChatPerfOverlay';
import {
  setSyntheticChatControl,
  SYNTHETIC_PRESETS,
} from '@app/dev/image-benchmark/synthetic-chat-control';
import { theme } from '@app/styles/themes';

import { FloodPresetPicker } from './components/FloodPresetPicker';
import { PerfTableRow } from './components/PerfTableRow';

const CINNA = { channelId: '204730616', channelName: 'cinna' };

const RESULT_COLUMNS = ['phase', 'ui-fps', 'ui-jank', 'mem +/-', 'cpu %'];
const HOTSPOT_COLUMNS = ['ms', 'mean', 'median', 'min', 'max'];

const AnimatedTextInput = Animated.createAnimatedComponent(TextInput);

/**
 * `text` is the native-only TextInput prop Reanimated writes on the UI thread; absent from public TextInputProps.
 */
interface AnimatedTextInputProps extends TextInputProps {
  text: string;
}

interface CountdownSecondsProps {
  ms: SharedValue<number>;
  suffix: string;
}

function CountdownSeconds({ ms, suffix }: CountdownSecondsProps) {
  const animatedProps = useAnimatedProps<AnimatedTextInputProps>(() => {
    const secs = Math.max(0, Math.ceil(ms.value / 1000));
    return { text: `${secs}${suffix}` };
  });

  return (
    <AnimatedTextInput
      animatedProps={animatedProps}
      defaultValue={`0${suffix}`}
      editable={false}
      pointerEvents='none'
      style={styles.countdown}
      underlineColorAndroid='transparent'
    />
  );
}

export function ChatPerfScreen() {
  useKeepAwake();
  const insets = useSafeAreaInsets();

  const { flood: floodParam, suite: suiteParam } = useLocalSearchParams<{
    flood?: string;
    suite?: string;
  }>();

  const [flood, setFlood] = useState(
    floodParam && SYNTHETIC_PRESETS[floodParam] ? floodParam : 'off',
  );

  const {
    live,
    suite,
    runSuite,
    stopSuite,
    phaseCountdownMs,
    totalCountdownMs,
  } = useChatPerfSuite();

  const [hotspotBusy, setHotspotBusy] = useState(false);
  const [hotspotStatus, setHotspotStatus] = useState('idle');
  const [hotspotResults, setHotspotResults] = useState<ChatHotspotResult[]>([]);

  const progressStyle = useAnimatedStyle(() => {
    const pct = Math.max(
      0,
      Math.min(100, (1 - totalCountdownMs.value / SUITE_TOTAL_MS) * 100),
    );
    return { transform: [{ scaleX: pct / 100 }] };
  });

  const autoStarted = useRef(false);

  useEffect(() => {
    if (suiteParam && !autoStarted.current) {
      autoStarted.current = true;

      const t = setTimeout(() => void runSuite(), 1500);

      return () => clearTimeout(t);
    }

    return undefined;
  }, [suiteParam, runSuite]);

  useEffect(() => {
    if (floodParam && SYNTHETIC_PRESETS[floodParam]) {
      resetFloodReplay();
      setSyntheticChatControl(SYNTHETIC_PRESETS[floodParam]!);
    }

    return () => {
      setSyntheticChatControl(SYNTHETIC_PRESETS['off']!);
    };
  }, [floodParam]);

  const setPreset = (key: string) => {
    resetFloodReplay();

    setSyntheticChatControl(SYNTHETIC_PRESETS[key]!);
    setFlood(key);
  };

  const runHotspots = async () => {
    if (hotspotBusy || suite.running) {
      return;
    }

    setHotspotBusy(true);
    setHotspotResults([]);
    setHotspotStatus('preparing…');

    setSyntheticChatControl(SYNTHETIC_PRESETS['off']!);

    resetFloodReplay();
    setFlood('off');

    try {
      const results = await runChatHotspotBenchmarks({
        onProgress: name => setHotspotStatus(name),
      });

      setHotspotResults(results);
      setHotspotStatus('done');
    } catch (error) {
      setHotspotStatus(`error: ${String(error)}`);
    }

    setHotspotBusy(false);
  };

  const totalMins = Math.round(SUITE_TOTAL_MS / 60_000);

  return (
    <View style={[styles.root, { paddingTop: insets.top + 44 }]}>
      <LiveChatPerfOverlay live={live} renderer='expo-image' />

      {suite.running ? (
        <View style={styles.panel}>
          <View style={styles.suiteHeader}>
            <Text>{`${suite.phaseLabel} · ${suite.phaseSub}`}</Text>
            <ActionButton
              title='Stop'
              variant='secondary'
              size='small'
              onPress={stopSuite}
              testID='suite-stop'
            />
          </View>
          <View style={styles.progressTrack}>
            <Animated.View style={[styles.progressFill, progressStyle]} />
          </View>
          <View style={styles.countdownRow}>
            <CountdownSeconds
              ms={phaseCountdownMs}
              suffix={suite.measuring ? 's measuring' : 's warming up'}
            />
            <CountdownSeconds ms={totalCountdownMs} suffix='s left' />
          </View>
        </View>
      ) : (
        <View style={styles.panel}>
          <ActionButton
            title={`Run suite (${totalMins} min)`}
            onPress={() => void runSuite()}
            testID='suite-run'
            disabled={hotspotBusy}
          />
          <ActionButton
            title={hotspotBusy ? hotspotStatus : 'Run hotspot benchmarks'}
            variant='secondary'
            onPress={() => void runHotspots()}
            testID='hotspot-run'
            disabled={hotspotBusy}
          />
          <FloodPresetPicker
            selected={flood}
            onSelect={setPreset}
            testIDPrefix='perf-flood'
            disabled={hotspotBusy}
          />
        </View>
      )}

      {suite.done || suite.results.length > 0 ? (
        <View
          style={styles.results}
          testID={suite.done ? 'suite-done' : 'suite-results'}
        >
          <PerfTableRow columns={RESULT_COLUMNS} />
          {suite.results.map(r => (
            <PerfTableRow
              key={r.preset}
              columns={RESULT_COLUMNS}
              cells={[
                r.preset,
                String(r.uiFpsAvg),
                String(r.uiJankPerSec),
                `${r.memDeltaMb >= 0 ? '+' : ''}${r.memDeltaMb}`,
                String(r.cpuAvg),
              ]}
            />
          ))}
        </View>
      ) : null}

      {hotspotResults.length > 0 ? (
        <View style={styles.results}>
          <PerfTableRow columns={HOTSPOT_COLUMNS} />
          {hotspotResults.map(result => (
            <PerfTableRow
              key={result.id}
              columns={HOTSPOT_COLUMNS}
              cells={[
                result.name,
                String(result.meanMs),
                String(result.medianMs),
                String(result.minMs),
                String(result.maxMs),
              ]}
            />
          ))}
        </View>
      ) : null}

      <View style={styles.chat}>
        <Chat
          channelId={CINNA.channelId}
          channelName={CINNA.channelName}
          applyTopInset={false}
          syntheticTransport
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chat: {
    flex: 1,
  },
  countdown: {
    ...sizeStyles.subhead,
    color: theme.color.textSecondary,
    fontVariant: ['tabular-nums'],
    padding: 0,
  },
  countdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  panel: {
    gap: theme.space12,
    padding: theme.space12,
  },
  progressFill: {
    backgroundColor: theme.color.accent,
    height: theme.space4,
    transformOrigin: 'left',
    width: '100%',
  },
  progressTrack: {
    backgroundColor: theme.color.surfaceElevated,
    borderRadius: theme.radius.full,
    height: theme.space4,
    overflow: 'hidden',
  },
  results: {
    paddingHorizontal: theme.space12,
  },
  root: {
    backgroundColor: theme.color.background,
    flex: 1,
  },
  suiteHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});
