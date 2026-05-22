import { useEffect, useRef, ReactNode } from "react";
import { useCategories } from "@/hooks/useProducts";
import { Baby, Droplets, Moon, Puzzle, Car, Shield, Shirt, ShoppingBag, Pill, Gift } from "lucide-react";

const categoryIcons: Record<string, (size: number) => ReactNode> = {
  "alimentation-et-repas": (s) => <Baby size={s} />,
  "bain-et-toilettes": (s) => <Droplets size={s} />,
  "sommeil-et-chambre": (s) => <Moon size={s} />,
  "jeux-et-eveil": (s) => <Puzzle size={s} />,
  "promenade-et-deplacement": (s) => <Car size={s} />,
  "securite-bebe": (s) => <Shield size={s} />,
  "vetements-et-chaussures": (s) => <Shirt size={s} />,
  "sacs-et-accessoires": (s) => <ShoppingBag size={s} />,
  "sante-et-bien-etre": (s) => <Pill size={s} />,
  "fetes-et-cadeaux": (s) => <Gift size={s} />,
};

const defaultIcon = (s: number) => <Baby size={s} />;

const DesktopCategoryMarquee = ({ onCategoryClick }: { onCategoryClick?: (slug: string) => void }) => {
  const { data: categories } = useCategories();
  const scrollRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number>();

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    let speed = 0.5;
    const animate = () => {
      if (el.scrollLeft >= el.scrollWidth / 2) {
        el.scrollLeft = 0;
      }
      el.scrollLeft += speed;
      animRef.current = requestAnimationFrame(animate);
    };
    animRef.current = requestAnimationFrame(animate);

    const pause = () => { speed = 0; };
    const resume = () => { speed = 0.5; };
    el.addEventListener("mouseenter", pause);
    el.addEventListener("mouseleave", resume);

    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
      el.removeEventListener("mouseenter", pause);
      el.removeEventListener("mouseleave", resume);
    };
  }, [categories]);

  if (!categories?.length) return null;

  const items = [...categories, ...categories];

  return (
    <div className="hidden lg:block border-b border-border bg-card">
      <div
        ref={scrollRef}
        className="flex gap-4 overflow-x-hidden py-3 px-4"
      >
        {items.map((cat, i) => {
          const iconFn = categoryIcons[cat.slug] || defaultIcon;
          return (
            <button
              key={`${cat.id}-${i}`}
              onClick={() => onCategoryClick?.(cat.slug)}
              className="shrink-0 flex flex-col items-center gap-1.5 px-4 py-2 rounded-xl bg-card border border-border hover:bg-[#dcfce7] transition-colors group min-w-[90px]"
            >
              <span className="text-muted-foreground group-hover:text-foreground group-hover:animate-bounce transition-all">
                {iconFn(28)}
              </span>
              <span className="text-[12px] font-medium text-foreground text-center leading-tight line-clamp-2">
                {cat.name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default DesktopCategoryMarquee;
