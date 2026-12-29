import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { router } from 'expo-router';

import { ActionButton } from '@app/components/action-button/ActionButton';
import { Button } from '@app/components/button/Button';
import { Text } from '@app/components/ui/text/Text';
import { useTwitchSignIn } from '@app/hooks/use-twitch-sign-in';
import { theme } from '@app/styles/themes';

function handleAuthSuccess() {
  if (router.canDismiss()) {
    router.dismiss();
  }
}

function handleDismiss() {
  if (router.canDismiss()) {
    router.dismiss();
    return;
  }

  router.back();
}

export function AuthSheetScreen() {
  const { isPromptingAuth, isSignInReady, startSignIn } = useTwitchSignIn({
    onSuccess: handleAuthSuccess,
  });

  return (
    <SafeAreaView edges={['bottom', 'left', 'right']} style={styles.container}>
      <View style={styles.sheetHeader}>
        <Button label='Cancel' onPress={handleDismiss}>
          <Text type='body' color='accent'>
            Cancel
          </Text>
        </Button>
      </View>

      <View style={styles.content}>
        <Text type='title' align='center' accessibilityRole='header'>
          Sign in with Twitch
        </Text>
        <ActionButton
          title='Continue with Twitch'
          variant='brand'
          haptic='light'
          loading={isPromptingAuth}
          disabled={!isSignInReady}
          onPress={() => void startSignIn()}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.color.surface,
  },
  content: {
    alignSelf: 'center',
    gap: theme.space24,
    maxWidth: 520,
    paddingBottom: theme.space16,
    paddingHorizontal: theme.space16,
    paddingTop: theme.space8,
    width: '100%',
  },
  sheetHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    minHeight: theme.touchTarget,
    paddingHorizontal: theme.space16,
    paddingTop: theme.space12,
  },
});
