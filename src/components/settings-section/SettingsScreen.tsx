import { useRef } from 'react';
import { Platform, ScrollView, type ScrollViewInstance } from 'react-native';
import type { PropsWithChildren } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useScrollToTop } from '@app/hooks/use-scroll-to-top';
import { theme } from '@app/styles/themes';

export function SettingsScreen({ children }: PropsWithChildren) {
  const insets = useSafeAreaInsets();
  const androidBottomInset = Platform.OS === 'android' ? insets.bottom : 0;
  const scrollRef = useRef<ScrollViewInstance>(null);

  useScrollToTop(scrollRef);

  return (
    <ScrollView
      ref={scrollRef}
      contentInsetAdjustmentBehavior='automatic'
      contentContainerStyle={{
        padding: theme.space16,
        // oxlint-disable-next-line react-doctor/rn-scrollview-dynamic-padding -- the inset changes only when the device rotates
        paddingBottom: theme.space48 + androidBottomInset,
      }}
      indicatorStyle='white'
      keyboardDismissMode='on-drag'
      keyboardShouldPersistTaps='handled'
    >
      {children}
    </ScrollView>
  );
}
