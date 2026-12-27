import type { PaintData } from '@app/types/seven-tv/cosmetics';

export interface PaintedUsernameWebViewProps {
  username: string;
  paint: PaintData;
  fallbackColor?: string;
  fontSize?: number;
  lineHeight?: number;
}
