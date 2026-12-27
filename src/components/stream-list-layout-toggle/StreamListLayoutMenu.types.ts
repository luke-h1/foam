import type { StreamListLayoutKey } from '@app/store/preference-store';

export interface StreamListLayoutMenuProps {
  preference: StreamListLayoutKey;
  hidden?: boolean;
}
