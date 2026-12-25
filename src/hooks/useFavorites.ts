import { useCallback, useSyncExternalStore } from 'react';
import {
  getFavoriteIds,
  getServerFavoriteIds,
  subscribeFavorites,
  toggleFavorite,
  setFavoriteIds,
} from '../utils/indexedDB';

/**
 * Live favorites list shared by every widget (cards, directory, dashboard,
 * floating panels). Updates in the same tab and across tabs.
 */
export function useFavorites() {
  const favoriteIds = useSyncExternalStore(subscribeFavorites, getFavoriteIds, getServerFavoriteIds);
  const isFavorite = useCallback((id: string) => favoriteIds.includes(id), [favoriteIds]);
  return { favoriteIds, isFavorite, toggleFavorite, setFavoriteIds };
}

/** Boolean-only subscription so a card re-renders only when its own state flips. */
export function useIsFavorite(id: string): boolean {
  return useSyncExternalStore(
    subscribeFavorites,
    () => getFavoriteIds().includes(id),
    () => false,
  );
}
