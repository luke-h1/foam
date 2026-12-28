import type { Ref } from 'react';

import type { ChatComposerHandle } from './hooks/use-chat-composer-controller';

export interface ChatComposerProps {
  onChangeText?: (text: string) => void;
  onSubmit?: () => void;
  onFocusChange?: (isFocused: boolean) => void;
  onPressAdd?: () => void;
  onAttachImage?: () => void;
  onOpenSettings?: () => void;
  isUploadingImage?: boolean;
  initialText?: string;
  placeholder: string;
  canSend: boolean;
  reservedCharacters?: number;
  ref?: Ref<ChatComposerHandle>;
}
