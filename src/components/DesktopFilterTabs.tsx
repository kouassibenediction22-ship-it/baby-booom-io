import { useRef } from "react";
import { ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useCategories } from "@/hooks/useProducts";

interface DesktopFilterTabsProps {
  activeSlug: string;
  onFilterChange?: (slug: string) => void;
}

const DesktopFilterTabs = ({ activeSlug }: DesktopFilterTabsProps) => {
  const navigate = useNavigate();
  const { data: categories } = useCategories();
  const row1Ref = useRef<HTMLDivElement>(null);
  const row2Ref = useRef<HTMLDivElement>(null);

  if (!categories?.length) return null;

  const line1 = categories.slice(0, 5);
  const line2 = categories.slice(5, 10);

  const scrollRight = (ref: React.RefObject<HTMLDivElement | null>) => {
    ref.current?.scrollBy({ left: 200, behavior: "smooth" });
  };

  const TabRow = ({
    items,
    rowRef,
  }: {
    items: typeof categories;
    rowRef: React.RefObject<HTMLDivElement | null>;
  }) => (
    <div className="relative flex items-center">
      <div
        ref={rowRef}
        className="flex gap-2 overflow-x-auto scrollbar-hide py-1.5 pr-8"
      >
        {items.map((cat) => {
          const isActive = activeSlug === cat.slug;
          return (
            <button
              key={cat.id}
              onClick={() => navigate(`/categories?cat=${cat.slug}`)}
              className={`shrink-0 px-4 py-1.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? "bg-foreground text-background"
                  : "bg-secondary text-foreground hover:bg-muted"
              }`}
            >
              {cat.name}
            </button>
          );
        })}
      </div>
      <button
        onClick={() => scrollRight(rowRef)}
        className="absolute right-0 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center bg-card border border-border rounded-full shadow-sm hover:bg-secondary transition-colors z-10"
      >
        <ChevronRight size={16} className="text-foreground" />
      </button>
    </div>
  );

  return (
    <div className="hidden lg:block bg-card border-b border-border px-4 py-2 space-y-1 mb-[54px]">
      <TabRow items={line1} rowRef={row1Ref} />
      {line2.length > 0 && <TabRow items={line2} rowRef={row2Ref} />}
    </div>
  );
};

export default DesktopFilterTabs;
