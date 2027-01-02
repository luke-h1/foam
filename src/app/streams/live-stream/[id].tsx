import { useLocalSearchParams } from 'expo-router';

import { LiveStreamScreen } from '@app/screens/stream/LiveStreamScreen';

export default function LiveStreamRoute() {
  const { from, id } = useLocalSearchParams<{
    from?: string | string[];
    id?: string | string[];
  }>();

  const normalizedFrom = Array.isArray(from) ? from[0] : from;
  const normalizedId = Array.isArray(id) ? id[0] : id;

  return <LiveStreamScreen from={normalizedFrom} id={normalizedId ?? ''} />;
}
