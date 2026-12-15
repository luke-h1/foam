/**
 * In-progress recordings have no thumbnail yet. Twitch returns a `_404`
 * folder or a `404_processing` image instead, and that URL returns 403.
 */
export function isTwitchThumbnailPlaceholder(thumbnailUrl: string): boolean {
  return /\/_404\/|404_processing/.test(thumbnailUrl);
}
