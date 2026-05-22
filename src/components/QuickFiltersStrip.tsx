import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ShoppingBag, Gift, Truck, Tag, ChevronDown, MapPin, Map, Store, Star, MoreHorizontal } from "lucide-react";

const QuickFiltersStrip = () => {
  const navigate = useNavigate();
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [selectedDelivery, setSelectedDelivery] = useState<string | null>(null);
  const stripRef = useRef<HTMLDivElement>(null);

  const { data: brands } = useQuery({
    queryKey: ["brand-names"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("brand_name")
        .not("brand_name", "is", null)
        .eq("is_active", true);
      if (error) throw error;
      const unique = Array.from(new Set((data || []).map(p => p.brand_name).filter(Boolean))) as string[];
      return unique;
    },
  });

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (stripRef.current && !stripRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    if (openDropdown) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [openDropdown]);

  const deliveryOptions = [
    { key: "abidjan", label: "Livraison Abidjan, Bingerville, Grand-Bassam", icon: MapPin },
    { key: "interieur", label: "Livraison intérieur", icon: Map },
    { key: "retrait", label: "Retrait boutique", icon: Store },
  ];

  const isActiveKey = (key: string) => openDropdown === key;

  const btnBase =
    "shrink-0 flex items-center gap-1.5 rounded-[20px] px-[14px] py-[7px] text-[15px] font-semibold whitespace-nowrap transition-all duration-150 select-none";
  const btnDefault = "bg-white border-2 border-[#4a7fa5] text-[#4a7fa5] shadow-card";
  const btnActiveStyle = "bg-white border-2 border-[#4a7fa5] text-[#4a7fa5] shadow-card";

  return (
    <div ref={stripRef} className="relative border-y border-border p-[10px_12px] overflow-hidden bg-white">
      <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide">
        <button className={`${btnBase} ${btnDefault}`} onClick={() => navigate("/trousseau")}>
          <ShoppingBag size={16} className="text-[#4a7fa5]" strokeWidth={2.5} />
          Trousseau
        </button>
        <button
          className={`${btnBase} ${isActiveKey("delivery") ? btnActiveStyle : btnDefault}`}
          onClick={() => setOpenDropdown(openDropdown === "delivery" ? null : "delivery")}
        >
          <Truck size={16} className="text-[#4a7fa5]" strokeWidth={2.5} />
          Options de livraison
          <ChevronDown size={14} className={`transition-transform text-[#4a7fa5] ${isActiveKey("delivery") ? "rotate-180" : ""}`} strokeWidth={2.5} />
        </button>
        <button
          className={`${btnBase} ${isActiveKey("brands") ? btnActiveStyle : btnDefault}`}
          onClick={() => setOpenDropdown(openDropdown === "brands" ? null : "brands")}
        >
          <Tag size={16} className="text-[#4a7fa5]" strokeWidth={2.5} />
          Marques
          <ChevronDown size={14} className={`transition-transform text-[#4a7fa5] ${isActiveKey("brands") ? "rotate-180" : ""}`} strokeWidth={2.5} />
        </button>
      </div>

      {openDropdown === "delivery" && (
        <div className="absolute left-3 right-3 top-full mt-1 z-50 bg-white border border-border rounded-xl shadow-elevated p-[14px]">
          <div className="w-0 h-0 absolute -top-2 left-[180px] border-l-8 border-r-8 border-b-8 border-l-transparent border-r-transparent border-b-white" />
          <p className="text-[14px] font-bold text-foreground mb-[10px]">Options de livraison</p>
          <div className="flex flex-wrap gap-2">
            {deliveryOptions.map((opt) => {
              const Icon = opt.icon;
              const sel = selectedDelivery === opt.key;
              return (
                <button
                  key={opt.key}
                  onClick={() => {
                    setSelectedDelivery(sel ? null : opt.key);
                    setOpenDropdown(null);
                  }}
                  className={`flex items-center gap-1.5 rounded-[18px] px-[14px] py-[6px] text-[13px] transition-all ${
                    sel
                      ? "border-2 border-primary text-primary bg-white"
                      : "border border-border text-foreground bg-white"
                  }`}
                >
                  <Icon size={14} strokeWidth={1.5} />
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {openDropdown === "brands" && (
        <div className="absolute left-3 right-3 top-full mt-1 z-50 bg-white border border-border rounded-xl shadow-elevated p-[14px]">
          <div className="w-0 h-0 absolute -top-2 right-[40px] border-l-8 border-r-8 border-b-8 border-l-transparent border-r-transparent border-b-white" />
          <p className="text-[14px] font-bold text-foreground mb-[10px]">Marques</p>
          <div className="flex flex-wrap gap-2">
            {(!brands || brands.length === 0) ? (
              <p className="text-xs text-muted-foreground">Aucune marque configurée</p>
            ) : (
              <>
                {brands.map((brand) => (
                  <button
                    key={brand}
                    onClick={() => {
                      setOpenDropdown(null);
                      navigate(`/marques?brand=${encodeURIComponent(brand)}`);
                    }}
                    className="flex items-center gap-1.5 rounded-[18px] px-[14px] py-[6px] text-[13px] transition-all border border-border text-foreground bg-white hover:border-primary hover:text-primary"
                  >
                    <Star size={14} strokeWidth={1.5} />
                    {brand}
                  </button>
                ))}
                <button
                  onClick={() => {
                    setOpenDropdown(null);
                    navigate("/marques");
                  }}
                  className="flex items-center gap-1.5 rounded-[18px] px-[14px] py-[6px] text-[13px] transition-all border-2 border-primary text-primary bg-white"
                >
                  <MoreHorizontal size={14} strokeWidth={1.5} />
                  Autres marques
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default QuickFiltersStrip;