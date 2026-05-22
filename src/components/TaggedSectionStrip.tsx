import { useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useProductsByTag } from "@/hooks/useProducts";
import { ChevronRight } from "lucide-react";
import ProductCard from "./ProductCard";
import { ProductStripSkeleton } from "./SectionSkeleton";

interface TaggedSectionStripProps {
  slug: string;
  label: string;
  colorHex: string;
}

const TaggedSectionStrip = ({ slug, label, colorHex }: TaggedSectionStripProps) => {
  const navigate = useNavigate();
  const scrollRef = useRef<HTMLDivElement>(null);
  const { data: products, isLoading } = useProductsByTag(slug);

  if (isLoading) return <ProductStripSkeleton />;
  if (!products || products.length === 0) return null;

  return (
    <section className="md:bg-white md:mx-0 md:my-0 md:pt-0 md:pb-4 md:border-t md:border-border bg-white rounded-xl mx-2 overflow-hidden shadow-card">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <div className="flex items-center gap-2">
          <h2 className="text-foreground font-bold text-[19px] md:text-[21px]">{label}</h2>
        </div>
        <button
          onClick={() => navigate(`/categories?filter=${slug}`)}
          className="flex items-center gap-0.5 text-[17px] font-semibold text-primary-dark active:opacity-70 transition-opacity"
        >
          Voir tout
          <ChevronRight size={18} />
        </button>
      </div>

      <div
        ref={scrollRef}
        className="flex gap-2 overflow-x-auto scrollbar-hide px-3 py-3"
      >
        {products.slice(0, 15).map((p) => (
          <div key={p.id} className="min-w-[140px] max-w-[140px] shrink-0">
            <ProductCard
              product={{
                id: p.id,
                name: p.name,
                price: p.price,
                image: p.images?.[0] || "",
                stock: p.stock,
                description: p.description || "",
                categoryId: p.category_id || "",
                subcategoryId: p.subcategory_id || "",
                sale_price: (p as any).sale_price,
                original_price: (p as any).original_price,
                has_variants: (p as any).has_variants,
                favorites_count: (p as any).favorites_count,
                tags: (p as any).tags ?? [],
              }}
              directNavigate
              onTap={() => navigate(`/produit/${p.id}`)}
            />
          </div>
        ))}
      </div>
    </section>
  );
};

export default TaggedSectionStrip;