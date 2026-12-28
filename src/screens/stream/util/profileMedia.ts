import type { TwitchClip } from '@app/types/twitch/clip';
import type { TwitchVideo } from '@app/types/twitch/video';
import { formatClockDuration } from '@app/utils/date-time/formatClockDuration';
import { getTwitchThumbnailUrl } from '@app/utils/twitch/getTwitchThumbnailUrl';
import { isTwitchThumbnailPlaceholder } from '@app/utils/twitch/isTwitchThumbnailPlaceholder';

export function getClipThumbnailUrl(clip: TwitchClip) {
  return clip.thumbnail_url
    .replace('-preview-480x272', '-preview-640x360')
    .replace('-preview-260x147', '-preview-640x360');
}

export function getVodThumbnailUrl(vod: TwitchVideo, fallback: string) {
  if (!vod.thumbnail_url || isTwitchThumbnailPlaceholder(vod.thumbnail_url)) {
    return fallback;
  }

  return getTwitchThumbnailUrl(vod.thumbnail_url, { width: 640, height: 360 });
}

export function formatVodDuration(duration: string) {
  const match = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(duration);

  if (!match || (!match[1] && !match[2] && !match[3])) {
    return duration;
  }

  const totalSeconds =
    Number(match[1] ?? 0) * 3600 +
    Number(match[2] ?? 0) * 60 +
    Number(match[3] ?? 0);

  return formatClockDuration(totalSeconds);
}

export function formatRelativeAge(value: string) {
  const timestamp = new Date(value).getTime();

  if (!Number.isFinite(timestamp)) {
    return '';
  }

  const diffSeconds = Math.max(1, Math.floor((Date.now() - timestamp) / 1000));

  const units = [
    { label: 'y', seconds: 31_536_000 },
    { label: 'mo', seconds: 2_592_000 },
    { label: 'd', seconds: 86_400 },
    { label: 'h', seconds: 3600 },
    { label: 'm', seconds: 60 },
  ] as const;

  const unit = units.find(item => diffSeconds >= item.seconds);

  if (!unit) {
    return 'now';
  }

  return `${Math.floor(diffSeconds / unit.seconds)}${unit.label} ago`;
}
