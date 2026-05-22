import { useEffect, useState } from "react";
import { Truck, X } from "lucide-react";
import { hasFreeDeliveryTag } from "@/lib/free-delivery";

interface Props {
  product: any;
  /** Compact = pour bandeau bas de page produit (pas de bouton fermer, pas de mémoire session). */
  compact?: boolean;
}

/**
 * Mini bandeau d'information livraison affiché sur la page produit.
 * - Si le produit a le tag `livraison_gratuite` -> message vert "Livraison gratuite"
 * - Sinon -> message rouge "Livraison à vos frais"
 * Le bandeau est fermable (mémorisé en sessionStorage pour la session).
 */
const FreeDeliveryBanner = ({ product, compact = false }: Props) => {
  const isFree = hasFreeDeliveryTag(product);
  const storageKey = `pp-delivery-banner-${isFree ? "free" : "paid"}-${product?.id || "x"}`;
  const [open, setOpen] = useState(true);

  useEffect(() => {
    if (compact) return;
    try {
      if (sessionStorage.getItem(storageKey) === "1") setOpen(false);
    } catch {}
  }, [storageKey, compact]);

  if (!compact && !open) return null;

  const close = () => {
    setOpen(false);
    try { sessionStorage.setItem(storageKey, "1"); } catch {}
  };

  if (compact) {
    if (isFree) {
      return (
        <div className="flex items-center justify-center gap-2 px-3 py-2.5 bg-[#16a34a] text-white">
          <Truck size={20} className="text-white shrink-0" />
          <p className="text-[15px] font-extrabold leading-tight tracking-tight">
            Livraison gratuite <span className="font-bold opacity-90">· Abidjan, Bassam, Bingerville</span>
          </p>
        </div>
      );
    }
    return (
      <div className="flex items-center justify-center gap-2 px-3 py-2.5 bg-[#FF3B30] text-white">
        <Truck size={20} className="text-white shrink-0" />
        <p className="text-[15px] font-extrabold leading-tight tracking-tight">
          Livraison à vos frais <span className="font-bold opacity-90">· selon votre zone</span>
        </p>
      </div>
    );
  }

  if (isFree) {
    return (
      <div className="relative flex items-center gap-2 rounded-xl px-3 py-2 bg-[#E8F7EC] border border-[#16a34a]/30 text-[#0f5132]">
        <Truck size={18} className="text-[#16a34a] shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-[14px] font-extrabold leading-tight">Livraison gratuite</p>
          <p className="text-[12px] font-medium leading-tight opacity-80">
            Abidjan, Grand-Bassam & Bingerville
          </p>
        </div>
        <button onClick={close} aria-label="Fermer" className="shrink-0 text-[#0f5132]/70 hover:text-[#0f5132]">
          <X size={16} />
        </button>
      </div>
    );
  }

  return (
    <div className="relative flex items-center gap-2 rounded-xl px-3 py-2 bg-[#FFF1F0] border border-[#FF3B30]/30 text-[#7a1a14]">
      <Truck size={18} className="text-[#FF3B30] shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-[14px] font-extrabold leading-tight">Livraison à vos frais</p>
        <p className="text-[12px] font-medium leading-tight opacity-80">
          Frais calculés selon votre zone à la commande
        </p>
      </div>
      <button onClick={close} aria-label="Fermer" className="shrink-0 text-[#7a1a14]/70 hover:text-[#7a1a14]">
        <X size={16} />
      </button>
    </div>
  );
};

export default FreeDeliveryBanner;