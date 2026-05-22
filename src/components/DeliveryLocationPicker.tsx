import { useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { supabase } from "@/integrations/supabase/client";
import {
  colisTypeLabel,
  detectColisType,
  getDeliveryTariffSuggestions,
  getTariffFeeForColis,
  haversineKm,
  matchDeliveryTariff,
  normalizeTariffText,
  buildFreeformTariff,
  findNearestOfficialTariff,
  WAREHOUSE,
  WHATSAPP_QUOTE_LINK,
  type CartItemLike,
  type ColisType,
  type DeliveryTariffLike,
} from "@/utils/deliveryFees";
import {
  classifyLocality,
  searchLocalities,
  type CILocality,
} from "@/data/ivoryCoastLocalities";

const BRAND_BLUE = "#3a6a8f";
const BRAND_YELLOW = "#FFD700";

// Custom icons (red for client, blue for warehouse)
const clientIcon = new L.Icon({
  iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png",
  iconRetinaUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});
const warehouseIcon = new L.Icon({
  iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-blue.png",
  iconRetinaUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

function Recenter({ center }: { center: [number, number] | null }) {
  const map = useMap();
  useEffect(() => {
    if (center) map.setView(center, 13, { animate: true });
  }, [center, map]);
  return null;
}

interface NominatimResult {
  display_name: string;
  lat: string;
  lon: string;
}

interface Suggestion {
  label: string;
  source: "db" | "osm" | "ci";
  lat?: number;
  lng?: number;
  tariff?: DeliveryTariffLike | null;
  display_name?: string;
  /** Sous-titre affiché en gris (ex. "Cocody — Abidjan", "Daloa — Daloa (Daloa)") */
  hint?: string;
  /** Indique si la zone est éligible livraison ou expédition. */
  flow?: "livraison" | "expedition";
  locality?: CILocality;
}

const normalize = (v: string) =>
  v.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

interface Props {
  cartItems: CartItemLike[];
  officialFee?: number | null;
  officialZone?: string;
  onDeliveryCalculated: (
    fee: number,
    address: string,
    distanceKm: number,
    colisType: ColisType,
    zone: string,
  ) => void;
  onZoneSelected?: (tariff: DeliveryTariffLike, label: string) => void;
}

export default function DeliveryLocationPicker({ cartItems, officialFee, officialZone, onDeliveryCalculated, onZoneSelected }: Props) {
  const detected = useMemo(() => detectColisType(cartItems), [cartItems]);
  const [colisType, setColisType] = useState<ColisType>(detected);
  useEffect(() => setColisType(detected), [detected]);

  const [position, setPosition] = useState<[number, number] | null>(null);
  const [address, setAddress] = useState("");
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [tariffs, setTariffs] = useState<DeliveryTariffLike[]>([]);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [selectedTariff, setSelectedTariff] = useState<DeliveryTariffLike | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Load tariffs once
  useEffect(() => {
    let cancelled = false;
    (supabase.from("delivery_fees" as any) as any)
      .select("id, zone_name, city, commune, administrative_region, location_type, search_terms, small_parcel_fee, large_parcel_fee, very_large_parcel_fee")
      .then(({ data }: { data: DeliveryTariffLike[] | null }) => {
        if (!cancelled) setTariffs(data ?? []);
      });
    return () => { cancelled = true; };
  }, []);

  const distanceKm = position
    ? Math.round(haversineKm(position[0], position[1], WAREHOUSE.lat, WAREHOUSE.lng) * 10) / 10
    : 0;

  // Resolve the tariff from selection first, fallback to matching the address text
  const activeTariff = useMemo(() => {
    if (selectedTariff) return selectedTariff;
    const q = search.trim() || address;
    if (!q || tariffs.length === 0) return null;
    return matchDeliveryTariff(q, tariffs);
  }, [selectedTariff, search, address, tariffs]);

  const computedFee = activeTariff ? getTariffFeeForColis(activeTariff, colisType) : null;
  const zoneLabel = activeTariff?.zone_name || "";
  const deliverable = computedFee != null;
  const lastSyncedTariffKey = useRef("");

  // Classification CI : la saisie correspond-elle à une livraison
  // (Abidjan/Bingerville/Grand-Bassam) ou à une expédition intérieur ?
  const ciClassification = useMemo(
    () => classifyLocality(search.trim() || address),
    [search, address],
  );

  useEffect(() => {
    if (!activeTariff) return;
    const key = `${activeTariff.id || activeTariff.zone_name}|${colisType}`;
    if (lastSyncedTariffKey.current === key) return;
    lastSyncedTariffKey.current = key;
    onZoneSelected?.(activeTariff, [activeTariff.zone_name, activeTariff.commune].filter(Boolean).join(" — "));
  }, [activeTariff, colisType, onZoneSelected]);

  // Bubble up fee to parent on every relevant change (cart/colis/position).
  useEffect(() => {
    if (!activeTariff && !position) return;
    const fee = officialFee != null ? officialFee : computedFee ?? 0;
    const zone = officialZone || zoneLabel;
    const addr = address || search || (position ? `${position[0].toFixed(4)}, ${position[1].toFixed(4)}` : "");
    onDeliveryCalculated(fee, addr, distanceKm, colisType, zone);
  }, [position, activeTariff, computedFee, zoneLabel, address, search, distanceKm, colisType, officialFee, officialZone, onDeliveryCalculated]);

  const reverseGeocode = async (lat: number, lng: number) => {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&accept-language=fr`,
      );
      const data = await res.json();
      if (data?.display_name) {
        setAddress(data.display_name);
          // Le GPS peut fournir une commune approximative : on ne l'utilise pour
          // le tarif que si l'utilisateur n'a pas déjà saisi une zone officielle.
          const m = search.trim() ? matchDeliveryTariff(search, tariffs) : matchDeliveryTariff(data.display_name, tariffs);
        if (m) setSelectedTariff(m);
      }
    } catch { /* ignore */ }
  };

  const useGPS = () => {
    if (!navigator.geolocation) {
      return;
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setPosition([lat, lng]);
        reverseGeocode(lat, lng);
        setLoading(false);
      },
      () => {
        setLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  // Autocomplete: instant DB matches + debounced Nominatim suggestions
  useEffect(() => {
    const q = normalize(search);
    if (q.length < 1) {
      setSuggestions([]);
      return;
    }
    // 1) DB suggestions (instant)
    const dbTop = getDeliveryTariffSuggestions(search, tariffs, 12).map(({ row }) => ({
      label: [row.zone_name, row.commune].filter(Boolean).join(" — "),
      source: "db" as const,
      tariff: row,
    }));

    // Suggestions issues du dataset officiel CI (sous-préfectures, communes,
    // villages). Affiche la ville parente entre parenthèses pour aider
    // l'utilisateur à savoir où se trouve la zone.
    const ciTop: Suggestion[] = searchLocalities(search, 10).map((l) => ({
      label: l.name,
      source: "ci" as const,
      hint: l.deliveryCity
        ? `Livraison ${l.deliveryCity}`
        : `Expédition · ${l.subPrefecture} (${l.department.charAt(0)}${l.department.slice(1).toLowerCase()})`,
      flow: l.deliveryCity ? "livraison" : "expedition",
      locality: l,
    }));

    // Dédoublonne par label normalisé (priorité aux entrées DB tarifées).
    const merged: Suggestion[] = [...dbTop];
    const seen = new Set(merged.map((s) => normalizeTariffText(s.label)));
    for (const c of ciTop) {
      if (!seen.has(normalizeTariffText(c.label))) {
        merged.push(c);
        seen.add(normalizeTariffText(c.label));
      }
    }
    setSuggestions(merged);

    // 2) Nominatim suggestions (debounced) — appended, never used for pricing
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(search + ", Abidjan, Côte d'Ivoire")}&countrycodes=ci&format=json&limit=5&accept-language=fr`,
          { signal: ctrl.signal },
        );
        const data: NominatimResult[] = await res.json();
        const osm: Suggestion[] = (data || []).map((r) => ({
          label: r.display_name,
          source: "osm",
          lat: parseFloat(r.lat),
          lng: parseFloat(r.lon),
          display_name: r.display_name,
        }));
        setSuggestions((prev) => {
          // Keep DB first, append OSM that aren't duplicates of DB labels
          const existing = new Set(prev.map((p) => normalizeTariffText(p.label)));
          const merged = [...prev];
          for (const o of osm) {
            if (!existing.has(normalizeTariffText(o.label))) merged.push(o);
          }
          return merged.slice(0, 14);
        });
      } catch { /* ignore */ }
    }, 350);
    return () => { clearTimeout(timer); ctrl.abort(); };
  }, [search, tariffs]);

  const pickSuggestion = (sug: Suggestion) => {
    setSearch(sug.label);
    setShowSuggestions(false);
    if (sug.source === "osm" && sug.lat != null && sug.lng != null) {
      setPosition([sug.lat, sug.lng]);
      setAddress(sug.label);
      // La carte positionne le pin, mais le tarif reste prioritairement celui
      // de la zone officielle saisie/sélectionnée.
      const m = matchDeliveryTariff(search || sug.label, tariffs);
      setSelectedTariff(m);
      if (m) onZoneSelected?.(m, [m.zone_name, m.commune].filter(Boolean).join(" — "));
    } else if (sug.tariff) {
      setSelectedTariff(sug.tariff);
      setAddress(sug.label);
      onZoneSelected?.(sug.tariff, sug.label);
    } else if (sug.source === "ci" && sug.locality) {
      // Localité CI : essaie de trouver un tarif officiel correspondant,
      // sinon laisse la classification se charger d'afficher le bon flux.
      setAddress(sug.label);
      const m =
        matchDeliveryTariff(sug.locality.name, tariffs) ||
        (sug.locality.deliveryCity
          ? matchDeliveryTariff(sug.locality.deliveryCity, tariffs)
          : null);
      if (m) {
        setSelectedTariff(m);
        onZoneSelected?.(m, sug.label);
      } else {
        setSelectedTariff(null);
      }
    }
  };

  const validateBestOfficialZone = () => {
    const typed = search.trim();
    if (!typed) return;
    const best =
      suggestions.find((s) => s.source === "db" && s.tariff)?.tariff ||
      matchDeliveryTariff(typed, tariffs);
    if (best) {
      // On garde le texte saisi par l'utilisateur tel quel, mais on applique
      // le tarif officiel correspondant trouvé dans la base.
      pickSuggestion({ label: typed, source: "db", tariff: best });
      return;
    }
    // Aucune zone exacte trouvée : on affiche la zone saisie par
    // l'utilisateur et on applique le tarif de la zone officielle la plus
    // proche dans la base (par similarité de nom / commune).
    const nearest = findNearestOfficialTariff(typed, tariffs);
    if (nearest) {
      pickSuggestion({ label: typed, source: "db", tariff: nearest });
      return;
    }
    // Filet de sécurité ultime si la base est vide.
    const freeform = buildFreeformTariff(typed);
    pickSuggestion({ label: typed, source: "db", tariff: freeform });
  };

  const formatPrice = (n: number) => `${n.toLocaleString("fr-FR")} FCFA`;
  return (
    <div className="space-y-3 rounded-xl border border-gray-200 bg-white p-3 font-[Roboto,system-ui,sans-serif]">
      <p className="text-sm text-gray-700">
        Saisissez votre quartier ou commune — nous appliquons automatiquement le tarif officiel.
      </p>

      <button
        type="button"
        onClick={useGPS}
        disabled={loading}
        className="w-full rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-sm transition active:scale-[0.98] disabled:opacity-60"
        style={{ backgroundColor: BRAND_BLUE }}
      >
        {loading ? (
          <span className="inline-flex items-center gap-2">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
            Localisation en cours...
          </span>
        ) : (
          "📍 Utiliser ma position actuelle"
        )}
      </button>

      <div className="relative space-y-2">
        <input
          type="text"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setSelectedTariff(null); setShowSuggestions(true); }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              validateBestOfficialZone();
            }
          }}
          onFocus={() => setShowSuggestions(true)}
          onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
          placeholder="Tapez votre quartier (ex: Angré, Riviera, Yopougon Selmer…)"
          className="w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-[color:var(--bb-blue)]"
          style={{ ['--bb-blue' as any]: BRAND_BLUE }}
          autoComplete="off"
        />
        {showSuggestions && suggestions.length > 0 && (
          <ul className="absolute left-0 right-0 z-[1001] max-h-72 overflow-auto rounded-xl border border-gray-200 bg-white text-sm shadow-lg">
            {suggestions.map((s, i) => (
              <li
                key={`${s.source}-${i}-${s.label}`}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pickSuggestion(s)}
                className="cursor-pointer border-b border-gray-100 px-3 py-2 last:border-b-0 hover:bg-gray-50"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <span className="text-gray-900 block truncate">{s.label}</span>
                    {s.hint && (
                      <span className="text-[11px] text-gray-500 block truncate">{s.hint}</span>
                    )}
                  </div>
                  <span
                    className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold"
                    style={{
                      backgroundColor:
                        s.source === "db"
                          ? BRAND_YELLOW
                          : s.source === "ci"
                            ? (s.flow === "expedition" ? "#FEF3C7" : "#DCFCE7")
                            : "#E5F0F7",
                      color:
                        s.source === "db"
                          ? "#1a1a1a"
                          : s.source === "ci"
                            ? (s.flow === "expedition" ? "#92400E" : "#166534")
                            : BRAND_BLUE,
                    }}
                  >
                    {s.source === "db"
                      ? "Tarif officiel"
                      : s.source === "ci"
                        ? (s.flow === "expedition" ? "Expédition" : "Livraison")
                        : "Carte"}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {ciClassification.type !== "inconnu" && (
        <div
          className={`rounded-xl px-3 py-2 text-[12px] font-medium ${
            ciClassification.type === "livraison"
              ? "bg-green-50 text-green-800 border border-green-200"
              : "bg-amber-50 text-amber-800 border border-amber-200"
          }`}
        >
          {ciClassification.type === "livraison"
            ? `✅ Livraison à domicile disponible — ${ciClassification.label}`
            : `🚚 Expédition intérieur — ${ciClassification.label}. Choisissez "Expédition intérieur" en haut.`}
        </div>
      )}

      <div className="overflow-hidden rounded-xl">
        <MapContainer
          center={position ?? [5.345, -4.024]}
          zoom={position ? 12 : 11}
          style={{ height: 260, width: "100%" }}
          scrollWheelZoom={false}
        >
          <TileLayer
            attribution='&copy; OpenStreetMap'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Marker position={[WAREHOUSE.lat, WAREHOUSE.lng]} icon={warehouseIcon}>
            <Popup>🏪 Baby Booom - Koumassi</Popup>
          </Marker>
          {position && (
            <>
              <Marker position={position} icon={clientIcon}>
                <Popup>Votre position</Popup>
              </Marker>
              <Polyline positions={[position, [WAREHOUSE.lat, WAREHOUSE.lng]]} pathOptions={{ color: BRAND_BLUE, weight: 4 }} />
              <Recenter center={position} />
            </>
          )}
        </MapContainer>
      </div>

      <div className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2">
        <p className="text-xs font-semibold text-gray-600">Type de colis détecté automatiquement</p>
        <p className="mt-0.5 text-sm font-bold text-gray-900">{colisTypeLabel(detected)}</p>
      </div>

      {(activeTariff || position) && (
        <div className="rounded-xl bg-gray-50 p-3 text-sm">
          {position && (
            <div className="flex justify-between py-0.5">
              <span className="text-gray-600">Distance (info)</span>
              <span className="font-semibold">{distanceKm.toFixed(1)} km</span>
            </div>
          )}
          {zoneLabel && (
            <div className="flex justify-between py-0.5">
              <span className="text-gray-600">Zone de livraison</span>
              <span className="font-semibold text-right">{zoneLabel}</span>
            </div>
          )}

          {deliverable && computedFee != null ? (
            <>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-gray-600">Frais de livraison</span>
                <span className="text-xl font-bold" style={{ color: BRAND_BLUE }}>
                  {formatPrice(officialFee ?? computedFee)}
                </span>
              </div>
            </>
          ) : (
            <div className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
              Sélectionnez votre quartier dans la liste pour afficher le tarif.{" "}
              <a href={WHATSAPP_QUOTE_LINK} target="_blank" rel="noreferrer" className="font-semibold underline">
                Contactez-nous sur WhatsApp
              </a>{" "}
              en cas de doute.
            </div>
          )}
        </div>
      )}
    </div>
  );
}