import { useCallback, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { SystemBars } from 'react-native-edge-to-edge';

import { useQuery } from '@tanstack/react-query';
import { router, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { StreamPlayer } from '@app/components/stream-player/StreamPlayer';
import type { StreamPlayerRef } from '@app/components/stream-player/types';
import { EmptyState } from '@app/components/ui/empty-state/EmptyState';
import { videoQueryOptions } from '@app/lib/react-query/queries/twitch';
import { theme } from '@app/styles/themes';
import { getTwitchThumbnailUrl } from '@app/utils/twitch/getTwitchThumbnailUrl';

import { PlayerFallbackBackButton } from './components/PlayerFallbackBackButton';
import { useLiveStreamOrientation } from './hooks/use-live-stream-orientation';
import { useSleepTimer } from './hooks/use-sleep-timer';
import { useStreamPlayerScreenLifecycle } from './hooks/use-stream-player-screen-lifecycle';
import { showSleepTimerMenu } from './util/showSleepTimerMenu';

const isAndroid = process.env.EXPO_OS === 'android';

interface VodPlayerScreenProps {
  id: string;
}

function goBack() {
  if (router.canGoBack()) {
    router.back();
  }
}

function getVodArtworkUrl(thumbnailUrl: string | undefined) {
  if (!thumbnailUrl || /_404|404_processing/.test(thumbnailUrl)) {
    return undefined;
  }

  return getTwitchThumbnailUrl(thumbnailUrl, { width: 640, height: 360 });
}

export function VodPlayerScreen({ id }: VodPlayerScreenProps) {
  const streamPlayerRef = useRef<StreamPlayerRef>(null);

  const sleepTimer = useSleepTimer({ onExpire: goBack });

  const handleSleepTimerPress = useCallback(() => {
    showSleepTimerMenu(sleepTimer);
  }, [sleepTimer]);

  const { data: video } = useQuery({
    ...videoQueryOptions(id),
    enabled: Boolean(id),
  });

  const {
    contentWidth: videoWidth,
    isLandscape,
    landscapeInsetLeft,
    layoutHeight,
    portraitTopInset,
  } = useLiveStreamOrientation();

  const videoHeight = isLandscape ? layoutHeight : videoWidth * (9 / 16);

  const { onPlaybackEnded } = useStreamPlayerScreenLifecycle({
    backgroundAudio: {
      artworkUrl: getVodArtworkUrl(video?.thumbnail_url),
      subtitle: video?.title,
      title: video?.user_name ?? 'Foam',
    },
    keepAwakeTag: 'vod-player',
    streamPlayerRef,
  });

  if (!id) {
    return (
      <EmptyState
        iconName='play.rectangle'
        heading='Video not found'
        content='This video may have been deleted or made private.'
        button='Close'
        buttonOnPress={() => router.back()}
      />
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar verticalBarBehaviorIOS='disabled' />
      <Stack.Screen options={{ autoHideHomeIndicator: isLandscape }} />
      {isLandscape ? (
        <SystemBars hidden={{ navigationBar: true, statusBar: true }} />
      ) : null}
      <View
        style={[
          styles.videoContainer,
          {
            width: videoWidth,
            height: videoHeight,
            left: landscapeInsetLeft,
            top: portraitTopInset,
          },
        ]}
      >
        <StreamPlayer
          ref={streamPlayerRef}
          video={id}
          onEnded={onPlaybackEnded}
          autoplay
          muted={false}
          height='100%'
          width='100%'
          isLandscape={isLandscape}
          showOverlayControls
          onBackPress={isAndroid ? undefined : goBack}
          onSleepTimerPress={handleSleepTimerPress}
          sleepTimerActive={sleepTimer.isActive}
          streamInfo={
            video
              ? {
                  title: video.title,
                  userLogin: video.user_login,
                  userName: video.user_name,
                }
              : undefined
          }
        />

        {isAndroid ? <PlayerFallbackBackButton onPress={goBack} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colorBlack,
    flex: 1,
  },
  videoContainer: {
    alignItems: 'center',
    backgroundColor: theme.colorBlack,
    justifyContent: 'center',
    position: 'absolute',
    zIndex: 1,
  },
});
