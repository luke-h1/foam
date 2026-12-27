import type { StvUser, StvUserStyle } from '@app/types/seven-tv/users';

export interface SevenTvFile {
  name: string;
  static_name: string;
  width: number;
  height: number;
  frame_count: number;
  size: number;
  format: string;
}

export interface SevenTvHost {
  url: string;
  files: SevenTvFile[];
}

interface SevenTvEmoteOwner extends Omit<StvUser, 'avatar_url' | 'style'> {
  avatar_url?: string;
  style: StvUserStyle;
  roles?: string[];
}

export interface SevenTvEmote {
  id: string;
  name: string;
  flags: number;
  timestamp: number;
  actor_id: string;
  data: {
    id: string;
    name: string;
    flags: number;
    lifecycle: number;
    state: string[];
    listed: boolean;
    animated: boolean;
    tags?: string[];
    owner: SevenTvEmoteOwner;
    host: {
      url: string;
      files: SevenTvFile[];
    };
  };
}

export interface SevenTvEmotePreview {
  id: string;
  name: string;
  owner: {
    display_name: string;
    username: string;
  } | null;
}
