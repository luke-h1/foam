import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useLocalSearchParams } from 'expo-router';

import { ActionButton } from '@app/components/action-button/ActionButton';
import { Text } from '@app/components/ui/text/Text';
import {
  appendRun,
  markPhase,
  type PassResult,
  readResults,
  resetResults,
} from '@app/dev/image-benchmark/bench-results';
import { CINNA_EMOTE_URLS } from '@app/dev/image-benchmark/cinna-emote-workload';
import {
  clearRetained,
  prewarm,
  resetMemoryCache,
  runConcurrent,
  runSequential,
} from '@app/dev/image-benchmark/run-decode-benchmark';
import {
  setSyntheticChatControl,
  SYNTHETIC_PRESETS,
  syntheticChatControl,
} from '@app/dev/image-benchmark/synthetic-chat-control';
import { theme } from '@app/styles/themes';

import { FloodPresetPicker } from './components/FloodPresetPicker';
import { PerfTableRow } from './components/PerfTableRow';

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const DECODE_COLUMNS = ['scenario', 'mean', 'p50', 'p95', 'total'];

function decodeRow(
  runs: PassResult[],
  label: string,
  pass: PassResult['pass'],
  mode: PassResult['mode'],
) {
  const r = runs.find(x => x.pass === pass && x.mode === mode);

  if (!r) {
    return [label, '-', '-', '-', '-'];
  }

  return [
    label,
    String(r.meanMs),
    String(r.p50Ms),
    String(r.p95Ms),
    String(r.totalMs),
  ];
}

export function ImageBenchmarkScreen() {
  const { auto } = useLocalSearchParams<{ auto?: string }>();
  const [status, setStatus] = useState('idle');
  const [runs, setRuns] = useState<PassResult[]>([]);
  const [busy, setBusy] = useState(false);
  const [flood, setFlood] = useState('off');
  const autoStarted = useRef(false);

  const unmountedRef = useRef(false);

  useEffect(() => {
    return () => {
      unmountedRef.current = true;
    };
  }, []);

  const runPasses = async () => {
    await resetMemoryCache();

    if (unmountedRef.current) {
      return;
    }

    clearRetained();
    markPhase('cold-start');
    setStatus(`cold decode (${CINNA_EMOTE_URLS.length})`);

    const cold = await runSequential('cold', CINNA_EMOTE_URLS, done =>
      setStatus(`cold ${done}/${CINNA_EMOTE_URLS.length}`),
    );

    if (unmountedRef.current) {
      return;
    }

    appendRun(cold);
    markPhase('cold-end');
    setRuns(readResults().runs);
    await sleep(2000);

    if (unmountedRef.current) {
      return;
    }

    clearRetained();
    markPhase('warm-start');
    setStatus('warm decode');
    const warm = await runSequential('warm', CINNA_EMOTE_URLS);

    if (unmountedRef.current) {
      return;
    }

    appendRun(warm);
    setRuns(readResults().runs);

    clearRetained();
    setStatus('concurrent burst');
    const conc = await runConcurrent(CINNA_EMOTE_URLS, 16);

    if (unmountedRef.current) {
      return;
    }

    appendRun(conc);
    markPhase('done');
    setRuns(readResults().runs);
    clearRetained();
    await sleep(1000);
  };

  const runAll = async () => {
    if (busy) {
      return;
    }

    setBusy(true);
    resetResults();
    clearRetained();
    setRuns([]);

    try {
      setStatus('prewarming: downloading all emotes to disk…');
      await prewarm(CINNA_EMOTE_URLS);

      if (unmountedRef.current) {
        return;
      }

      await runPasses();

      if (unmountedRef.current) {
        return;
      }

      setStatus('ALL DONE');
    } catch (error) {
      if (!unmountedRef.current) {
        setStatus(`error: ${String(error)}`);
      }
    }

    if (unmountedRef.current) {
      return;
    }

    setBusy(false);
    setRuns(readResults().runs);
  };

  useEffect(() => {
    if (!auto || autoStarted.current) {
      return undefined;
    }

    autoStarted.current = true;

    const runAutoStart = async () => {
      await runAll();
      if (!unmountedRef.current) {
        setRuns(readResults().runs);
      }
    };

    void runAutoStart();

    return undefined;
    // oxlint-disable-next-line react-hooks/exhaustive-deps, react-doctor/exhaustive-deps -- runAll is rebuilt each render and must not restart the suite
  }, [auto]);

  const setFloodPreset = (key: string) => {
    setSyntheticChatControl(SYNTHETIC_PRESETS[key]!);
    setFlood(key);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior='automatic'
    >
      <Text color='textSecondary' testID='bench-status'>
        {status}
      </Text>

      <View style={styles.actions}>
        <ActionButton
          title={busy ? 'Running' : 'Run decode'}
          size='small'
          disabled={busy}
          onPress={() => void runAll()}
          testID='bench-run-all'
        />
        <ActionButton
          title='Reset'
          variant='secondary'
          size='small'
          onPress={() => {
            resetResults();
            setRuns([]);
            setStatus('reset');
          }}
          testID='bench-reset'
        />
      </View>

      <Text type='headline' style={styles.heading}>
        Decode time, 942 AVIF emotes at 2x (ms)
      </Text>
      <View>
        <PerfTableRow columns={DECODE_COLUMNS} />
        <PerfTableRow
          columns={DECODE_COLUMNS}
          cells={decodeRow(runs, 'cold seq', 'cold', 'sequential')}
        />
        <PerfTableRow
          columns={DECODE_COLUMNS}
          cells={decodeRow(runs, 'warm seq', 'warm', 'sequential')}
        />
        <PerfTableRow
          columns={DECODE_COLUMNS}
          cells={decodeRow(runs, 'warm conc', 'warm', 'concurrent')}
        />
      </View>

      <Text type='headline' style={styles.heading}>
        Synthetic chat flood
      </Text>
      <Text type='footnote' color='textSecondary'>
        Pick a preset, then open a channel that has a 7TV emote set.
      </Text>
      <FloodPresetPicker
        selected={flood}
        onSelect={setFloodPreset}
        testIDPrefix='flood'
      />
      {syntheticChatControl.current.active ? (
        <Text type='footnote' color='textSecondary'>
          {`${syntheticChatControl.current.msgPerSec} messages per second, bursts of ${syntheticChatControl.current.burstSize}`}
        </Text>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    gap: theme.space8,
  },
  container: {
    backgroundColor: theme.color.background,
    flex: 1,
  },
  content: {
    gap: theme.space12,
    padding: theme.space16,
  },
  heading: {
    marginTop: theme.space16,
  },
});
