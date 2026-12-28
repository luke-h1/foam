import { useLocalSearchParams } from 'expo-router';

import { LiveStreamScreen } from '@app/screens/stream/LiveStreamScreen';

export default function LiveStreamRoute() {
  const { from, id } = useLocalSearchParams<{
    from?: string;
    id?: string | string[];
  }>();

  const normalizedId = Array.isArray(id) ? id[0] : id;

  return <LiveStreamScreen from={from} id={normalizedId ?? ''} />;
}
