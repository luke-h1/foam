import type { ComposerOverflowAction } from '../util/composerOverflowActions';

export interface ComposerOverflowButtonProps {
  actions: ComposerOverflowAction[];
  busy?: boolean;
}
