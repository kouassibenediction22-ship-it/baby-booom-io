import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "bb_search_history";
const MAX_ITEMS = 10;

/**
 * Search history (guest mode). Capped at MAX_ITEMS (10), most recent first,
 * deduplicated (case-insensitive). Persists in localStorage and syncs across
 * tabs/components via the 'storage' event + a custom in-tab event.
 */
const readHistory = (): string[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((s) => typeof s === "string").slice(0, MAX_ITEMS);
  } catch {
    return [];
  }
};

const writeHistory = (items: string[]) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, MAX_ITEMS)));
    window.dispatchEvent(new CustomEvent("bb-search-history"));
  } catch {
    /* ignore quota / disabled storage */
  }
};

export const useSearchHistory = () => {
  const [history, setHistory] = useState<string[]>(() => readHistory());

  useEffect(() => {
    const sync = () => setHistory(readHistory());
    window.addEventListener("bb-search-history", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("bb-search-history", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const add = useCallback((raw: string) => {
    const term = raw.trim();
    if (term.length < 2) return;
    const current = readHistory();
    const next = [term, ...current.filter((s) => s.toLowerCase() !== term.toLowerCase())].slice(0, MAX_ITEMS);
    writeHistory(next);
    setHistory(next);
  }, []);

  const remove = useCallback((term: string) => {
    const next = readHistory().filter((s) => s.toLowerCase() !== term.toLowerCase());
    writeHistory(next);
    setHistory(next);
  }, []);

  const clear = useCallback(() => {
    writeHistory([]);
    setHistory([]);
  }, []);

  return { history, add, remove, clear };
};
