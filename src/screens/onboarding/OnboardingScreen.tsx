import {
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { router } from 'expo-router';

import { ActionButton } from '@app/components/action-button/ActionButton';
import { Image } from '@app/components/image/Image';
import { SymbolView, type SymbolViewProps } from '@app/components/ui/icon/Icon';
import { Text } from '@app/components/ui/text/Text';
import { storage } from '@app/lib/storage';
import { motion } from '@app/styles/motion';
import { theme } from '@app/styles/themes';

import { ONBOARDING_SEEN_KEY } from './constants';

interface WelcomeFeature {
  icon: SymbolViewProps['name'];
  title: string;
  detail: string;
}

const FEATURES: WelcomeFeature[] = [
  {
    icon: 'play.tv',
    title: 'Every live stream',
    detail: 'Browse Twitch by channel or category.',
  },
  {
    icon: 'bubble.left.and.bubble.right',
    title: 'Your emotes in chat',
    detail: '7TV, BTTV and FFZ emotes and badges.',
  },
  {
    icon: 'headphones',
    title: 'Keep listening',
    detail: 'Audio can play in the background.',
  },
];

function handleGetStarted() {
  storage.set(ONBOARDING_SEEN_KEY, true);
  router.replace('/');
}

const enterFromBelow = () =>
  FadeInDown.springify()
    .damping(motion.spring.gentle.damping)
    .stiffness(motion.spring.gentle.stiffness)
    .mass(motion.spring.gentle.mass);

export function OnboardingScreen() {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const horizontalInsets = {
    paddingLeft: insets.left + theme.space28,
    paddingRight: insets.right + theme.space28,
  };

  return (
    <View style={styles.container}>
      <ScrollView
        alwaysBounceVertical={false}
        contentContainerStyle={styles.scrollContent}
        contentInsetAdjustmentBehavior='never'
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          accessibilityElementsHidden
          entering={FadeIn}
          importantForAccessibility='no-hide-descendants'
        >
          <Image
            source={require('../../../assets/welcome/stream-wall.png')}
            style={{ height: height * 0.42 }}
            contentFit='cover'
            contentPosition='bottom'
          />
        </Animated.View>

        <Animated.View
          entering={enterFromBelow().delay(100)}
          style={[styles.content, horizontalInsets]}
        >
          <Text type='largeTitle' align='center' accessibilityRole='header'>
            Welcome to Foam
          </Text>

          <View style={styles.features}>
            {FEATURES.map(feature => (
              <View key={feature.title} accessible style={styles.feature}>
                <View style={styles.featureIcon}>
                  <SymbolView
                    name={feature.icon}
                    size={28}
                    tintColor={theme.color.accent.dark}
                  />
                </View>
                <View style={styles.featureText}>
                  <Text type='headline'>{feature.title}</Text>
                  <Text type='subhead' color='gray.textLow'>
                    {feature.detail}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </Animated.View>
      </ScrollView>

      <Animated.View
        entering={enterFromBelow().delay(200)}
        style={[
          styles.footer,
          horizontalInsets,
          { paddingBottom: insets.bottom + theme.space16 },
        ]}
      >
        <ActionButton
          title='Get started'
          haptic='medium'
          onPress={handleGetStarted}
          style={styles.contentWidth}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.color.background.dark,
    flex: 1,
  },
  content: {
    alignItems: 'center',
    gap: theme.space28,
    paddingBottom: theme.space24,
  },
  contentWidth: {
    maxWidth: 520,
    width: '100%',
  },
  feature: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: theme.space16,
  },
  featureIcon: {
    alignItems: 'center',
    width: 36,
  },
  features: {
    gap: theme.space20,
    maxWidth: 520,
    width: '100%',
  },
  featureText: {
    flex: 1,
  },
  footer: {
    alignItems: 'center',
    paddingTop: theme.space12,
  },
  scrollContent: {
    flexGrow: 1,
  },
});
