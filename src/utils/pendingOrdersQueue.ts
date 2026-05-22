import { supabase } from "@/integrations/supabase/client";

// Type d'une commande en attente de confirmation côté backend.
// Permet de rejouer l'insertion si une erreur temporaire (réseau, RLS, etc.)
// empêche la création initiale.
export interface PendingOrderPayload {
  id: string; // identifiant local (uuid simple)
  createdAt: number;
  attempts: number;
  lastError?: string;
  order: Record<string, unknown>;
  items: Array<Record<string, unknown>>;
  paymentProof?: Record<string, unknown> | null;
  whatsappText?: string | null;
}

const STORAGE_KEY = "pending_orders_queue_v1";
const MAX_ATTEMPTS = 6;

function loadQueue(): PendingOrderPayload[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveQueue(queue: PendingOrderPayload[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(queue));
  } catch {
    /* quota dépassé : on ignore silencieusement */
  }
}

function uid() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Tente d'envoyer une commande. En cas d'échec, la stocke localement
 * pour un retry automatique ultérieur. Retourne la commande créée si
 * succès immédiat, sinon null (la commande est dans la file).
 */
export async function submitOrderWithRetry(payload: Omit<PendingOrderPayload, "id" | "createdAt" | "attempts">) {
  try {
    const result = await sendOrder(payload);
    return { success: true as const, order: result };
  } catch (err) {
    const queued: PendingOrderPayload = {
      ...payload,
      id: uid(),
      createdAt: Date.now(),
      attempts: 1,
      lastError: err instanceof Error ? err.message : String(err),
    };
    const queue = loadQueue();
    queue.push(queued);
    saveQueue(queue);
    scheduleRetry();
    return { success: false as const, error: queued.lastError, queuedId: queued.id };
  }
}

async function sendOrder(payload: Pick<PendingOrderPayload, "order" | "items" | "paymentProof" | "whatsappText">) {
  const { data: order, error: orderError } = await supabase
    .from("orders")
    .insert(payload.order as never)
    .select("id, order_number, lookup_token")
    .single();
  if (orderError) throw orderError;

  const items = payload.items.map((it) => ({ ...it, order_id: (order as { id: string }).id }));
  const { error: itemsError } = await supabase.from("order_items").insert(items as never);
  if (itemsError) throw itemsError;

  if (payload.paymentProof) {
    await supabase.from("payment_proofs").insert({
      ...payload.paymentProof,
      order_number: (order as { order_number: string }).order_number,
    } as never);
  }

  return order as { id: string; order_number: string; lookup_token: string };
}

let retryTimer: ReturnType<typeof setTimeout> | null = null;
let retryInFlight = false;

export function scheduleRetry(delayMs = 8000) {
  if (retryTimer) return;
  retryTimer = setTimeout(() => {
    retryTimer = null;
    void flushPendingOrders();
  }, delayMs);
}

export async function flushPendingOrders() {
  if (retryInFlight) return;
  const queue = loadQueue();
  if (queue.length === 0) return;
  retryInFlight = true;
  const remaining: PendingOrderPayload[] = [];
  try {
    for (const item of queue) {
      try {
        const order = await sendOrder(item);
        // Notifier WhatsApp si possible (best-effort)
        if (item.whatsappText) {
          try {
            const url = `https://wa.me/2250777645389?text=${encodeURIComponent(item.whatsappText)}`;
            // ouverture silencieuse refusée par la plupart des navigateurs hors clic ;
            // on enregistre simplement le lien pour usage admin.
            console.info("[retry] commande renvoyée", order.order_number, url);
          } catch { /* ignore */ }
        }
      } catch (err) {
        item.attempts += 1;
        item.lastError = err instanceof Error ? err.message : String(err);
        if (item.attempts < MAX_ATTEMPTS) {
          remaining.push(item);
        } else {
          console.error("[retry] commande abandonnée après", item.attempts, "essais", item);
        }
      }
    }
  } finally {
    saveQueue(remaining);
    retryInFlight = false;
    if (remaining.length > 0) {
      // backoff exponentiel grossier
      const maxAttempts = Math.max(...remaining.map((r) => r.attempts));
      scheduleRetry(Math.min(60_000, 8000 * 2 ** (maxAttempts - 1)));
    }
  }
}

export function getPendingOrdersCount() {
  return loadQueue().length;
}

/** À appeler une seule fois au boot de l'app pour relancer les retries. */
export function initPendingOrdersQueue() {
  if (typeof window === "undefined") return;
  // Tentative immédiate puis sur reconnexion réseau
  void flushPendingOrders();
  window.addEventListener("online", () => { void flushPendingOrders(); });
}