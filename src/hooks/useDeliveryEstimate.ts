/**
 * Shared delivery estimate hook.
 * Uses a module-level promise so geolocation + reverse-geocode
 * runs AT MOST once per page load, no matter how many ProductCards mount.
 */

let cachedEstimate: string | null = null;
let fetchPromise: Promise<string | null> | null = null;
let resolved = false;

const ELIGIBLE_CITIES = ["abidjan", "grand-bassam", "bingerville"];

function fetchEstimateOnce(): Promise<string | null> {
  if (fetchPromise) return fetchPromise;

  fetchPromise = new Promise<string | null>((resolve) => {
    if (!navigator.geolocation) {
      resolved = true;
      resolve(null);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 5000);

          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json&accept-language=fr`,
            { signal: controller.signal }
          );
          clearTimeout(timeout);

          if (!res.ok) {
            resolved = true;
            resolve(null);
            return;
          }

          const data = await res.json();
          const city = (
            data.address?.city ||
            data.address?.town ||
            data.address?.village ||
            ""
          ).toLowerCase();

          if (ELIGIBLE_CITIES.some((c) => city.includes(c))) {
            const tomorrow = new Date();
            tomorrow.setDate(tomorrow.getDate() + 1);
            const formatted = tomorrow.toLocaleDateString("fr-FR", {
              day: "numeric",
              month: "long",
            });
            cachedEstimate = `Recevez votre colis le ${formatted}`;
          }
        } catch {
          // Network error / abort — give up silently
        }
        resolved = true;
        resolve(cachedEstimate);
      },
      () => {
        // User denied geolocation
        resolved = true;
        resolve(null);
      },
      { timeout: 5000 }
    );
  });

  return fetchPromise;
}

import { useState, useEffect } from "react";

export const useDeliveryEstimate = () => {
  const [estimate, setEstimate] = useState<string | null>(cachedEstimate);

  useEffect(() => {
    if (resolved) {
      setEstimate(cachedEstimate);
      return;
    }
    fetchEstimateOnce().then((val) => setEstimate(val));
  }, []);

  return estimate;
};
