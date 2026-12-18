import type { ProductListResponse } from './types';

export function hasCatalogDataError(list: ProductListResponse | null): boolean {
  return list === null || list.serviceUnavailable === true;
}
