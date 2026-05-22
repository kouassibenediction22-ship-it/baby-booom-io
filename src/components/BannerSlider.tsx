import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, Baby, Shirt, Utensils, Puzzle, Bath, Moon, Armchair, Car, type LucideIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

import bannerCol1 from "@/assets/banner-col-1.jpg";
import bannerCol2 from "@/assets/banner-col-2.jpg";
import bannerCol3 from "@/assets/banner-col-3.jpg";
import bannerCol4 from "@/assets/banner-col-4.jpg";
import bannerCol5 from "@/assets/banner-col-5.jpg";
import bannerCol6 from "@/assets/banner-col-6.jpg";
import bannerCol7 from "@/assets/banner-col-7.jpg";
import bannerCol8 from "@/assets/banner-col-8.jpg";

/* ───────── Persistent failed-images cache (localStorage) ───────── */
const FAILED_IMAGES_KEY = "banner_failed_images_v1";

const readFailedImages = (): Set<string> => {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = localStorage.getItem(FAILED_IMAGES_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr) : new Set();
  } catch {
    return new Set();
  }
};

const markImageAsFailed = (src: string) => {
  if (typeof window === "undefined") return;
  try {
    const current = readFailedImages();
    if (current.has(src)) return;
    current.add(src);
    localStorage.setItem(FAILED_IMAGES_KEY, JSON.stringify([...current]));
  } catch {
    /* quota or disabled storage — silently ignore */
  }
};

/* ───────── Column banner data ───────── */
interface ColBanner {
  image: string;
  link: string;
  label: string;
  Icon: LucideIcon;
  gradient: string;
}

const bannerPages: ColBanner[][] = [
  [
    { image: bannerCol1, link: "/categories?cat=soins", label: "Couches & Soins", Icon: Baby, gradient: "from-orange-400 to-amber-500" },
    { image: bannerCol2, link: "/categories?cat=vetements", label: "Mode Bébé", Icon: Shirt, gradient: "from-pink-400 to-rose-500" },
    { image: bannerCol3, link: "/categories?cat=alimentation", label: "Repas & Biberons", Icon: Utensils, gradient: "from-emerald-400 to-green-500" },
    { image: bannerCol4, link: "/categories?cat=jeux", label: "Jouets & Éveil", Icon: Puzzle, gradient: "from-violet-400 to-purple-500" },
  ],
  [
    { image: bannerCol5, link: "/categories?cat=bain", label: "Bain & Toilette", Icon: Bath, gradient: "from-cyan-400 to-teal-500" },
    { image: bannerCol6, link: "/categories?cat=sommeil", label: "Sommeil & Chambre", Icon: Moon, gradient: "from-indigo-400 to-blue-500" },
    { image: bannerCol7, link: "/categories?cat=mobilier", label: "Mobilier & Rangement", Icon: Armchair, gradient: "from-amber-400 to-orange-500" },
    { image: bannerCol8, link: "/categories?cat=promenade", label: "Promenade", Icon: Car, gradient: "from-rose-400 to-pink-500" },
  ],
];

interface BannerSliderProps {
  zone?: "header" | "body";
}

