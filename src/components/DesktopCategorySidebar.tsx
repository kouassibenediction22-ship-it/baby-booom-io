import { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ChevronRight,
  HelpCircle,
  Store,
  Info,
  RotateCcw,
  Baby,
  Utensils,
  Bath,
  Droplets,
  Moon,
  Car,
  Shirt,
  Puzzle,
  Home,
  ShieldCheck,
  Heart,
} from "lucide-react";
import { useCategories } from "@/hooks/useProducts";
import { WhatsAppIcon, FacebookIcon, InstagramIcon } from "@/lib/social-icons";

// Brand color palette for category thumbnails (cycles)
const CATEGORY_COLORS = [
  "#25a56a",
  "#e87d3e",
  "#3a6a8f",
  "#d43f6e",
  "#7b52ab",
  "#e0a020",
  "#0f9d8e",
  "#c0504d",
  "#5b6cff",
  "#e85a8c",
];

const iconForEmoji = (emoji: string | null | undefined, size: number) => {
  const map: Record<string, JSX.Element> = {
    "🍼": <Utensils size={size} color="#fff" strokeWidth={2.2} />,
    "🛁": <Bath size={size} color="#fff" strokeWidth={2.2} />,
    "🧴": <Droplets size={size} color="#fff" strokeWidth={2.2} />,
    "🌙": <Moon size={size} color="#fff" strokeWidth={2.2} />,
    "🚗": <Car size={size} color="#fff" strokeWidth={2.2} />,
    "👕": <Shirt size={size} color="#fff" strokeWidth={2.2} />,
    "🧸": <Puzzle size={size} color="#fff" strokeWidth={2.2} />,
    "🏠": <Home size={size} color="#fff" strokeWidth={2.2} />,
    "🔒": <ShieldCheck size={size} color="#fff" strokeWidth={2.2} />,
    "🤰": <Heart size={size} color="#fff" strokeWidth={2.2} />,
    "👶": <Baby size={size} color="#fff" strokeWidth={2.2} />,
  };
  if (emoji && map[emoji]) return map[emoji];
  return <Baby size={size} color="#fff" strokeWidth={2.2} />;
};

const INFO_LINKS = [
  { label: "À propos de nous", icon: Info, href: "/a-propos" },
  { label: "Aide & FAQ", icon: HelpCircle, href: "/aide" },
  { label: "Remboursements & Retours", icon: RotateCcw, href: "/info/remboursements-retours" },
  { label: "Vos marques préférées", icon: Store, href: "/marques" },
];

