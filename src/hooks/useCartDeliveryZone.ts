import { useEffect, useState, useCallback } from "react";
import { deliveryFees, type DeliveryFeeRow, getAllCommunes, getQuartiersByCommune } from "@/data/deliveryFees";

const STORAGE_KEY = "cart_delivery_zone_v1";

export interface StoredZone {
  commune: string;
  quartier: string;
}

const readStored = (): StoredZone | null => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.commune === "string" && typeof parsed.quartier === "string") {
      return parsed;
    }
  } catch {
    /* ignore */
  }
  return null;
};

/**
 * Shared hook for the cart's delivery-zone selector.
 * Stores the choice in localStorage so the checkout can prefill it.
 * Listens to cross-tab updates via the storage event.
 */
export const useCartDeliveryZone = () => {
  const [zone, setZoneState] = useState<StoredZone | null>(() => readStored());

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) setZoneState(readStored());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const setZone = useCallback((next: StoredZone | null) => {
    if (next) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
    setZoneState(next);
  }, []);

  const matchedFee: DeliveryFeeRow | null = zone
    ? deliveryFees.find(
        (f) => f.commune === zone.commune && f.quartier === zone.quartier
      ) || null
    : null;

  return {
    zone,
    setZone,
    matchedFee,
    communes: getAllCommunes(),
    getQuartiersByCommune,
  };
};