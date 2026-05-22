import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

/**
 * Guest-mode favorites: stored in localStorage, synced across tabs and components
 * via three complementary channels:
 *   1. A custom in-tab 'favorites-changed' event (same tab, all hooks)
 *   2. The native 'storage' event (other tabs in the same browser)
 *   3. A BroadcastChannel (more reliable cross-tab signal, when available)
 * This guarantees zero drift between tabs and components.
 */
const STORAGE_KEY = "guest_favorites_v1";
const EVENT_NAME = "favorites-changed";
const CHANNEL_NAME = "bb-favorites-channel";

const readStored = (): Set<string> => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
};

const setsEqual = (a: Set<string>, b: Set<string>) => {
  if (a.size !== b.size) return false;
  for (const v of a) if (!b.has(v)) return false;
  return true;
};

const writeStored = (set: Set<string>) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(set)));
  } catch {
    /* ignore quota errors */
  }
  window.dispatchEvent(new Event(EVENT_NAME));
  // Cross-tab broadcast (fire-and-forget; falls back silently if unsupported).
  try {
    if (typeof BroadcastChannel !== "undefined") {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      ch.postMessage({ type: "favorites-changed" });
      ch.close();
    }
  } catch {
    /* ignore */
  }
};

export const useFavoriteIds = () => {
  const [favSet, setFavSet] = useState<Set<string>>(() =>
    typeof window !== "undefined" ? readStored() : new Set()
  );
  const channelRef = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    // Skip state updates when content is identical to avoid re-render storms
    // (e.g. when many components write at once or BroadcastChannel echoes).
    const refresh = () =>
      setFavSet((prev) => {
        const next = readStored();
        return setsEqual(prev, next) ? prev : next;
      });

    window.addEventListener(EVENT_NAME, refresh);
    window.addEventListener("storage", refresh);

    // BroadcastChannel — most reliable cross-tab transport when available.
    let channel: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== "undefined") {
        channel = new BroadcastChannel(CHANNEL_NAME);
        channel.onmessage = refresh;
        channelRef.current = channel;
      }
    } catch {
      /* ignore */
    }

    // Re-sync when the tab regains focus, in case any event was missed
    // (e.g. background tab in some browsers throttles 'storage').
    const onVisibility = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.removeEventListener(EVENT_NAME, refresh);
      window.removeEventListener("storage", refresh);
      document.removeEventListener("visibilitychange", onVisibility);
      if (channel) {
        channel.onmessage = null;
        try { channel.close(); } catch { /* ignore */ }
      }
      channelRef.current = null;
    };
  }, []);

  const isFavorite = useCallback(
    (productId: string) => favSet.has(productId),
    [favSet]
  );

  const favoritesCount = favSet.size;

  const toggleFavorite = useCallback(
    async (productId: string) => {
      const next = new Set(readStored());
      if (next.has(productId)) {
        next.delete(productId);
        writeStored(next);
        toast.success("Retiré des favoris");
      } else {
        next.add(productId);
        writeStored(next);
        toast.success("Ajouté aux favoris");
      }
      // Local optimistic state — events will reconcile across other hooks/tabs.
      setFavSet(next);
    },
    []
  );

  return { isFavorite, toggleFavorite, favoritesCount };
};