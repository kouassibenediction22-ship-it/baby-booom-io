/**
 * Tarification de livraison Baby Booom — Grand Abidjan uniquement.
 * Géo-zones spéciales détectées par coordonnées GPS (Haversine).
 */

export type ColisType = "petit" | "gros" | "tres_gros";
import { fuzzyDistance } from "./fuzzyMatch";

export interface CartItemLike {
  product?: { parcel_size?: string | null } | null;
  parcel_size?: string | null;
  colisType?: string | null;
  quantity?: number;
}

export interface DeliveryTariffLike {
  id?: string;
  zone_name: string;
  city?: string | null;
  commune?: string | null;
  administrative_region?: string | null;
  location_type?: string | null;
  search_terms?: string | null;
  small_parcel_fee: number;
  large_parcel_fee: number;
  very_large_parcel_fee?: number | null;
}

export interface DeliveryTariffSuggestion {
  row: DeliveryTariffLike;
  score: number;
}

export interface DeliveryResult {
  fee: number | null;
  zone: string;
  message?: string;
  deliverable: boolean;
}

const normalizeSize = (value?: string | null) =>
  (value || "")
    .toString()
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\s-]+/g, "_");

export const colisTypeLabel = (colisType: ColisType) =>
  colisType === "tres_gros"
    ? "Très gros colis"
    : colisType === "gros"
      ? "Gros colis"
      : "Petit colis";

export const getTariffFeeForColis = (tariff: DeliveryTariffLike, colisType: ColisType) => {
  if (colisType === "tres_gros") {
    return tariff.very_large_parcel_fee ?? Math.max(tariff.large_parcel_fee + 500, tariff.large_parcel_fee);
  }
  if (colisType === "gros") return tariff.large_parcel_fee;
  return tariff.small_parcel_fee;
};

export const normalizeTariffText = (value?: string | null) =>
  (value || "")
    .toString()
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const STOP_WORDS = new Set(["abidjan", "cote", "ivoire", "ci", "commune", "quartier", "zone"]);

const tokenizeSearch = (value?: string | null) =>
  normalizeTariffText(value)
    .split(" ")
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token));

const tariffPriority = (row: DeliveryTariffLike) => {
  if (row.location_type === "quartier") return 35;
  if (row.location_type === "region_administrative") return 25;
  if (row.location_type === "rue") return 15;
  if (row.location_type === "commune") return -20;
  return 0;
};

const scoreDeliveryTariff = (input: string, row: DeliveryTariffLike) => {
  const q = normalizeTariffText(input);
  if (!q) return 0;

  const queryTokens = tokenizeSearch(q);
  const zone = normalizeTariffText(row.zone_name);
  const commune = normalizeTariffText(row.commune);
  const region = normalizeTariffText(row.administrative_region);
  const city = normalizeTariffText(row.city);
  const terms = normalizeTariffText(row.search_terms);
  const combined = [zone, commune, region, city, terms].filter(Boolean).join(" ");
  const zoneTokens = tokenizeSearch(zone);
  const termTokens = tokenizeSearch(terms);
  let best = 0;

  if (zone === q) best = Math.max(best, 1000);
  if (q.length >= 3 && zone.startsWith(q)) best = Math.max(best, 920 + Math.min(40, zoneTokens.length * 4));
  if (zone.length >= 3 && q.startsWith(zone)) {
    best = Math.max(best, zoneTokens.length <= 1 ? 760 : 880);
  }
  if (terms === q) best = Math.max(best, 860);
  if (q.length >= 3 && terms.includes(q)) best = Math.max(best, 800);
  if (q.length >= 3 && combined.includes(q)) best = Math.max(best, 700);

  const exactZoneHits = queryTokens.filter((token) => zoneTokens.includes(token)).length;
  const exactTermHits = queryTokens.filter((token) => termTokens.includes(token)).length;
  if (exactZoneHits > 0) {
    const allTokensHit = exactZoneHits === queryTokens.length;
    best = Math.max(best, exactZoneHits * 170 + (allTokensHit ? 260 : 0));
  }
  if (exactTermHits > 0) {
    const allTokensHit = exactTermHits === queryTokens.length;
    best = Math.max(best, exactTermHits * 110 + (allTokensHit ? 180 : 0));
  }

  if (commune === q) best = Math.max(best, 260);
  if (q.length >= 3 && commune.startsWith(q)) best = Math.max(best, 210);
  if (q.length >= 3 && (commune.includes(q) || region.includes(q))) best = Math.max(best, 140);

  // Fuzzy fallback — tolerate typos like "kenedy" vs "kennedy".
  if (best === 0 && q.length >= 3) {
    const zoneDist = fuzzyDistance(zone, q);
    if (zoneDist <= Math.max(1, Math.floor(Math.max(zone.length, q.length) * 0.34))) {
      best = Math.max(best, 520 - zoneDist * 40);
    }
    const termDist = terms ? fuzzyDistance(terms, q) : 999;
    if (termDist <= 2) best = Math.max(best, 460 - termDist * 40);
    const comboDist = fuzzyDistance(combined, q);
    if (comboDist <= 2) best = Math.max(best, 380 - comboDist * 40);
  }

  return best > 0 ? best + tariffPriority(row) : 0;
};

