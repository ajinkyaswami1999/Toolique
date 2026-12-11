import { useEffect, useState } from 'react';

export type FestiveTheme = 'christmas' | 'none';

const STORAGE_KEY = 'festiveTheme';
const FESTIVE_EVENT = 'toolique_festive_toggle';

/** Returns true if the current month is December (0-indexed month 11). */
export function isDecemberMonth(date: Date = new Date()): boolean {
  return date.getMonth() === 11;
}

/** Reads the persisted festive theme, defaulting to Christmas in December. */
export function getInitialFestiveTheme(): FestiveTheme {
  if (typeof window === 'undefined') return 'none';
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'christmas' || saved === 'none') {
      return saved;
    }
    return isDecemberMonth() ? 'christmas' : 'none';
  } catch {
    return document.documentElement.classList.contains('christmas') ? 'christmas' : 'none';
  }
}

/** Applies the festive theme class to <html>, persists it, and notifies listeners. */
export function applyFestiveTheme(theme: FestiveTheme): void {
  if (typeof document !== 'undefined') {
    if (theme === 'christmas') {
      document.documentElement.classList.add('christmas');
    } else {
      document.documentElement.classList.remove('christmas');
    }
  }
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Ignore storage access errors in restricted environments
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<FestiveTheme>(FESTIVE_EVENT, { detail: theme }));
  }
}

/** React hook keeping components synchronized with the active Christmas theme toggle. */
export function useChristmasTheme(): {
  isChristmas: boolean;
  setChristmas: (enabled: boolean) => void;
  toggleChristmas: () => void;
} {
  const [theme, setTheme] = useState<FestiveTheme>(() => getInitialFestiveTheme());

  useEffect(() => {
    // Ensure DOM class stays synchronized on mount
    if (theme === 'christmas') {
      document.documentElement.classList.add('christmas');
    } else {
      document.documentElement.classList.remove('christmas');
    }

    const handleSync = (e: Event) => {
      const custom = e as CustomEvent<FestiveTheme>;
      if (custom.detail === 'christmas' || custom.detail === 'none') {
        setTheme(custom.detail);
      } else {
        setTheme(getInitialFestiveTheme());
      }
    };

    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        const next = getInitialFestiveTheme();
        setTheme(next);
        if (next === 'christmas') {
          document.documentElement.classList.add('christmas');
        } else {
          document.documentElement.classList.remove('christmas');
        }
      }
    };

    window.addEventListener(FESTIVE_EVENT, handleSync);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(FESTIVE_EVENT, handleSync);
      window.removeEventListener('storage', handleStorage);
    };
  }, [theme]);

  const setChristmas = (enabled: boolean) => {
    const next: FestiveTheme = enabled ? 'christmas' : 'none';
    setTheme(next);
    applyFestiveTheme(next);
  };

  const toggleChristmas = () => {
    setChristmas(theme !== 'christmas');
  };

  return {
    isChristmas: theme === 'christmas',
    setChristmas,
    toggleChristmas,
  };
}
