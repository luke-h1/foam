import { useMemo } from 'react';

import {
  flattenInfiniteQueryPages,
  type PageWithData,
} from '@app/utils/pagination/flattenInfiniteQueryPages';

export function useFlattenedInfiniteQuery<TItem extends { id: string }>(
  pages: readonly (PageWithData<TItem> | undefined | null)[] | undefined,
): TItem[] {
  return useMemo(() => flattenInfiniteQueryPages(pages), [pages]);
}
