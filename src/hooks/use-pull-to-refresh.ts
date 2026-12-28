import { useCallback, useState } from 'react';

export function usePullToRefresh(refetch: () => Promise<object | void>) {
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch().finally(() => setRefreshing(false));
  }, [refetch]);

  return { onRefresh, refreshing };
}
