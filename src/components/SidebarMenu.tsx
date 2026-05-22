import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useCategories } from "@/hooks/useProducts";
import { categories as fallbackCategories } from "@/data/categories";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  ChevronDown,
  ChevronRight,
  HelpCircle,
  Home,
  Info,
  Gift,
  Tag,
  Truck,
  MapPin,
  FileText,
  RotateCcw,
  Loader2,
  Navigation,
  RefreshCw,
} from "lucide-react";
import { getCategoryIcon } from "@/lib/category-icons";
import { FacebookIcon, InstagramIcon, TikTokIcon, WhatsAppIcon } from "@/lib/social-icons";

interface SidebarMenuProps {
  open: boolean;
  onClose: () => void;
}

const GPS_CACHE_KEY = "babybooom:gps-location";
const GPS_CACHE_MAX_AGE_MS = 30 * 60 * 1000; // 30 minutes

type GpsCache = { label: string; timestamp: number };

const readGpsCache = (): GpsCache | null => {
  try {
    const raw = localStorage.getItem(GPS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GpsCache;
    if (!parsed?.label || !parsed?.timestamp) return null;
    return parsed;
  } catch {
    return null;
  }
};

const writeGpsCache = (label: string) => {
  try {
    localStorage.setItem(
      GPS_CACHE_KEY,
      JSON.stringify({ label, timestamp: Date.now() })
    );
  } catch {
    /* ignore quota errors */
  }
};

const formatRelativeAge = (timestamp: number) => {
  const diff = Date.now() - timestamp;
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "à l'instant";
  if (minutes < 60) return `il y a ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `il y a ${hours} h`;
  const days = Math.floor(hours / 24);
  return `il y a ${days} j`;
};

const SidebarMenu = ({ open, onClose }: SidebarMenuProps) => {
  const navigate = useNavigate();
  const { data: dbCategories } = useCategories();
  const [expandedCat, setExpandedCat] = useState<string | null>(null);

  // Hydrate from cache so a previously stored location appears instantly.
  const initialCache = typeof window !== "undefined" ? readGpsCache() : null;
  const [gpsStatus, setGpsStatus] = useState<"idle" | "loading" | "success" | "error">(
    initialCache ? "success" : "idle"
  );
  const [gpsLocation, setGpsLocation] = useState<string | null>(initialCache?.label ?? null);
  const [gpsTimestamp, setGpsTimestamp] = useState<number | null>(
    initialCache?.timestamp ?? null
  );
  const [gpsError, setGpsError] = useState<string | null>(null);
  const autoTriedRef = useRef(false);

  const detectLocation = () => {
    if (!navigator.geolocation) {
      setGpsStatus("error");
      setGpsError("Géolocalisation non supportée");
      return;
    }
    setGpsStatus("loading");
    setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json&accept-language=fr`
          );
          const data = await res.json();
          const city =
            data.address?.city ||
            data.address?.town ||
            data.address?.village ||
            data.address?.suburb ||
            data.address?.county ||
            "";
          const country = data.address?.country || "";
          const label = [city, country].filter(Boolean).join(", ") || "Position détectée";
          setGpsLocation(label);
          setGpsTimestamp(Date.now());
          writeGpsCache(label);
          setGpsStatus("success");
        } catch {
          setGpsStatus("error");
          setGpsError("Impossible d'obtenir l'adresse");
        }
      },
      (err) => {
        setGpsStatus("error");
        setGpsError(
          err.code === err.PERMISSION_DENIED
            ? "Permission refusée"
            : "Position indisponible"
        );
      },
      { timeout: 8000, enableHighAccuracy: true }
    );
  };

  // Auto-detect on first menu open, but only if no fresh cache is available.
  useEffect(() => {
    if (!open || autoTriedRef.current) return;
    autoTriedRef.current = true;
    const cache = readGpsCache();
    const isFresh = cache && Date.now() - cache.timestamp < GPS_CACHE_MAX_AGE_MS;
    if (isFresh) {
      // Already showing the cached value — nothing to do.
      return;
    }
    detectLocation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const categories = dbCategories?.length
    ? dbCategories.map((c) => ({
        name: c.name,
        icon: c.icon || "",
        slug: c.slug,
        subcategories: (c as any).subcategories?.sort((a: any, b: any) => (a.sort_order ?? 0) - (b.sort_order ?? 0)) || [],
      }))
    : fallbackCategories.map((c) => ({
        name: c.name,
        icon: c.icon,
        slug: c.id,
        subcategories: c.subcategories.map((s) => ({ name: s.name, slug: s.id })),
      }));

  const go = (path: string) => {
    navigate(path);
    onClose();
  };

  const toggleCat = (slug: string) => {
    setExpandedCat((prev) => (prev === slug ? null : slug));
  };

  return (
    <Sheet open={open} onOpenChange={(v) => !v && onClose()}>
      <SheetContent side="left" className="w-[280px] p-0 flex flex-col bg-white">
        <SheetHeader className="px-4 py-4" style={{ backgroundColor: "#4a7fa5" }}>
          <SheetTitle className="text-white text-left text-base font-bold">
            Menu
          </SheetTitle>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto">
          <button
            onClick={() => go("/livraison")}
            className="flex items-center justify-between w-full px-4 py-4 hover:bg-slate-50 active:bg-slate-100 transition-colors border-b border-slate-200"
          >
            <span className="flex items-center gap-4">
              <Truck size={22} strokeWidth={1.75} className="text-slate-600 shrink-0" />
              <span className="text-[15px] font-semibold text-slate-800">Options de livraison</span>
            </span>
            <ChevronRight size={16} className="text-slate-400" />
          </button>
          <div className="px-4 py-4 border-b border-slate-200">
            <div className="flex items-start gap-4">
              {gpsStatus === "loading" ? (
                <Loader2 size={22} strokeWidth={1.75} className="text-slate-600 animate-spin shrink-0 mt-0.5" />
              ) : (
                <MapPin size={22} strokeWidth={1.75} className="text-slate-600 shrink-0 mt-0.5" />
              )}
              <div className="flex-1 min-w-0">
                {gpsStatus === "idle" && (
                  <button
                    type="button"
                    onClick={detectLocation}
                    className="text-[15px] font-semibold text-slate-800 hover:underline"
                  >
                    Détecter ma localisation
                  </button>
                )}

                {gpsStatus === "loading" && (
                  <p className="text-xs text-muted-foreground font-normal">
                    Localisation en cours…
                  </p>
                )}

                {/* Show last known location while loading too, so it doesn't disappear */}
                {gpsStatus === "loading" && gpsLocation && (
                  <p className="text-sm font-medium mt-0.5 line-clamp-2 opacity-70" style={{ color: "#4a7fa5" }}>
                    <span>{gpsLocation}</span>
                    {gpsTimestamp && (
                      <span className="block text-[10px] text-muted-foreground">
                        Dernière position — {formatRelativeAge(gpsTimestamp)}
                      </span>
                    )}
                  </p>
                )}

                {gpsStatus === "success" && gpsLocation && (
                  <>
                    <p className="text-sm font-medium line-clamp-2" style={{ color: "#4a7fa5" }}>
                      <span>{gpsLocation}</span>
                    </p>
                  </>
                )}

                {gpsStatus === "error" && (
                  <>
                    {/* Keep the last known position visible even after a failed retry */}
                    {gpsLocation && (
                      <p className="text-sm font-medium line-clamp-2" style={{ color: "#4a7fa5" }}>
                        <span>{gpsLocation}</span>
                        {gpsTimestamp && (
                          <span className="block text-[10px] text-muted-foreground">
                            Dernière position fiable — {formatRelativeAge(gpsTimestamp)}
                          </span>
                        )}
                      </p>
                    )}
                    <p className="text-xs text-destructive font-normal mt-0.5">
                      {gpsError || "Échec de la localisation"}
                    </p>
                    <button
                      type="button"
                      onClick={detectLocation}
                      className="mt-1 inline-flex items-center gap-1 rounded-full border border-[#B8860B] px-3 py-1 text-xs font-semibold text-[#B8860B] hover:bg-[#B8860B]/10 transition-colors"
                    >
                      <RefreshCw size={12} /> Réessayer
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Categories with expandable subcategories */}
          <div>
            {categories.map((cat) => {
              const isOpen = expandedCat === cat.slug;
              const hasSubs = cat.subcategories.length > 0;
              return (
                <div key={cat.slug}>
                  <button
                    onClick={() => hasSubs ? toggleCat(cat.slug) : go(`/categories?cat=${cat.slug}`)}
                    className="flex items-center justify-between w-full px-4 py-4 hover:bg-slate-50 active:bg-slate-100 transition-colors border-b border-slate-200"
                  >
                    <span className="flex items-center gap-4">
                      <span className="text-slate-600 shrink-0 [&_svg]:stroke-[1.75]">{getCategoryIcon(cat.icon, 22)}</span>
                      <span className="text-[15px] font-semibold text-slate-800">{cat.name}</span>
                    </span>
                    {hasSubs ? (
                      <ChevronDown
                        size={16}
                        className={`text-slate-400 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
                      />
                    ) : (
                      <ChevronRight size={16} className="text-slate-400" />
                    )}
                  </button>
                  {/* Subcategories */}
                  {hasSubs && isOpen && (
                    <div className="bg-slate-50 border-b border-slate-200">
                      <button
                        onClick={() => go(`/categories?cat=${cat.slug}`)}
                        className="flex items-center w-full pl-14 pr-4 py-3 hover:bg-slate-100 transition-colors text-[14px] font-semibold text-slate-700"
                      >
                        Tout voir
                      </button>
                      {cat.subcategories.map((sub: any) => (
                        <button
                          key={sub.slug}
                          onClick={(e) => {
                            e.stopPropagation();
                            go(`/categories?cat=${cat.slug}&sub=${sub.slug}`);
                          }}
                          className="flex items-center justify-between w-full pl-14 pr-4 py-3 hover:bg-slate-100 active:bg-slate-200 transition-colors text-[14px] text-slate-700"
                        >
                          <span>{sub.name}</span>
                          <ChevronRight size={16} className="text-slate-400" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Help */}
          <div>
            <button onClick={() => go("/marques")} className="flex items-center justify-between w-full px-4 py-4 hover:bg-slate-50 active:bg-slate-100 transition-colors border-b border-slate-200">
              <span className="flex items-center gap-4">
                <Tag size={22} strokeWidth={1.75} className="text-slate-600 shrink-0" />
                <span className="text-[15px] font-semibold text-slate-800">Marques</span>
              </span>
              <ChevronRight size={16} className="text-slate-400" />
            </button>
            <button onClick={() => go("/aide")} className="flex items-center justify-between w-full px-4 py-4 hover:bg-slate-50 active:bg-slate-100 transition-colors border-b border-slate-200">
              <span className="flex items-center gap-4">
                <HelpCircle size={22} strokeWidth={1.75} className="text-slate-600 shrink-0" />
                <span className="text-[15px] font-semibold text-slate-800">Aide & FAQ</span>
              </span>
              <ChevronRight size={16} className="text-slate-400" />
            </button>
            <button onClick={() => go("/retours")} className="flex items-center justify-between w-full px-4 py-4 hover:bg-slate-50 active:bg-slate-100 transition-colors border-b border-slate-200">
              <span className="flex items-center gap-4">
                <RotateCcw size={22} strokeWidth={1.75} className="text-slate-600 shrink-0" />
                <span className="text-[15px] font-semibold text-slate-800">Remboursement & retours</span>
              </span>
              <ChevronRight size={16} className="text-slate-400" />
            </button>
            <button onClick={() => go("/a-propos")} className="flex items-center justify-between w-full px-4 py-4 hover:bg-slate-50 active:bg-slate-100 transition-colors border-b border-slate-200">
              <span className="flex items-center gap-4">
                <Info size={22} strokeWidth={1.75} className="text-slate-600 shrink-0" />
                <span className="text-[15px] font-semibold text-slate-800">À propos</span>
              </span>
              <ChevronRight size={16} className="text-slate-400" />
            </button>
          </div>
        </div>

        {/* Social icons */}
        <div className="border-t border-slate-200 px-4 py-4 bg-white">
          <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-3">Suivez-nous</p>
          <div className="flex items-center gap-4">
            <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 hover:bg-slate-200 transition-colors">
              <FacebookIcon size={16} />
            </a>
            <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 hover:bg-slate-200 transition-colors">
              <InstagramIcon size={16} />
            </a>
            <a href="https://tiktok.com" target="_blank" rel="noopener noreferrer" className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 hover:bg-slate-200 transition-colors">
              <TikTokIcon size={16} />
            </a>
            <a href="https://wa.me/221770000000" target="_blank" rel="noopener noreferrer" className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 hover:bg-slate-200 transition-colors">
              <WhatsAppIcon size={16} />
            </a>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default SidebarMenu;
