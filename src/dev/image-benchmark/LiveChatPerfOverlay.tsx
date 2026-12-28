import { StyleSheet, View } from 'react-native';

import { Text } from '@app/components/ui/text/Text';
import { theme } from '@app/styles/themes';

import type { LiveStats } from './hooks/use-chat-perf-suite';
import { useCpuUsage } from './hooks/use-cpu-usage';
import { useUiThreadFrameHealth } from './hooks/use-ui-thread-frame-health';
import { useUsedMemoryMb } from './hooks/use-used-memory';

interface LiveChatPerfOverlayProps {
  live: LiveStats;
  renderer: string;
}

export function LiveChatPerfOverlay({
  live,
  renderer,
}: LiveChatPerfOverlayProps) {
  const ui = useUiThreadFrameHealth();
  const memMb = useUsedMemoryMb();
  const cpu = useCpuUsage();

  return (
    <View style={styles.bar}>
      <Stat label='fps' value={String(live.fps)} bad={live.fps < 30} />
      <Stat label='jank/s' value={String(live.jank)} bad={live.jank > 3} />
      <Stat label='ui-fps' value={String(ui.fps)} bad={ui.fps < 30} />
      <Stat label='ui-jank' value={String(ui.jank)} bad={ui.jank > 3} />
      <Stat label='cpu' value={`${cpu}%`} bad={cpu > 80} />
      <Stat
        label='mem'
        value={memMb >= 1024 ? `${(memMb / 1024).toFixed(1)}G` : `${memMb}MB`}
        bad={memMb > 1500}
      />
      <Stat label='lib' value={renderer} />
    </View>
  );
}

interface StatProps {
  label: string;
  value: string;
  bad?: boolean;
}

function Stat({ label, value, bad }: StatProps) {
  return (
    <View style={styles.stat}>
      <Text type='footnote' tabular color={bad ? 'red' : 'text'}>
        {value}
      </Text>
      <Text type='caption' color='textSecondary'>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: theme.space12,
  },
  stat: {
    alignItems: 'center',
  },
});