/* ───────── Single column with skeleton + error fallback ───────── */
const BannerColumn = ({ col, eager, onClick }: { col: ColBanner; eager: boolean; onClick: () => void }) => {
  const { Icon, label, gradient, image } = col;
  // Initialize from localStorage so previously-failed images skip the network attempt
  const [status, setStatus] = useState<"loading" | "loaded" | "error">(() =>
    readFailedImages().has(image) ? "error" : "loading"
  );

  const loadingLabel = `Chargement de la bannière ${label}`;
  const errorLabel = `Bannière ${label} indisponible — image non chargée`;
  const successLabel = `Voir la catégorie ${label}`;

  return (
    <div
      className="relative overflow-hidden rounded-lg cursor-pointer group bg-muted"
      onClick={onClick}
      role="link"
      aria-label={
        status === "loading" ? loadingLabel : status === "error" ? errorLabel : successLabel
      }
      aria-busy={status === "loading"}
    >
      {/* Skeleton while loading */}
      {status === "loading" && (
        <Skeleton
          className="absolute inset-0 w-full h-full rounded-lg"
          role="status"
          aria-live="polite"
          aria-label={loadingLabel}
        />
      )}

      {/* Error fallback: gradient + icon + label */}
      {status === "error" && (
        <div
          className={`absolute inset-0 w-full h-full bg-gradient-to-br ${gradient} flex flex-col items-center justify-center gap-2 p-2 text-center`}
          role="img"
          aria-label={errorLabel}
        >
          <Icon size={36} strokeWidth={1.75} className="text-white drop-shadow-md" aria-hidden="true" />
          <span className="text-white text-[11px] font-bold uppercase tracking-wide leading-tight drop-shadow-md line-clamp-2">
            {label}
          </span>
        </div>
      )}

      {/* Image (hidden until loaded, removed on error) */}
      {status !== "error" && (
        <img
          src={image}
          alt={`Catégorie ${label} — accéder aux produits`}
          className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 ${
            status === "loaded" ? "opacity-100" : "opacity-0"
          }`}
          loading={eager ? "eager" : "lazy"}
          onLoad={() => setStatus("loaded")}
          onError={() => {
            markImageAsFailed(image);
            setStatus("error");
          }}
        />
      )}
    </div>
  );
};

const BannerSlider = ({ zone = "header" }: BannerSliderProps) => {
  const navigate = useNavigate();
  const [current, setCurrent] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval>>();
  const touchStartX = useRef(0);
  const touchEndX = useRef(0);
  const len = bannerPages.length;

  const resetTimer = useCallback(() => {
    clearInterval(timerRef.current);
    if (len > 1) {
      timerRef.current = setInterval(() => setCurrent((p) => (p + 1) % len), 5000);
    }
  }, [len]);

  useEffect(() => {
    resetTimer();
    return () => clearInterval(timerRef.current);
  }, [resetTimer]);

  const goTo = (i: number) => { setCurrent(i); resetTimer(); };
  const prev = () => goTo((current - 1 + len) % len);
  const next = () => goTo((current + 1) % len);

  const handleTouchStart = (e: React.TouchEvent) => { clearInterval(timerRef.current); touchStartX.current = e.touches[0].clientX; };
  const handleTouchMove = (e: React.TouchEvent) => { touchEndX.current = e.touches[0].clientX; };
  const handleTouchEnd = () => {
    const diff = touchStartX.current - touchEndX.current;
    if (Math.abs(diff) > 50) { diff > 0 ? next() : prev(); } else { resetTimer(); }
  };

  return (
    <div
      className="relative overflow-hidden rounded-xl mx-auto md:mx-0 md:w-auto banner-slider-container"
      onMouseEnter={() => clearInterval(timerRef.current)}
      onMouseLeave={resetTimer}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <div
        className="flex h-full transition-transform duration-500 ease-in-out"
        style={{ transform: `translateX(-${current * 100}%)` }}
      >
        {bannerPages.map((page, pageIdx) => (
          <div key={pageIdx} className="min-w-full h-full grid grid-cols-2 gap-1.5 p-0.5">
            {page.map((col, colIdx) => (
              <BannerColumn
                key={colIdx}
                col={col}
                eager={pageIdx === 0}
                onClick={() => navigate(col.link)}
              />
            ))}
          </div>
        ))}
      </div>

      {/* Navigation arrows */}
      {len > 1 && (
        <>
          <button onClick={prev} className="hidden md:flex absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/30 hover:bg-black/50 items-center justify-center text-white transition-colors">
            <ChevronLeft size={20} />
          </button>
          <button onClick={next} className="hidden md:flex absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/30 hover:bg-black/50 items-center justify-center text-white transition-colors">
            <ChevronRight size={20} />
          </button>
        </>
      )}

      {/* Dots */}
      {len > 1 && (
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5">
          {bannerPages.map((_, i) => (
            <button
              key={i}
              onClick={() => goTo(i)}
              className={`h-[6px] rounded-[3px] transition-all ${
                i === current ? "bg-white w-[18px]" : "bg-white/40 w-[6px]"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default BannerSlider;
