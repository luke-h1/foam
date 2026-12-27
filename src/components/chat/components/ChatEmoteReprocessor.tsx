import { memo, useEffect } from 'react';

import { setEmojiEmotes } from '@app/store/chat/actions/emoji-emotes';
import { useChannelEmoteDataForReprocess } from '@app/store/chat/react/selectors';
import { usePreference } from '@app/store/preference-store';

import {
  useEmoteReprocessing,
  type UseEmoteReprocessingOptions,
} from '../hooks/use-emote-reprocessing';

interface ChatEmoteReprocessorProps extends Pick<
  UseEmoteReprocessingOptions,
  | 'channelId'
  | 'emoteLoadStatus'
  | 'messages$'
  | 'processedMessageIdsRef'
  | 'userLogin'
> {
  reprocessKey: string;
}

export const ChatEmoteReprocessor = memo(
  ({
    channelId,
    emoteLoadStatus,
    messages$,
    processedMessageIdsRef,
    reprocessKey,
    userLogin,
  }: ChatEmoteReprocessorProps) => {
    const channelEmoteData = useChannelEmoteDataForReprocess(channelId);
    const emojiStyle = usePreference('emojiStyle');
    const show7TvEmotes = usePreference('show7TvEmotes');
    const showChatGifs = usePreference('showChatGifs');

    useEffect(() => {
      setEmojiEmotes(emojiStyle);
    }, [emojiStyle]);

    useEmoteReprocessing({
      channelId,
      channelEmoteData,
      messages$,
      emoteLoadStatus,
      processedMessageIdsRef,
      reprocessKey,
      show7TvEmotes,
      showChatGifs,
      userLogin,
    });

    return null;
  },
);
