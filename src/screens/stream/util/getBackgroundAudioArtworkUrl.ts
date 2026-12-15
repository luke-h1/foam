import { getTwitchThumbnailUrl } from '@app/utils/twitch/getTwitchThumbnailUrl';
import { isTwitchThumbnailPlaceholder } from '@app/utils/twitch/isTwitchThumbnailPlaceholder';

export function getBackgroundAudioArtworkUrl(thumbnailUrl: string | undefined) {
  if (!thumbnailUrl || isTwitchThumbnailPlaceholder(thumbnailUrl)) {
    return undefined;
  }

  return getTwitchThumbnailUrl(thumbnailUrl, { width: 640, height: 360 });
}
