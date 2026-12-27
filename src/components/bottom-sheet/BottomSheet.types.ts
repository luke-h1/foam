import type { PropsWithChildren, Ref } from 'react';

import type { BottomSheetHandle } from './util/bottomSheetHandle';

export type SnapPoint = { fraction: number } | { height: number } | 'full';

export interface BottomSheetProps extends PropsWithChildren {
  backgroundColor?: string;
  enableFixedSnapPoints?: boolean;
  isPresented: boolean;
  onDismiss: () => void;
  ref?: Ref<BottomSheetHandle>;
  showDragIndicator?: boolean;
  snapPoints?: SnapPoint[];
  testID?: string;
}
