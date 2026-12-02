import { useMemo, useState } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { callback } from 'react-native-nitro-modules';

import type { AnyChatMessageType } from '@app/types/chat/chatMessage';
import { NitroChatList } from '@modules/nitro-chat-list/src';

import { benchLog } from '../benchProtocol';
import type { NitroChatRowFlags } from '../util/nitro-chat-row/toNitroChatRow';
import {
  EMPTY_NITRO_WINDOW,
  nextNitroWindow,
  resetNitroWindow,
} from '../util/nitroChatListUpdate';

interface NitroBenchListProps {
  data: AnyChatMessageType[];
  flags: NitroChatRowFlags;
  style: StyleProp<ViewStyle>;
}

/**
 * Sends the native list a delta per window change instead of the whole
 * window. A skipped sequence number makes the native side ask for a reset.
 */
export function NitroBenchList({ data, flags, style }: NitroBenchListProps) {
  const [window, setWindow] = useState(EMPTY_NITRO_WINDOW);

  if (window.data !== data) {
    setWindow(nextNitroWindow(window, data, flags));
  }

  const onResync = useMemo(
    () =>
      callback((lastSeq: number) => {
        benchLog(`nitro list resync after seq ${lastSeq}`);
        setWindow(current =>
          resetNitroWindow(current.data, current.update.seq + 1, flags),
        );
      }),
    [flags],
  );

  return (
    <NitroChatList
      marker={data.at(-1)?.message_id}
      onResync={onResync}
      style={style}
      update={window.update}
    />
  );
}
