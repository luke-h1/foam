export interface CacheImageOptions {
  signal?: AbortSignal;
  variant?: string;
}

export interface CachedImageFile {
  uri: string;
  name: string;
  size: number;
}
