import type { Ref } from 'react';

export interface TopScenesPagerHandle {
  setPage: (index: number) => void;
}

export interface TopScenesPagerProps {
  index: number;
  onIndexChange: (index: number) => void;
  ref?: Ref<TopScenesPagerHandle>;
}
