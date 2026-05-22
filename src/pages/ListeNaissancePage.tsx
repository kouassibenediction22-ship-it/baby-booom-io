import { useNavigate } from "react-router-dom";
import SEO from "@/components/SEO";
import { ArrowLeft, Plus, Package } from "lucide-react";
import { useProducts, formatPrice } from "@/hooks/useProducts";
import { useCart } from "@/context/CartContext";
import { toast } from "sonner";
import { trackLead } from "@/lib/meta-pixel";
import BottomNav from "@/components/BottomNav";

const ListeNaissancePage = () => {
  const navigate = useNavigate();
  const { data: products, isLoading } = useProducts();
  const { addToCart } = useCart();

  const filtered = (products || []).filter((p) => {
    const name = (p.name || "").toLowerCase();
    const desc = (p.description || "").toLowerCase();
    const catName = ((p as any).categories?.name || "").toLowerCase();
    return (
      catName.includes("naissance") || catName.includes("liste") ||
      name.includes("naissance") || name.includes("liste") ||
      desc.includes("naissance") || desc.includes("liste")
    );
  });

  return (
    <div className="min-h-screen bg-[#F5F0E8] pb-20">
      <SEO title="Liste de Naissance" description="Créez votre liste de naissance en ligne. Trouvez tout pour l'arrivée de bébé chez Baby Booom Wholesaler à Abidjan." path="/liste-naissance" />
      <header className="fixed top-0 left-0 right-0 z-50 flex items-center h-[56px] px-4 gap-3" style={{ backgroundColor: "#4a7fa5" }}>
        <button onClick={() => navigate(-1)} className="text-white"><ArrowLeft size={22} /></button>
        <h1 className="text-white font-semibold text-[18px] flex-1">Liste de naissance</h1>
      </header>
      <main className="pt-[60px] px-3">
        {isLoading ? (
          <div className="grid grid-cols-2 gap-2 mt-2">
            {[1,2,3,4].map(i => <div key={i} className="h-[200px] bg-white rounded-xl animate-pulse" />)}
          </div>
        ) : filtered.length === 0 ? (
          <p className="text-center text-[#888] mt-10 text-sm">Aucun produit trouvé pour « Liste de naissance »</p>
        ) : (
          <div className="grid grid-cols-2 gap-2 mt-2">
            {filtered.map((p) => (
              <div key={p.id} onClick={() => navigate(`/produit/${p.id}`)} className="bg-white rounded-xl overflow-hidden border border-[#e0e0e0] cursor-pointer active:scale-[0.97] transition-transform">
                <div className="relative w-full aspect-square bg-[#f5f5f5]">
                  {p.images?.[0] ? (
                    <img src={p.images[0]} alt={p.name} className="w-full h-full object-cover" loading="lazy" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center"><Package size={32} className="text-muted-foreground" /></div>
                  )}
                  <button
                    onClick={(e) => { e.stopPropagation(); addToCart({ id: p.id, name: p.name, price: p.price, image: p.images?.[0] || "", stock: p.stock, description: p.description || "", categoryId: p.category_id || "", subcategoryId: p.subcategory_id || "" }); trackLead(p.name); toast.success(`${p.name} ajouté`); }}
                    className="absolute bottom-2 right-2 bg-[#4a6fa5] text-white rounded-full w-8 h-8 flex items-center justify-center shadow-md"
                  >
                    <Plus size={16} />
                  </button>
                </div>
                <div className="p-2">
                  <p className="text-[13px] font-semibold text-[#222] line-clamp-1">{p.name}</p>
                  <p className="text-[#4a6fa5] font-bold text-[14px] mt-0.5">{formatPrice(p.price)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
      <BottomNav />
    </div>
  );
};

export default ListeNaissancePage;
