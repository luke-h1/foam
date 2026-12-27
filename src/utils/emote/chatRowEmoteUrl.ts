import type { ChatDisplayEmote } from '@app/utils/emote/getChatEmoteDisplayUrl';
import {
  CHAT_ROW_EMOTE_SCALE,
  getChatRowAnimatedEmoteScale,
} from '@app/utils/emote/resolveEmoteScale';

export function getChatRowEmoteUrl(
  emote: ChatDisplayEmote,
  { disableAnimations = false }: { disableAnimations?: boolean } = {},
): string {
  if (disableAnimations) {
    return getChatRowStaticEmoteUrl(emote) ?? getChatRowAnimatedEmoteUrl(emote);
  }

  return getChatRowAnimatedEmoteUrl(emote);
}

export function getChatRowAnimatedEmoteUrl(emote: ChatDisplayEmote): string {
  const animated = emote.image_variants?.animated;

  return (
    animated?.[getChatRowAnimatedEmoteScale()] ??
    animated?.[CHAT_ROW_EMOTE_SCALE] ??
    emote.url ??
    ''
  );
}

export function getChatRowStaticEmoteUrl(
  emote: ChatDisplayEmote,
): string | undefined {
  if (!emote.static_url) {
    return emote.static_url ?? undefined;
  }

  return (
    emote.image_variants?.static?.[CHAT_ROW_EMOTE_SCALE] ?? emote.static_url
  );
}
