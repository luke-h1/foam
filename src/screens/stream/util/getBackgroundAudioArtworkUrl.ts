import { getTwitchThumbnailUrl } from '@app/utils/twitch/getTwitchThumbnailUrl';

export function getBackgroundAudioArtworkUrl(thumbnailUrl: string | undefined) {
  if (!thumbnailUrl || /_404|404_processing/.test(thumbnailUrl)) {
    return undefined;
  }

  return getTwitchThumbnailUrl(thumbnailUrl, { width: 640, height: 360 });
}
