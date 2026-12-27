import type { EmoteImageScale } from '@app/types/emote';
import type { ChatDisplayEmote } from '@app/utils/emote/getChatEmoteDisplayUrl';

import { pickEmoteVariantUrl } from './emote-image-variants/pickEmoteVariantUrl';

interface GetDisplayEmoteUrlOptions extends ChatDisplayEmote {
  disableAnimations?: boolean;
  preferredScale?: EmoteImageScale;
}

export function getDisplayEmoteUrl({
  image_variants,
  url,
  static_url,
  disableAnimations = false,
  preferredScale,
}: GetDisplayEmoteUrlOptions) {
  if (disableAnimations) {
    return pickEmoteVariantUrl({
      fallbackUrl: static_url ?? url,
      imageVariants: image_variants,
      preferredKind: 'static',
      preferredScale,
    });
  }

  return pickEmoteVariantUrl({
    fallbackUrl: url,
    imageVariants: image_variants,
    preferredKind: 'animated',
    preferredScale,
  });
}
