import { useCallback } from 'react';
import { ActivityIndicator, Alert, StyleSheet } from 'react-native';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner-native';

import { EmptyState } from '@app/components/ui/empty-state/EmptyState';
import { useAuthContext } from '@app/context/AuthContext';
import { userBlockListQueryOptions } from '@app/lib/react-query/queries/twitch';
import { twitchKeys } from '@app/lib/react-query/queryKeys';
import { twitchService } from '@app/services/twitch-service';
import type { UserBlockList } from '@app/types/twitch/user';

import { BlockedUsersDataList } from './components/BlockedUsersDataList';

export function BlockedUsersScreen() {
  const { user } = useAuthContext();
  const queryClient = useQueryClient();

  // SAFETY: the key is only fetched or written once user?.id is set
  const userBlockListQueryKey = twitchKeys.blockList(user?.id as string);

  // SAFETY: enabled gates the query on user?.id being set
  const { data, isLoading, isError } = useQuery({
    ...userBlockListQueryOptions(user?.id as string),
    enabled: !!user?.id,
  });

  const { mutate: unblockUser } = useMutation({
    mutationFn: (targetUserId: string) =>
      twitchService.unblockUser(targetUserId),
    onMutate: async targetUserId => {
      await queryClient.cancelQueries({
        queryKey: userBlockListQueryKey,
      });

      const previousData = queryClient.getQueryData(userBlockListQueryKey);

      queryClient.setQueryData<{ data: UserBlockList[] }>(
        userBlockListQueryKey,
        old => {
          if (!old?.data) {
            return old;
          }

          return {
            ...old,
            data: old.data.filter(
              blockedUser => blockedUser.user_id !== targetUserId,
            ),
          };
        },
      );

      return { previousData };
    },
    onSuccess: () => {
      toast.success('User unblocked');
    },
    onError: (_error, _targetUserId, context) => {
      if (context?.previousData) {
        queryClient.setQueryData(userBlockListQueryKey, context.previousData);
      }

      toast.error("Couldn't unblock user. Try again.");
    },
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: userBlockListQueryKey,
      });
    },
  });

  const onRefresh = useCallback(async () => {
    await queryClient.refetchQueries({
      queryKey: userBlockListQueryKey,
    });
  }, [queryClient, userBlockListQueryKey]);

  const onUnblock = (user: UserBlockList) => {
    Alert.alert(`Unblock ${user.display_name}?`, undefined, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Unblock', onPress: () => unblockUser(user.user_id) },
    ]);
  };

  if (isLoading) {
    return <ActivityIndicator style={styles.container} />;
  }

  if (isError) {
    return (
      <EmptyState
        iconName='exclamationmark.circle'
        heading="Couldn't load blocked users"
        button='Try again'
        buttonOnPress={() => void onRefresh()}
      />
    );
  }

  if (!data?.data.length) {
    return <EmptyState iconName='nosign' heading='No blocked users' />;
  }

  return (
    <BlockedUsersDataList
      data={data.data}
      onRefresh={onRefresh}
      onUnblock={onUnblock}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
