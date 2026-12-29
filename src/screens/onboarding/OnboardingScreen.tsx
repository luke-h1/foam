import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { router } from 'expo-router';

import { ActionButton } from '@app/components/action-button/ActionButton';
import { Image } from '@app/components/image/Image';
import { Text } from '@app/components/ui/text/Text';
import { storage } from '@app/lib/storage';
import { theme } from '@app/styles/themes';

import { ONBOARDING_SEEN_KEY } from './constants';

function handleGetStarted() {
  storage.set(ONBOARDING_SEEN_KEY, true);
  router.replace('/');
}

export function OnboardingScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.container}>
      <View
        accessibilityElementsHidden
        importantForAccessibility='no-hide-descendants'
        style={styles.artwork}
      >
        <Image
          source={require('../../../assets/welcome/stream-wall.png')}
          style={styles.artwork}
          containerStyle={styles.artwork}
          contentFit='cover'
          contentPosition='bottom'
        />
      </View>

      <View
        style={[
          styles.content,
          {
            paddingBottom: insets.bottom + theme.space16,
            paddingLeft: insets.left + theme.space24,
            paddingRight: insets.right + theme.space24,
          },
        ]}
      >
        <Text type='largeTitle' align='center' accessibilityRole='header'>
          Foam
        </Text>
        <ActionButton
          title='Get started'
          haptic='medium'
          onPress={handleGetStarted}
          style={styles.button}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  artwork: {
    flex: 1,
  },
  button: {
    maxWidth: 520,
    width: '100%',
  },
  container: {
    backgroundColor: theme.color.background,
    flex: 1,
  },
  content: {
    alignItems: 'center',
    gap: theme.space32,
    paddingTop: theme.space24,
  },
});
