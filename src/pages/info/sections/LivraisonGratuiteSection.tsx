import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Gift, Loader2 } from "lucide-react";
import { InfoSection } from "../InfoPageLayout";
import { supabase } from "@/integrations/supabase/client";

type FreeProduct = {
  id: string;
  name: string;
  price: number;
  sale_price: number | null;
  images: string[] | null;
};

const FREE_DELIVERY_TAG = "livraison-gratuite";

const formatXof = (n: number) => `${n.toLocaleString("fr-FR")} FCFA`;

const LivraisonGratuiteSection = () => {
  const navigate = useNavigate();
  const [products, setProducts] = useState<FreeProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("products")
        .select("id,name,price,sale_price,images")
        .contains("tags", [FREE_DELIVERY_TAG])
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
        .limit(60);
      if (cancelled) return;
      setProducts((data as FreeProduct[]) ?? []);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      <InfoSection title="Comment ça marche ?">
        <p className="flex items-start gap-2">
          <Gift size={16} className="text-[#B8860B] mt-0.5 shrink-0" />
          Certains produits sont éligibles à la <strong>livraison gratuite</strong> dans
          tout Abidjan. Aucun code à saisir : la remise s'applique automatiquement au
          panier dès que vous ajoutez un article éligible.
        </p>
      </InfoSection>

      <InfoSection title="Produits éligibles">
        {loading && (
          <div className="flex items-center justify-center py-6 text-muted-foreground">
            <Loader2 size={18} className="animate-spin" />
          </div>
        )}

        {!loading && products.length === 0 && (
          <p className="text-xs text-muted-foreground py-4 text-center">
            Aucun produit en livraison gratuite pour le moment. Revenez bientôt !
          </p>
        )}

        {!loading && products.length > 0 && (
          <div className="grid grid-cols-2 gap-2">
            {products.map((p) => {
              const img = p.images?.[0];
              const finalPrice = p.sale_price ?? p.price;
              return (
                <button
                  key={p.id}
                  onClick={() => navigate(`/produit/${p.id}`)}
                  className="bg-white rounded-lg overflow-hidden text-left hover:shadow-md transition-shadow"
                  style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07)" }}
                >
                  <div className="aspect-square bg-[#F5F0E8] relative">
                    {img ? (
                      <img src={img} alt={p.name} className="w-full h-full object-cover" loading="lazy" />
                    ) : null}
                    <span className="absolute top-1 left-1 bg-[#FFD700] text-[10px] font-bold px-1.5 py-0.5 rounded">
                      Livraison offerte
                    </span>
                  </div>
                  <div className="p-2">
                    <p className="text-[11px] text-foreground line-clamp-2 leading-tight min-h-[28px]">
                      {p.name}
                    </p>
                    <p className="text-sm font-bold text-destructive mt-1">
                      {formatXof(finalPrice)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </InfoSection>
    </>
  );
};

export default LivraisonGratuiteSection;