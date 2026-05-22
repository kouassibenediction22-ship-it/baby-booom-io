import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

const SESSION_KEY = "bb_visit_session_id";
const LAST_TRACKED_KEY = "bb_visit_last_tracked_date";

const getSessionId = (): string => {
  let id = localStorage.getItem(SESSION_KEY);
  if (!id) {
    id = (crypto?.randomUUID?.() ?? `s-${Date.now()}-${Math.random().toString(36).slice(2)}`);
    localStorage.setItem(SESSION_KEY, id);
  }
  return id;
};

/**
 * Tracks one site visit per session per day.
 * Skips admin routes to avoid inflating numbers.
 */
export const useVisitTracker = () => {
  const location = useLocation();

  useEffect(() => {
    if (location.pathname.startsWith("/admin")) return;

    const today = new Date().toISOString().split("T")[0];
    const lastTracked = localStorage.getItem(LAST_TRACKED_KEY);
    if (lastTracked === today) return;

    const sessionId = getSessionId();

    (async () => {
      try {
        // Mode invité-only : pas de lookup auth côté client public.
        // The unique (session_id, visit_date) index protects against duplicates.
        await (supabase as any).from("site_visits").insert({
          session_id: sessionId,
          user_id: null,
          visit_date: today,
          path: location.pathname,
          user_agent: typeof navigator !== "undefined" ? navigator.userAgent.slice(0, 250) : null,
        });
        localStorage.setItem(LAST_TRACKED_KEY, today);
      } catch {
        // silent — analytics must never break the UI
      }
    })();
  }, [location.pathname]);
};
