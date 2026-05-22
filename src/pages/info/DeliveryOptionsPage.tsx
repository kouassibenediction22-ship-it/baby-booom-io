import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Truck, MapPin, Bus, Gift, ChevronRight, ArrowLeft } from "lucide-react";
import InfoPageLayout from "./InfoPageLayout";
import LivraisonAbidjanSection from "./sections/LivraisonAbidjanSection";
import ExpeditionInterieurSection from "./sections/ExpeditionInterieurSection";
import LivraisonGratuiteSection from "./sections/LivraisonGratuiteSection";

type Tab = "menu" | "abidjan" | "interieur" | "gratuite";

const DeliveryOptionsPage = () => {
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>("menu");

  if (tab !== "menu") {
    const titles: Record<Exclude<Tab, "menu">, string> = {
      abidjan: "Livraison sur Abidjan",
      interieur: "Expédition à l'intérieur du pays",
      gratuite: "Produits en livraison gratuite",
    };
    return (
      <InfoPageLayout
        title={titles[tab]}
        seoDescription={`${titles[tab]} — Baby Booom Wholesaler`}
        path="/livraison"
        icon={<Truck size={28} className="text-primary" />}
        intro={titles[tab]}
      >
        <button
          onClick={() => setTab("menu")}
          className="flex items-center gap-2 text-sm font-semibold text-[#4a7fa5] hover:underline"
        >
          <ArrowLeft size={16} /> Retour aux options
        </button>
        {tab === "abidjan" && <LivraisonAbidjanSection />}
        {tab === "interieur" && <ExpeditionInterieurSection />}
        {tab === "gratuite" && <LivraisonGratuiteSection />}
      </InfoPageLayout>
    );
  }

  const options = [
    {
      key: "abidjan" as const,
      icon: <MapPin size={22} className="text-[#B8860B]" />,
      title: "Livraison sur Abidjan",
      desc: "Cocody, Plateau, Yopougon, Bingerville, Grand-Bassam… tarifs petit & gros colis.",
    },
    {
      key: "interieur" as const,
      icon: <Bus size={22} className="text-[#B8860B]" />,
      title: "Expédition à l'intérieur du pays",
      desc: "Dépôt en gare, étapes de l'expédition et frais de livraison vers la gare.",
    },
    {
      key: "gratuite" as const,
      icon: <Gift size={22} className="text-[#B8860B]" />,
      title: "Produits en livraison gratuite",
      desc: "Découvrez les articles éligibles à la livraison offerte.",
    },
  ];

  return (
    <InfoPageLayout
      title="Options de livraison"
      seoDescription="Choisissez votre option de livraison : Abidjan, intérieur du pays ou produits en livraison gratuite chez Baby Booom."
      path="/livraison"
      icon={<Truck size={28} className="text-primary" />}
      intro="Choisissez votre option de livraison"
    >
      <div className="space-y-3">
        {options.map((o) => (
          <button
            key={o.key}
            onClick={() => setTab(o.key)}
            className="w-full bg-white rounded-xl p-4 flex items-center gap-3 text-left hover:bg-[#FFD700]/20 transition-colors"
            style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07)" }}
          >
            <div className="w-11 h-11 rounded-full bg-[#FFD700]/20 flex items-center justify-center shrink-0">
              {o.icon}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-foreground">{o.title}</p>
              <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{o.desc}</p>
            </div>
            <ChevronRight size={18} className="text-muted-foreground shrink-0" />
          </button>
        ))}
      </div>
    </InfoPageLayout>
  );
};

export default DeliveryOptionsPage;