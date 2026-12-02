import { getHostComponent } from 'react-native-nitro-modules';

import NitroChatListViewConfig from '../nitrogen/generated/shared/json/NitroChatListViewConfig.json';
import type {
  NitroChatListMethods,
  NitroChatListProps,
} from './NitroChatList.nitro';

export type {
  NitroChatBodyStyle,
  NitroChatListUpdate,
  NitroChatMeta,
  NitroChatRow,
  NitroChatSurface,
  NitroChatToken,
  NitroChatTokenKind,
} from './NitroChatList.nitro';

/**
 * A UICollectionView of chat rows drawn as attributed text. Props cross the
 * bridge through Nitro's prop parsing, not Fabric's.
 */
export const NitroChatList = getHostComponent<
  NitroChatListProps,
  NitroChatListMethods
>('NitroChatListView', () => NitroChatListViewConfig);
