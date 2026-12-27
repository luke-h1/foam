import { useQuery } from '@tanstack/react-query';
import { router, useNavigation } from 'expo-router';

import { ActionButton } from '@app/components/action-button/ActionButton';
import { streamQueryOptions } from '@app/lib/react-query/queries/twitch';
import { pushRouteOnce } from '@app/utils/navigation/pushRouteOnce';

const LIVE_STREAM_ROUTE = 'streams/live-stream/[id]';

export function WatchLiveButton({ login }: { login: string }) {
  const navigation = useNavigation();
  const { data: stream } = useQuery(streamQueryOptions(login));

  if (!stream) {
    return null;
  }

  const handlePress = () => {
    const previousRoute = navigation.getState()?.routes.at(-2);

    const cameFromThisStream =
      previousRoute?.name === LIVE_STREAM_ROUTE &&
      previousRoute.params !== undefined &&
      'id' in previousRoute.params &&
      previousRoute.params.id === login;

    if (cameFromThisStream) {
      router.back();
      return;
    }

    pushRouteOnce({ pathname: `/${LIVE_STREAM_ROUTE}`, params: { id: login } });
  };

  return (
    <ActionButton title='Watch live' icon='play.fill' onPress={handlePress} />
  );
}
