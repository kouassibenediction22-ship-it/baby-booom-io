import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Baby, ShoppingBag, Utensils, Puzzle, Shirt, Moon, Droplets, Armchair, ShieldCheck } from "lucide-react";
import { optimizeStorageImage } from "@/lib/utils";

interface Category {
  id: string;
  name: string;
  slug: string;
  icon?: string | null;
  image_url?: string | null;
  subcategories?: any[];
}

const categoryMeta: Record<string, { icon: React.ElementType; color: string; lightBg: string }> = {
  couches:      { icon: Baby,        color: "hsl(var(--star-rating))", lightBg: "#FFF7ED" },
  alimentation: { icon: Utensils,    color: "hsl(var(--success))",     lightBg: "#F0FDF4" },
  "jeux":       { icon: Puzzle,      color: "#A855F7",                 lightBg: "#FAF5FF" },
  vetements:    { icon: Shirt,       color: "#EC4899",                 lightBg: "#FDF2F8" },
  sommeil:      { icon: Moon,        color: "#6366F1",                 lightBg: "#EEF2FF" },
  hygiene:      { icon: Droplets,    color: "#06B6D4",                 lightBg: "#ECFEFF" },
  mobilier:     { icon: Armchair,    color: "#D97706",                 lightBg: "#FFFBEB" },
  securite:     { icon: ShieldCheck, color: "hsl(var(--destructive))", lightBg: "#FEF2F2" },
};

function getMeta(slug: string) {
  const key = Object.keys(categoryMeta).find(k => slug.toLowerCase().includes(k));
  return key ? categoryMeta[key] : { icon: ShoppingBag, color: "hsl(var(--primary))", lightBg: "#EFF6FF" };
}

const CategoryStrip = ({ categories }: { categories: Category[] }) => {
  const navigate = useNavigate();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [activeId, setActiveId] = useState<string | null>(null);

  const allCards: { id: string; name: string; slug: string; meta: ReturnType<typeof getMeta>; image_url?: string | null }[] = [
    ...categories.map(c => ({ id: c.id, name: c.name, slug: c.slug, meta: getMeta(c.slug), image_url: c.image_url })),
  ];

  return (
    <section className="hidden lg:block bg-white py-3 space-y-2 rounded-xl mx-2 shadow-sm">
      <div className="flex items-center justify-between px-4">
        <h2 className="text-foreground font-bold text-[15px] md:text-[17px]">Catégories</h2>
        <button
          onClick={() => navigate("/")}
          className="text-primary text-[13px] font-semibold active:opacity-70 transition-opacity"
        >
          Voir tout
        </button>
      </div>
      <div
        ref={scrollRef}
        className="flex gap-3 overflow-x-auto scrollbar-hide px-3 pb-2 md:gap-4 md:px-4"
        style={{ WebkitOverflowScrolling: "touch" }}
      >
        {allCards.map((card, i) => {
          const isActive = activeId === card.id;
          const Icon = card.meta.icon;
          const hasImage = !!card.image_url;
          return (
            <button
              key={card.id}
              onClick={() => {
                setActiveId(card.id);
                if (card.id === "__all") {
                  navigate("/");
                } else {
                  navigate(`/categories?cat=${card.slug}`);
                }
              }}
              className="shrink-0 flex flex-col items-stretch overflow-hidden transition-all duration-200 hover:-translate-y-[3px] hover:scale-[1.03] active:scale-95"
              style={{
                width: 110,
                borderRadius: 18,
                background: "#fff",
                boxShadow: isActive
                  ? `0 3px 12px rgba(13,112,128,0.14), 0 4px 0 ${card.meta.color}40`
                  : "0 3px 12px rgba(13,112,128,0.14)",
                animationDelay: `${i * 60}ms`,
              }}
            >
              <div
                className="relative flex items-center justify-center overflow-hidden"
                style={{ height: 90, background: hasImage ? "transparent" : card.meta.lightBg }}
              >
                {hasImage ? (
                  <img src={optimizeStorageImage(card.image_url!, { width: 220 })} alt={card.name} className="w-full h-full object-cover" loading="lazy" />
                ) : (
                  <Icon size={36} strokeWidth={1.5} style={{ color: card.meta.color }} />
                )}
              </div>
              <div
                className="flex items-center justify-center px-1 text-center"
                style={{
                  height: 38,
                  fontSize: 11.5,
                  fontWeight: 800,
                  color: isActive ? "#fff" : "hsl(var(--foreground))",
                  background: isActive ? card.meta.color : "#fff",
                  transition: "all 0.2s",
                  lineHeight: "1.2",
                }}
              >
                <span className="line-clamp-2">{card.name}</span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};

export default CategoryStrip;