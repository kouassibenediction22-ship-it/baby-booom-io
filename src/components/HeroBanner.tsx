import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import promoImg from "@/assets/promo-popup.jpg";

const HeroBanner = () => {
  const navigate = useNavigate();
  const [visible, setVisible] = useState(false);
  const [exiting, setExiting] = useState(false);

  const { data: popups } = useQuery({
    queryKey: ["popups"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("popups")
        .select("*")
        .eq("is_active", true)
        .order("sort_order")
        .limit(1);
      if (error) throw error;
      return data;
    },
  });

  const popup = popups?.[0];
  const dismissTime = popup?.auto_dismiss_seconds || 6;

  useEffect(() => {
    if (popup) setVisible(true);
  }, [popup]);

  useEffect(() => {
    if (!visible || exiting) return;
    const timer = setTimeout(() => handleClose(), dismissTime * 1000);
    return () => clearTimeout(timer);
  }, [visible, exiting, dismissTime]);

  const handleClose = () => {
    setExiting(true);
    setTimeout(() => {
      setVisible(false);
      setExiting(false);
    }, 300);
  };

  if (!popup || !visible) return null;

  const title = popup?.title || "Trousseau";
  const subtitle = popup?.subtitle || "À partir de 50 000 F CFA";
  const description = popup?.description || "Tout pour un Baby BOOOM parfait !";
  const image = popup?.image_url || promoImg;
  const ctaText = popup?.cta_text || "Découvrir";
  const ctaLink = popup?.cta_link || "/";

  return (
    <div
      className={`fixed inset-0 z-modal flex items-center justify-center bg-black/50 backdrop-blur-sm px-6 transition-opacity duration-300 ${
        exiting ? "opacity-0" : "opacity-100 animate-fade-in"
      }`}
      onClick={handleClose}
    >
      <div
        className={`bg-card rounded-2xl shadow-elevated overflow-hidden max-w-sm w-full relative transition-all duration-300 ${
          exiting ? "scale-90 opacity-0" : "scale-100 opacity-100 animate-scale-in"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={handleClose}
          className="absolute top-2 right-2 z-10 bg-black/40 text-white rounded-full w-7 h-7 flex items-center justify-center"
        >
          <X size={16} />
        </button>

        {image && (
          <img
            src={image}
            alt={title}
            className="w-full h-44 object-cover"
          />
        )}

        <div className="p-5 text-center bg-gradient-to-b from-card to-wa-green-light/30">
          <p className="text-xl font-bold text-foreground leading-tight">{title}</p>
          <p className="text-wa-teal-dark font-bold text-lg mt-1">{subtitle}</p>
          <p className="text-muted-foreground text-sm mt-2">{description}</p>
          <button
            onClick={() => { handleClose(); navigate(ctaLink); }}
            className="mt-4 bg-wa-green-main text-white font-bold text-sm px-6 py-2 rounded-full active:scale-95 transition-transform"
          >
            {ctaText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default HeroBanner;
