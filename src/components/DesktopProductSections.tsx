import { useNavigate } from "react-router-dom";
import { useProducts, useCategories } from "@/hooks/useProducts";
import { ChevronRight } from "lucide-react";
import ProductCard from "./ProductCard";

const DesktopProductSections = () => {
  const navigate = useNavigate();
  const { data: products } = useProducts();
  const { data: categories } = useCategories();

  if (!products || !categories) return null;

  const mapProduct = (p: any) => ({
    id: p.id,
    name: p.name,
    price: p.price,
    image: p.images?.[0] || "",
    stock: p.stock,
    description: p.description || "",
    categoryId: p.category_id || "",
    subcategoryId: p.subcategory_id || "",
    sale_price: p.sale_price,
    original_price: p.original_price,
    has_variants: p.has_variants,
    favorites_count: p.favorites_count,
  });

  const bestSellers = products.slice(0, 8).map(mapProduct);
  const newArrivals = products.slice(8, 16).map(mapProduct);

  const catSections = categories.slice(0, 5).map((cat) => ({
    id: cat.id,
    name: cat.name,
    slug: cat.slug,
    products: products.filter((p) => p.category_id === cat.id).slice(0, 8).map(mapProduct),
  }));

  const renderSection = (title: string, prods: typeof bestSellers, slug?: string) => {
    if (prods.length === 0) return null;
    return (
      <section className="bg-white rounded-lg p-5 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-bold text-foreground">{title}</h2>
          <button
            onClick={() => navigate(slug ? `/categories?cat=${slug}` : "/categories")}
            className="flex items-center gap-0.5 text-sm font-bold text-primary transition-colors"
          >
            Voir tout <ChevronRight size={14} />
          </button>
        </div>
        <div className="h-px bg-border mb-4" />
        <div className="grid gap-5" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))" }}>
          {prods.slice(0, 8).map((p) => (
            <ProductCard key={p.id} product={p} onTap={() => navigate(`/produit/${p.id}`)} />
          ))}
        </div>
      </section>
    );
  };

  return (
    <div className="hidden lg:flex lg:flex-col gap-5 pb-8 bg-secondary mt-4">
      {renderSection("Meilleures ventes", bestSellers)}
      {renderSection("Nouveautés", newArrivals)}
      {catSections.map((sec) => renderSection(sec.name, sec.products, sec.slug))}
    </div>
  );
};

export default DesktopProductSections;