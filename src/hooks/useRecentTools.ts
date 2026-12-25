import { useSyncExternalStore } from 'react';
import {
  getRecentTools,
  getServerRecentTools,
  subscribeRecentTools,
  setRecentTools,
  clearRecentlyUsedToolsFromDB,
} from '../utils/indexedDB';

/** Live recently-used tools list (newest first), synced across tabs. */
export function useRecentTools() {
  const recentTools = useSyncExternalStore(subscribeRecentTools, getRecentTools, getServerRecentTools);
  return { recentTools, setRecentTools, clearRecentTools: clearRecentlyUsedToolsFromDB };
}
