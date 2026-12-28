import { useRef } from 'react';
import { ScrollView, type ScrollViewInstance } from 'react-native';
import type { PropsWithChildren } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useScrollToTop } from '@app/hooks/use-scroll-to-top';
import { theme } from '@app/styles/themes';

export function SettingsScreen({ children }: PropsWithChildren) {
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollViewInstance>(null);

  useScrollToTop(scrollRef);

  return (
    <ScrollView
      ref={scrollRef}
      contentInsetAdjustmentBehavior='automatic'
      contentContainerStyle={{
        padding: theme.space16,
        paddingBottom: insets.bottom + theme.space48,
      }}
      indicatorStyle='white'
      keyboardDismissMode='on-drag'
      keyboardShouldPersistTaps='handled'
    >
      {children}
    </ScrollView>
  );
}