const DesktopCategorySidebar = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const activeCatSlug = searchParams.get("cat");
  const activeSubSlug = searchParams.get("sub");

  const { data: categories } = useCategories();
  const [expandedSlug, setExpandedSlug] = useState<string | null>(activeCatSlug);
  const itemRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Keep expanded in sync with active category from URL
  useEffect(() => {
    if (activeCatSlug) setExpandedSlug(activeCatSlug);
  }, [activeCatSlug]);

  // Toggle subcategory band on row tap (image / title / row body)
  const toggleExpand = (slug: string) => {
    setExpandedSlug((prev) => (prev === slug ? null : slug));
  };

  // "Découvrir" → navigate immediately
  const handleDiscover = (slug: string) => {
    navigate(`/categories?cat=${slug}`);
  };

  return (
    <aside
      className="hidden lg:flex flex-col shrink-0 w-1/4 sticky top-0 self-start bg-white border-r border-border/60"
      style={{
        height: "calc(100vh - 104px)",
        boxShadow: "2px 0 12px -6px rgba(0,0,0,0.08), -2px 0 12px -6px rgba(0,0,0,0.04)",
      }}
    >
      {/* Header */}
      <div className="px-5 pt-5 pb-3 shrink-0 bg-white border-b border-border/40">
        <button
          onClick={() => navigate("/categories")}
          className="flex items-center gap-1.5 text-foreground hover:opacity-80 transition-opacity text-left"
        >
          <h2 className="font-bold text-[20px] leading-tight">Parcourez nos catégories</h2>
          <ChevronRight size={20} className="text-primary shrink-0" strokeWidth={2.5} />
        </button>
      </div>

      {/* Scrollable list */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden">
        <div className="px-3 py-2">
          {categories?.map((cat: any, idx: number) => {
            const isExpanded = expandedSlug === cat.slug;
            const isActive = activeCatSlug === cat.slug;
            const color = CATEGORY_COLORS[idx % CATEGORY_COLORS.length];
            const subs = (cat.subcategories ?? []) as any[];

            return (
              <div
                key={cat.id}
                ref={(el) => (itemRefs.current[cat.slug] = el)}
                className="border-b border-border/40 last:border-b-0"
              >
                {/* Row: thumbnail + title + Découvrir button */}
                <div className="flex items-start gap-3 py-3">
                  {/* Thumbnail (clickable to expand) */}
                  <button
                    onClick={() => toggleExpand(cat.slug)}
                    className="shrink-0 rounded-lg overflow-hidden transition-transform hover:scale-[1.04]"
                    aria-label={`Voir les sous-catégories de ${cat.name}`}
                  >
                    {cat.image_url ? (
                      <img
                        src={cat.image_url}
                        alt={cat.name}
                        className="object-cover"
                        style={{ width: 72, height: 72, borderRadius: 8 }}
                        loading="lazy"
                      />
                    ) : (
                      <div
                        className="flex items-center justify-center"
                        style={{ width: 72, height: 72, backgroundColor: color, borderRadius: 8 }}
                      >
                        {iconForEmoji(cat.icon, 34)}
                      </div>
                    )}
                  </button>

                  {/* Title + Découvrir */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between self-stretch">
                    <button
                      onClick={() => toggleExpand(cat.slug)}
                      className="text-left"
                    >
                      <p
                        className={`font-bold leading-tight text-foreground ${
                          isActive ? "text-primary" : ""
                        }`}
                        style={{ fontSize: 15 }}
                      >
                        {cat.name}
                      </p>
                    </button>
                    <div className="flex justify-end mt-1.5">
                      <button
                        onClick={() => handleDiscover(cat.slug)}
                        className="px-3 py-1 rounded-md bg-secondary hover:bg-secondary/80 text-foreground transition-colors"
                        style={{ fontSize: 12, fontWeight: 600 }}
                      >
                        Découvrir
                      </button>
                    </div>
                  </div>
                </div>

                {/* Expanded subcategories band — file 2 style */}
                {isExpanded && subs.length > 0 && (
                  <div
                    className="mb-3 -mt-1 bg-white"
                    style={{
                      border: "1px solid rgba(0,0,0,0.08)",
                      borderRadius: 8,
                      padding: 14,
                      boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
                    }}
                  >
                    <p className="font-bold text-foreground mb-3" style={{ fontSize: 15 }}>
                      {cat.name}
                    </p>
                    <div className="grid grid-cols-2 gap-x-3 gap-y-3">
                      {subs.slice(0, 8).map((sub: any) => {
                        const subActive =
                          activeSubSlug === sub.slug && activeCatSlug === cat.slug;
                        return (
                          <button
                            key={sub.id}
                            onClick={() =>
                              navigate(`/categories?cat=${cat.slug}&sub=${sub.slug}`)
                            }
                            className="text-left group"
                          >
                            <div
                              className={`overflow-hidden rounded-md mb-1 ${
                                subActive ? "ring-2 ring-primary" : ""
                              }`}
                              style={{
                                aspectRatio: "1 / 1",
                                backgroundColor: `${color}1f`,
                              }}
                            >
                              {sub.image_url ? (
                                <img
                                  src={sub.image_url}
                                  alt={sub.name}
                                  loading="lazy"
                                  className="w-full h-full object-cover transition-transform group-hover:scale-[1.04]"
                                />
                              ) : (
                                <div
                                  className="w-full h-full flex items-center justify-center transition-transform group-hover:scale-[1.04]"
                                  style={{ backgroundColor: color }}
                                >
                                  {iconForEmoji(cat.icon, 28)}
                                </div>
                              )}
                            </div>
                            <p
                              className="text-foreground leading-tight"
                              style={{ fontSize: 12, fontWeight: 500 }}
                            >
                              {sub.name}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                    {subs.length > 8 && (
                      <button
                        onClick={() => handleDiscover(cat.slug)}
                        className="mt-3 text-primary font-semibold hover:underline"
                        style={{ fontSize: 13 }}
                      >
                        Voir plus
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {/* ── Informations ── */}
          <div className="mt-5 pt-4 border-t border-border/60">
            <p
              className="text-muted-foreground uppercase tracking-wide mb-2 px-1"
              style={{ fontSize: 11, fontWeight: 700 }}
            >
              Informations
            </p>
            <ul className="space-y-0.5">
              {INFO_LINKS.map((l) => {
                const Icon = l.icon;
                return (
                  <li key={l.href}>
                    <button
                      onClick={() => navigate(l.href)}
                      className="w-full flex items-center gap-2.5 hover:bg-secondary/60 text-foreground transition-colors text-left rounded-md"
                      style={{ padding: "8px 10px", fontSize: 14, fontWeight: 500 }}
                    >
                      <Icon size={17} className="shrink-0 text-muted-foreground" />
                      <span className="truncate">{l.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* ── Nous suivre ── */}
          <div className="mt-4 pt-4 border-t border-border/60 mb-4">
            <p
              className="text-muted-foreground uppercase tracking-wide mb-2 px-1"
              style={{ fontSize: 11, fontWeight: 700 }}
            >
              Nous suivre
            </p>
            <div className="flex gap-2">
              <a
                href="https://wa.me/2250777645389"
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 flex items-center justify-center gap-1.5 text-white"
                style={{
                  backgroundColor: "#25D366",
                  padding: "8px 4px",
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                <WhatsAppIcon size={14} />
                WhatsApp
              </a>
              <a
                href="https://facebook.com/babybooom"
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 flex items-center justify-center gap-1.5 text-white"
                style={{
                  backgroundColor: "#1877F2",
                  padding: "8px 4px",
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                <FacebookIcon size={14} />
                Facebook
              </a>
              <a
                href="https://instagram.com/babybooom"
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 flex items-center justify-center gap-1.5 text-white"
                style={{
                  backgroundColor: "#E1306C",
                  padding: "8px 4px",
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                <InstagramIcon size={14} />
                Insta
              </a>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default DesktopCategorySidebar;