export const getDeliveryTariffSuggestions = (
  input: string,
  tariffs: DeliveryTariffLike[],
  limit = 18,
): DeliveryTariffSuggestion[] => {
  const seen = new Set<string>();
  return tariffs
    .map((row) => ({ row, score: scoreDeliveryTariff(input, row) }))
    .filter((item) => item.score >= 60)
    .sort((a, b) => b.score - a.score || a.row.zone_name.length - b.row.zone_name.length)
    .filter(({ row }) => {
      const key = `${normalizeTariffText(row.zone_name)}|${normalizeTariffText(row.commune)}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, limit);
};

export const matchDeliveryTariff = (input: string, tariffs: DeliveryTariffLike[]) => {
  return getDeliveryTariffSuggestions(input, tariffs, 1)[0]?.row ?? null;
};

/**
 * Repli "zone la plus proche" — quand aucune zone officielle ne matche le
 * texte saisi par l'utilisateur, on renvoie la zone officielle de la base
 * dont le nom (ou la commune/région) est lexicalement le plus proche, plutôt
 * que d'inventer un tarif libre. Cela garantit qu'on applique toujours un
 * tarif réellement défini par l'admin.
 */
export const findNearestOfficialTariff = (
  input: string,
  tariffs: DeliveryTariffLike[],
): DeliveryTariffLike | null => {
  const q = normalizeTariffText(input);
  if (!q || !tariffs?.length) return null;

  // 1) On tente d'abord le matcher classique (avec son scoring fuzzy).
  const direct = matchDeliveryTariff(input, tariffs);
  if (direct) return direct;

  // 2) Sinon, on cherche la zone dont le nom est le plus proche via
  //    fuzzyDistance, en privilégiant les quartiers puis les régions /
  //    communes. On ne renvoie jamais null si la base contient des tarifs.
  let best: { row: DeliveryTariffLike; score: number } | null = null;
  for (const row of tariffs) {
    const zone = normalizeTariffText(row.zone_name);
    const commune = normalizeTariffText(row.commune);
    const region = normalizeTariffText(row.administrative_region);
    const terms = normalizeTariffText(row.search_terms);
    const candidates = [zone, terms, commune, region].filter(Boolean);
    let dist = Infinity;
    for (const cand of candidates) {
      const d = fuzzyDistance(cand, q);
      if (d < dist) dist = d;
    }
    // Bonus négatif (= meilleur) selon la priorité du type de zone, pour
    // privilégier un quartier exact plutôt qu'une commune générique.
    const priorityBonus = -tariffPriority(row) / 100;
    const score = dist + priorityBonus;
    if (!best || score < best.score) best = { row, score };
  }
  return best?.row ?? null;
};

/**
 * Tarif "libre" — utilisé quand l'utilisateur valide une zone qui n'existe
 * pas dans la base. On applique le barème standard Abidjan pour ne jamais
 * laisser l'utilisateur bloqué sans prix.
 */
export const buildFreeformTariff = (label: string): DeliveryTariffLike => ({
  zone_name: label.trim() || "Zone personnalisée",
  commune: null,
  city: "Abidjan",
  location_type: "freeform",
  small_parcel_fee: 1500,
  large_parcel_fee: 2000,
  very_large_parcel_fee: 2500,
});

/** Entrepôt Baby Booom — Koumassi */
export const WAREHOUSE = { lat: 5.3364, lng: -3.9979 };

const WHATSAPP_LINK = "https://wa.me/2250700000000";

/** Distance Haversine en km */
export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Détecte le type de colis selon le contenu du panier */
export function detectColisType(cartItems: CartItemLike[]): ColisType {
  let hasTresGros = false;
  const grosUnits = (cartItems || []).reduce((n, item) => {
    const size = normalizeSize(
      item?.colisType ||
      item?.parcel_size ||
      item?.product?.parcel_size ||
      "",
    );
    if (["tres_gros", "tres_large", "very_large", "xl"].includes(size)) {
      hasTresGros = true;
      return n + Math.max(1, item?.quantity ?? 1);
    }
    const isGros = ["gros", "gros_colis", "large", "big", "heavy", "lourd"].includes(size);
    return n + (isGros ? Math.max(1, item?.quantity ?? 1) : 0);
  }, 0);

  if (hasTresGros || grosUnits >= 3) return "tres_gros";
  if (grosUnits >= 1) return "gros";
  return "petit";
}

/** Zone livrable: ≤ 60 km de Koumassi */
export function isInDeliveryZone(lat: number, lng: number): boolean {
  return haversineKm(lat, lng, WAREHOUSE.lat, WAREHOUSE.lng) <= 60;
}

export const ZONE_CENTERS = {
  // Rayons resserrés pour éviter les faux positifs (ex. Anyama ne doit
  // pas être détecté comme Songon ou Abobo Paris).
  bingerville: { lat: 5.3564, lng: -3.8864, radius: 5 },
  grandBassam: { lat: 5.2008, lng: -3.7377, radius: 5 },
  songon: { lat: 5.3800, lng: -4.1700, radius: 6 },
  aboboParis: { lat: 5.4700, lng: -4.0300, radius: 2.5 },
};

export const isZoneBingerville = (lat: number, lng: number) =>
  haversineKm(lat, lng, ZONE_CENTERS.bingerville.lat, ZONE_CENTERS.bingerville.lng) <= ZONE_CENTERS.bingerville.radius;

export const isZoneGrandBassam = (lat: number, lng: number) =>
  haversineKm(lat, lng, ZONE_CENTERS.grandBassam.lat, ZONE_CENTERS.grandBassam.lng) <= ZONE_CENTERS.grandBassam.radius;

export const isZoneSongon = (lat: number, lng: number) =>
  haversineKm(lat, lng, ZONE_CENTERS.songon.lat, ZONE_CENTERS.songon.lng) <= ZONE_CENTERS.songon.radius;

export const isZoneSongonProche = (lat: number, lng: number) =>
  haversineKm(lat, lng, ZONE_CENTERS.songon.lat, ZONE_CENTERS.songon.lng) <= 3;

export const isZoneAboboParis = (lat: number, lng: number) =>
  haversineKm(lat, lng, ZONE_CENTERS.aboboParis.lat, ZONE_CENTERS.aboboParis.lng) <= ZONE_CENTERS.aboboParis.radius;

/** Tarif standard Abidjan par tranche de distance */
function standardFee(distanceKm: number, colis: ColisType): number | null {
  const tiers: Array<{ max: number; petit: number; gros: number; tres_gros: number }> = [
    { max: 5,  petit: 1000, gros: 1500, tres_gros: 1500 },
    { max: 10, petit: 1000, gros: 1500, tres_gros: 1500 },
    { max: 15, petit: 1500, gros: 1500, tres_gros: 1500 },
    { max: 20, petit: 1500, gros: 2000, tres_gros: 2000 },
    { max: 30, petit: 2000, gros: 2000, tres_gros: 2500 },
    { max: 40, petit: 2500, gros: 3000, tres_gros: 3000 },
  ];
  for (const t of tiers) if (distanceKm <= t.max) return t[colis];
  return null; // > 40 km
}

/** Calcul principal des frais de livraison */
export function calculateDeliveryFee(
  distanceKm: number,
  colisType: ColisType,
  lat: number,
  lng: number,
): DeliveryResult {
  if (!isInDeliveryZone(lat, lng)) {
    return {
      fee: null,
      zone: "hors_zone",
      deliverable: false,
      message: `Désolé, nous ne livrons pas encore dans cette zone. Contactez-nous sur WhatsApp pour un devis. ${WHATSAPP_LINK}`,
    };
  }

  // Priorité : Songon → Abobo Paris → Bingerville → Grand-Bassam → standard
  if (isZoneSongon(lat, lng)) {
    const proche = isZoneSongonProche(lat, lng);
    const grid = proche
      ? { petit: 2500, gros: 3000, tres_gros: 3500 }
      : { petit: 3000, gros: 4000, tres_gros: 4500 };
    return {
      fee: grid[colisType],
      zone: proche ? "Songon (proche)" : "Songon (éloigné)",
      deliverable: true,
    };
  }

  if (isZoneAboboParis(lat, lng)) {
    const grid = { petit: 2500, gros: 2500, tres_gros: 3000 };
    return { fee: grid[colisType], zone: "Abobo Paris Villages", deliverable: true };
  }

  if (isZoneBingerville(lat, lng)) {
    const min = { petit: 2000, gros: 2500, tres_gros: 3000 }[colisType];
    const std = standardFee(distanceKm, colisType) ?? min;
    return { fee: Math.max(min, std), zone: "Bingerville", deliverable: true };
  }

  if (isZoneGrandBassam(lat, lng)) {
    const min = { petit: 2000, gros: 2500, tres_gros: 3000 }[colisType];
    const std = standardFee(distanceKm, colisType) ?? min;
    return { fee: Math.max(min, std), zone: "Grand-Bassam", deliverable: true };
  }

  const std = standardFee(distanceKm, colisType);
  if (std == null) {
    return {
      fee: null,
      zone: "Standard Abidjan (>40 km)",
      deliverable: false,
      message: `Distance supérieure à 40 km. Contactez-nous sur WhatsApp pour un devis. ${WHATSAPP_LINK}`,
    };
  }
  return { fee: std, zone: "Standard Abidjan", deliverable: true };
}

export const WHATSAPP_QUOTE_LINK = WHATSAPP_LINK;