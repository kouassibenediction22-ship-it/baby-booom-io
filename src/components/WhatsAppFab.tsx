import { useState } from "react";
import { WhatsAppIcon } from "@/lib/social-icons";
import { MessageCircle, BookOpen } from "lucide-react";
import { trackContact } from "@/lib/meta-pixel";

const WHATSAPP_NUMBER = "2250777645389";

const WhatsAppFab = () => {
  const [open, setOpen] = useState(false);

  const openWhatsApp = (msg: string) => {
    trackContact();
    window.open(
      `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`,
      "_blank"
    );
    setOpen(false);
  };

  return (
    <div className="fixed bottom-20 right-4 z-50 lg:hidden">
      {open && (
        <div className="mb-3 bg-card rounded-2xl shadow-elevated border border-border overflow-hidden animate-scale-in">
          <button
            onClick={() =>
              openWhatsApp(
                "Bonjour Baby Booom Wholesaler, j'ai besoin d'aide avec ma commande."
              )
            }
            className="w-full px-4 py-3 text-sm text-foreground text-left hover:bg-secondary transition-colors flex items-center gap-2"
          >
            <MessageCircle size={14} /> Contacter le service client
          </button>
          <div className="border-t border-border" />
          <button
            onClick={() => {
              setOpen(false);
              window.location.href = "/service-client";
            }}
            className="w-full px-4 py-3 text-sm text-foreground text-left hover:bg-secondary transition-colors flex items-center gap-2"
          >
            <BookOpen size={14} /> Consulter la FAQ
          </button>
        </div>
      )}

      <button
        onClick={() => setOpen(!open)}
        className="bg-amber-100 text-amber-900 px-5 py-3 rounded-full shadow-lg flex items-center gap-2.5 font-medium text-sm active:scale-95 transition-transform"
      >
        <WhatsAppIcon size={20} className="text-wa-green-main" />
        <span>WhatsApp</span>
      </button>
    </div>
  );
};

export default WhatsAppFab;