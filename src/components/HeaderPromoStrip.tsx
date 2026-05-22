import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Phone } from "lucide-react";

interface StripConfig {
  is_active: boolean;
  promo_messages: string[];
  link_url: string;
  phone_number: string;
  image_url?: string;
}

const DEFAULTS: StripConfig = {
  is_active: true,
  promo_messages: [
    "Confort et protection pour bébé 👶",
    "Livraison rapide à Abidjan 🚀",
    "Vente Flash — Jusqu'à -40% ⚡",
  ],
  link_url: "/categories",
  phone_number: "+225 07 00 00 00",
};

const PHONE_NUMBER_RAW = "2250777645389";

const HeaderPromoStrip = () => {
  const navigate = useNavigate();
  const [dismissed, setDismissed] = useState(() => sessionStorage.getItem("stripDismissed") === "1");
  const [visible, setVisible] = useState(false);
  const [msgIndex, setMsgIndex] = useState(0);
  const [msgVisible, setMsgVisible] = useState(true);

  const { data: config } = useQuery<StripConfig>({
    queryKey: ["header-strip-config"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("site_settings")
        .select("value")
        .eq("key", "header_strip_config")
        .maybeSingle();
      if (error || !data) return DEFAULTS;
      try {
        return { ...DEFAULTS, ...JSON.parse(data.value) };
      } catch {
        return DEFAULTS;
      }
    },
    staleTime: 60_000,
  });

  const cfg = config || DEFAULTS;
  const messages = cfg.promo_messages?.length ? cfg.promo_messages : DEFAULTS.promo_messages;
  const hasImage = !!cfg.image_url;

  useEffect(() => {
    if (dismissed || !cfg.is_active) return;
    const t = setTimeout(() => setVisible(true), 300);
    return () => clearTimeout(t);
  }, [dismissed, cfg.is_active]);

  useEffect(() => {
    if (hasImage || messages.length <= 1) return;
    const interval = setInterval(() => {
      setMsgVisible(false);
      setTimeout(() => {
        setMsgIndex((i) => (i + 1) % messages.length);
        setMsgVisible(true);
      }, 400);
    }, 3000);
    return () => clearInterval(interval);
  }, [messages.length, hasImage]);

  const handleDismiss = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setVisible(false);
    setTimeout(() => {
      setDismissed(true);
      sessionStorage.setItem("stripDismissed", "1");
    }, 300);
  }, []);

  if (dismissed || !cfg.is_active) return null;

  return (
    <div
      className="w-full overflow-hidden transition-all duration-[380ms] ease-[cubic-bezier(0.4,0,0.2,1)]"
      style={{ height: visible ? 48 : 0, opacity: visible ? 1 : 0 }}
    >
      {hasImage ? (
        <div className="relative h-[48px] w-full">
          <button
            onClick={() => navigate(cfg.link_url || "/categories")}
            className="w-full h-full block"
          >
            <img src={cfg.image_url} alt="Promotion" className="w-full h-full object-cover" />
          </button>
          <button
            onClick={handleDismiss}
            className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center justify-center rounded-full z-10 w-[22px] h-[22px] bg-black/40 text-white text-[13px] leading-none"
            aria-label="Fermer"
          >
            ✕
          </button>
        </div>
      ) : (
        <div className="flex items-center h-[48px] w-full bg-destructive">
          <div className="flex items-center px-3 shrink-0">
            <span className="text-white text-[13px] font-bold whitespace-nowrap" style={{ fontFamily: "Georgia, serif" }}>
              Baby Booom
            </span>
          </div>
          <button
            onClick={() => navigate(cfg.link_url || "/categories")}
            className="flex-1 relative flex items-center justify-center overflow-hidden cursor-pointer"
          >
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.18) 50%, transparent 100%)",
                backgroundSize: "200% 100%",
                animation: "shimmer 3s infinite linear",
              }}
            />
            <span
              className="text-white font-bold text-[12px] text-center leading-tight px-2 relative z-10 transition-all duration-400 ease-out"
              style={{
                opacity: msgVisible ? 1 : 0,
                transform: msgVisible ? "translateY(0)" : "translateY(-12px)",
              }}
            >
              {messages[msgIndex]}
            </span>
          </button>
          <div className="flex items-center gap-1 px-2 shrink-0">
            <a href={`tel:+${PHONE_NUMBER_RAW}`} className="text-white shrink-0" onClick={(e) => e.stopPropagation()}>
              <Phone size={14} />
            </a>
            <button
              onClick={handleDismiss}
              className="flex items-center justify-center rounded-full shrink-0 w-[22px] h-[22px] bg-black/25 text-white text-[13px] leading-none"
              aria-label="Fermer"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default HeaderPromoStrip;