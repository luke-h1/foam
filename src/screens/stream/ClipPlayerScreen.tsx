import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ActionButton } from '@app/components/action-button/ActionButton';
import { StreamPlayer } from '@app/components/stream-player/StreamPlayer';
import { EmptyState } from '@app/components/ui/empty-state/EmptyState';
import { theme } from '@app/styles/themes';
import { goBackOrHome } from '@app/utils/navigation/goBackOrHome';
import { shareDeepLink } from '@app/utils/sharing/shareDeepLink';

interface ClipPlayerScreenProps {
  id: string;
}

export function ClipPlayerScreen({ id }: ClipPlayerScreenProps) {
  const insets = useSafeAreaInsets();

  if (!id) {
    return (
      <View style={styles.notFound}>
        <EmptyState
          iconName='scissors'
          heading='Clip not found'
          content='This link does not point to a clip.'
          button='Close'
          buttonOnPress={goBackOrHome}
        />
      </View>
    );
  }

  return (
    <View
      style={[
        styles.container,
        { paddingBottom: Math.max(insets.bottom, theme.space16) },
      ]}
    >
      <View style={styles.player}>
        <StreamPlayer
          clip={id}
          autoplay
          muted={false}
          height='100%'
          width='100%'
        />
      </View>

      <View style={styles.actions}>
        <ActionButton
          title='Share'
          icon='square.and.arrow.up'
          variant='secondary'
          style={styles.action}
          onPress={() => {
            void shareDeepLink({ kind: 'clip', id });
          }}
        />
        <ActionButton
          title='Done'
          variant='secondary'
          style={styles.action}
          onPress={goBackOrHome}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  action: {
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    gap: theme.space12,
    paddingHorizontal: theme.space16,
    paddingTop: theme.space16,
  },
  container: {
    backgroundColor: theme.color.surface,
    paddingTop: theme.space24,
  },
  notFound: {
    height: 320,
  },
  player: {
    aspectRatio: 16 / 9,
    backgroundColor: theme.color.background,
    width: '100%',
  },
});
