import { StyleSheet, View } from 'react-native';

import { Button } from '@app/components/button/Button';
import { SymbolView } from '@app/components/ui/icon/Icon';
import { theme } from '@app/styles/themes';

import { STREAM_BAR_HEIGHT } from '../constants';
import { ChannelTabs, type ChannelTabsProps } from './ChannelTabs';

interface StreamBarProps extends ChannelTabsProps {
  canWrite: boolean;
  isSignedIn: boolean;
  onWrite: () => void;
  showWriteButton: boolean;
}

export function StreamBar({
  canWrite,
  isSignedIn,
  onWrite,
  showWriteButton,
  ...tabs
}: StreamBarProps) {
  return (
    <View style={styles.row}>
      <ChannelTabs {...tabs} />
      {showWriteButton ? (
        <Button
          disabled={!canWrite}
          label={isSignedIn ? 'Write a message' : 'Sign in to chat'}
          onPress={onWrite}
          style={styles.write}
          testID={isSignedIn ? 'chat-write-button' : 'chat-sign-in-bar'}
        >
          <SymbolView
            name='square.and.pencil'
            size={22}
            tintColor={canWrite ? theme.color.text : theme.color.textSecondary}
          />
        </Button>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: theme.space8,
  },
  write: {
    alignItems: 'center',
    backgroundColor: theme.color.surface,
    borderCurve: 'continuous',
    borderRadius: theme.radius.full,
    height: STREAM_BAR_HEIGHT,
    justifyContent: 'center',
    width: STREAM_BAR_HEIGHT,
  },
});
