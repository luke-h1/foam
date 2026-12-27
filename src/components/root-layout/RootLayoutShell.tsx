import { useEffect } from 'react';
import { LogBox } from 'react-native';

import { activateKeepAwakeAsync } from 'expo-keep-awake';

import { PlayerWebViewPrewarm } from '@app/components/stream-player/PlayerWebViewPrewarm';
import { recordAppSession } from '@app/lib/expoStoreReview';

import { RootLayoutNav } from './RootLayoutNav';

export function RootLayoutShell() {
  useEffect(() => {
    if (__DEV__) {
      LogBox.ignoreAllLogs();
      void activateKeepAwakeAsync();
    }

    recordAppSession();
  }, []);

  return (
    <>
      <RootLayoutNav />
      <PlayerWebViewPrewarm />
    </>
  );
}
