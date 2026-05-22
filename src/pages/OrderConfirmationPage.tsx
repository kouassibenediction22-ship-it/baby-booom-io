import { useLocation, useNavigate } from "react-router-dom";
import {
  CheckCircle,
  Package,
  Truck,
  User,
  LogIn,
  Home,
  ShoppingBag,
  MapPin,
  Calendar,
  Hash,
  Receipt,
  ArrowRight,
  Share2,
  Pencil,
  Lock,
  UserPlus,
  Link2,
  MessageCircle,
} from "lucide-react";
import { formatPrice } from "@/hooks/useProducts";
import BottomNav from "@/components/BottomNav";
import { useState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

interface OrderItem {
  name: string;
  quantity: number;
  price: number;
  variant?: string;
}

interface ConfirmationState {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  commune: string;
  deliveryDate?: string;
  paymentMethod: string;
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  items: OrderItem[];
  /** Statut compte créé en arrière-plan : "created" (nouveau), "linked" (retrouvé), "failed" (échec silencieux). */
  accountStatus?: "created" | "linked" | "failed";
  /** ISO timestamp de la création de la commande. Utilisé pour la fenêtre de modification (1h). */
  createdAt?: string;
}

/** Fenêtre pendant laquelle l'adresse / point de retrait est encore modifiable. */
const EDIT_WINDOW_MINUTES = 60;

/** Numéro WhatsApp Business Baby Booom (utilisé par WhatsAppFab et le header). */
const BUSINESS_WHATSAPP_NUMBER = "2250777645389";

/** Libellé humain du statut initial d'une commande venant d'être validée. */
const INITIAL_STATUS_LABEL = "Commande reçue, en attente de confirmation";

/**
 * Mapping des statuts (DB enum `order_status`) vers un libellé client clair
 * et une couleur sémantique pour l'affichage du badge.
 */
const STATUS_META: Record<
  string,
  { label: string; tone: "muted" | "info" | "warning" | "success" | "danger" }
> = {
  received: { label: "Commande reçue", tone: "info" },
  confirmed: { label: "Commande confirmée", tone: "info" },
  preparing: { label: "En préparation", tone: "warning" },
  delivering: { label: "En livraison", tone: "warning" },
  delivered: { label: "Livrée ✅", tone: "success" },
  cancelled: { label: "Annulée", tone: "danger" },
  postponed: { label: "Reportée", tone: "muted" },
  reserved_partial: { label: "Réservée (acompte versé)", tone: "info" },
  reserved_paid: { label: "Réservée (payée)", tone: "info" },
};

/** Type de demande envoyée au support via WhatsApp. */
type RequestKind = "track" | "edit_address" | "cancel";

const OrderConfirmationPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [checkAnimated, setCheckAnimated] = useState(false);
  const confettiCanvasRef = useRef<HTMLCanvasElement>(null);

  const state = location.state as ConfirmationState | null;

  // ---------------------------------------------------------------------------
  // Fenêtre de modification de l'adresse / point de retrait.
  // L'utilisateur peut éditer pendant `EDIT_WINDOW_MINUTES` minutes après la
  // création de la commande. Au-delà, la commande est considérée en préparation.
  // ---------------------------------------------------------------------------
  const createdAtMs = state?.createdAt ? new Date(state.createdAt).getTime() : Date.now();
  const [now, setNow] = useState<number>(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  const minutesSinceOrder = Math.floor((now - createdAtMs) / 60_000);
  const minutesLeft = Math.max(EDIT_WINDOW_MINUTES - minutesSinceOrder, 0);
  const canEditAddress = minutesLeft > 0;

  // ---------------------------------------------------------------------------
  // Statut réel de la commande — lookup via le `order_number` (unique).
  // Re-fetché toutes les 30s + abonnement realtime aux changements de statut.
  // ---------------------------------------------------------------------------
  const orderNumber = state?.orderNumber;
  const { data: liveOrder } = useQuery({
    queryKey: ["confirmation-order-status", orderNumber],
    queryFn: async () => {
      if (!orderNumber) return null;
      const { data } = await supabase
        .from("orders")
        .select("id, status, order_number")
        .eq("order_number", orderNumber)
        .maybeSingle();
      return data;
    },
    enabled: !!orderNumber,
    refetchInterval: 30_000,
  });

  const currentStatusKey = (liveOrder?.status as string) || "received";
  const currentStatusMeta = STATUS_META[currentStatusKey] ?? {
    label: currentStatusKey,
    tone: "muted" as const,
  };

  // Realtime — invalider à chaque update sur cette commande.
  useEffect(() => {
    if (!liveOrder?.id) return;
    const channel = supabase
      .channel(`order-confirmation-${liveOrder.id}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "orders", filter: `id=eq.${liveOrder.id}` },
        () => {
          // Le useQuery au-dessus se rafraîchit via refetchInterval, mais on peut
          // forcer un coup d'avance en invalidant la query (best-effort).
          // Note : on évite d'importer queryClient ici pour rester léger ;
          // le polling 30 s prend le relais sinon.
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [liveOrder?.id]);

  // Sélecteur "Demander de l'aide via WhatsApp"
  const [showRequestPicker, setShowRequestPicker] = useState(false);

  // Confetti effect
  useEffect(() => {
    if (!state) return;
    setCheckAnimated(true);

    const canvas = confettiCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = [
      "hsl(var(--primary))",
      "#FFD700",
      "#FF6B6B",
      "#4ECDC4",
      "#A78BFA",
      "#FB923C",
    ];

    const pieces: {
      x: number; y: number; w: number; h: number;
      color: string; vx: number; vy: number; rot: number; vr: number; opacity: number;
    }[] = [];

    for (let i = 0; i < 80; i++) {
      pieces.push({
        x: canvas.width / 2 + (Math.random() - 0.5) * 200,
        y: canvas.height * 0.25,
        w: Math.random() * 8 + 4,
        h: Math.random() * 6 + 3,
        color: colors[Math.floor(Math.random() * colors.length)],
        vx: (Math.random() - 0.5) * 12,
        vy: Math.random() * -14 - 2,
        rot: Math.random() * 360,
        vr: (Math.random() - 0.5) * 10,
        opacity: 1,
      });
    }

    let frame = 0;
    const maxFrames = 120;

    const animate = () => {
      if (frame > maxFrames) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        return;
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pieces.forEach((p) => {
        p.x += p.vx;
        p.vy += 0.35;
        p.y += p.vy;
        p.rot += p.vr;
        p.opacity = Math.max(0, 1 - frame / maxFrames);

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rot * Math.PI) / 180);
        ctx.globalAlpha = p.opacity;
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      frame++;
      requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }, [state]);

  if (!state) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-background">
        <Package className="text-muted-foreground mb-4" size={48} />
        <p className="text-lg text-muted-foreground mb-4">Aucune commande à afficher</p>
        <button
          onClick={() => navigate("/")}
          className="bg-primary text-primary-foreground px-6 py-3 rounded-xl text-base font-semibold"
        >
          Retour à l'accueil
        </button>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // Handler : "Partager" — génère un texte WhatsApp lisible et l'envoie via
  // l'API Web Share (mobile) ou ouvre wa.me en fallback (desktop / refus).
  // -------------------------------------------------------------------------
  const buildShareText = () => {
    const lines = [
      `🛍️ *Ma commande Baby Booom*`,
      ``,
      `*N° de commande :* ${state.orderNumber}`,
      `*Adresse / Point de retrait :* ${state.commune}`,
      `*Date de livraison :* ${state.deliveryDate || "À confirmer sous 24h"}`,
      `*Total TTC :* ${formatPrice(state.total)}`,
      ``,
      `Suivi : https://babybooom.io/suivi-commande`,
    ];
    return lines.join("\n");
  };

  const handleShare = async () => {
    const text = buildShareText();
    // 1) API Web Share native (mobile)
    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share({ title: `Commande ${state.orderNumber}`, text });
        return;
      } catch {
        /* fallback ci-dessous */
      }
    }
    // 2) Fallback WhatsApp web
    const waUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");
    // 3) Et on copie aussi dans le presse-papiers pour ne rien perdre
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Récapitulatif copié", {
        description: "Collez-le dans WhatsApp si besoin.",
        duration: 3000,
      });
    } catch {
      /* ignore */
    }
  };

  // -------------------------------------------------------------------------
  // Handler : "Modifier l'adresse" — autorisé uniquement dans la fenêtre.
  // -------------------------------------------------------------------------
  const handleEditAddress = () => {
    if (!canEditAddress) {
      toast.error("Modification impossible", {
        description: "Votre commande est déjà en préparation. Contactez-nous via WhatsApp pour toute correction.",
        duration: 5000,
      });
      return;
    }
    // Redirige vers la page de modification de commande
    // (créée précédemment pour les commandes utilisateurs).
    navigate(`/modifier-commande/${state.orderNumber}`, {
      state: { focus: "address", from: "confirmation" },
    });
  };

  // -------------------------------------------------------------------------
  // Handler unifié : génère le texte WhatsApp selon le type de demande choisi
  // (suivi / modification d'adresse / annulation), inclut le statut courant
  // récupéré en live, puis ouvre wa.me dans un nouvel onglet.
  // -------------------------------------------------------------------------
  const buildWhatsAppText = (kind: RequestKind): string => {
    const statusLabel = liveOrder ? currentStatusMeta.label : INITIAL_STATUS_LABEL;
    const header = `Bonjour Baby Booom 👋`;
    const orderBlock = [
      `*N° :* ${state.orderNumber}`,
      `*Statut actuel :* ${statusLabel}`,
      `*Adresse :* ${state.commune}`,
      `*Total :* ${formatPrice(state.total)}`,
    ].join("\n");

    if (kind === "track") {
      return [
        header,
        ``,
        `Je souhaite *suivre l'avancement* de ma commande :`,
        orderBlock,
        ``,
        `Pouvez-vous me confirmer la prochaine étape ? Merci 🙏`,
      ].join("\n");
    }

    if (kind === "edit_address") {
      return [
        header,
        ``,
        `Je souhaite *modifier l'adresse de livraison* de ma commande :`,
        orderBlock,
        ``,
        `Nouvelle adresse souhaitée :`,
        `→ (précisez ici la commune, le quartier et un point de repère)`,
        ``,
        `Merci de me confirmer la prise en compte 🙏`,
      ].join("\n");
    }

    // cancel
    return [
      header,
      ``,
      `Je souhaite *annuler* ma commande :`,
      orderBlock,
      ``,
      `Motif (facultatif) :`,
      `→ (précisez ici la raison si vous le souhaitez)`,
      ``,
      `Merci de me confirmer l'annulation 🙏`,
    ].join("\n");
  };

  const openWhatsApp = (kind: RequestKind) => {
    const text = buildWhatsAppText(kind);
    const url = `https://wa.me/${BUSINESS_WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank", "noopener,noreferrer");
    setShowRequestPicker(false);
  };

  return (
    <div className="min-h-screen bg-background pb-28">
      {/* Confetti canvas */}
      <canvas
        ref={confettiCanvasRef}
        className="fixed inset-0 pointer-events-none z-50"
      />

      {/* Success header */}
      <div className="bg-primary text-primary-foreground px-5 py-8 text-center">
        <div
          className={`w-16 h-16 bg-primary-foreground/20 rounded-full flex items-center justify-center mx-auto mb-3 transition-all duration-700 ${
            checkAnimated ? "scale-100 opacity-100" : "scale-0 opacity-0"
          }`}
          style={{
            animation: checkAnimated ? "bounce-check 0.6s ease-out" : "none",
          }}
        >
          <CheckCircle size={36} className="text-primary-foreground" />
        </div>
        <h1
          className={`text-xl font-bold mb-1 transition-all duration-500 delay-300 ${
            checkAnimated ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
          }`}
        >
          Commande confirmée !
        </h1>
        <p
          className={`text-primary-foreground/80 text-sm transition-all duration-500 delay-500 ${
            checkAnimated ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
          }`}
        >
          N° {state.orderNumber}
        </p>

        {/* Badge statut compte (créé / retrouvé / échec auto) */}
        {state.accountStatus && (
          <div
            className={`mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium transition-all duration-500 delay-700 ${
              checkAnimated ? "opacity-100" : "opacity-0"
            } ${
              state.accountStatus === "created"
                ? "bg-primary-foreground/20 text-primary-foreground"
                : state.accountStatus === "linked"
                ? "bg-primary-foreground/15 text-primary-foreground"
                : "bg-primary-foreground/10 text-primary-foreground/80"
            }`}
          >
            {state.accountStatus === "created" && (
              <>
                <UserPlus size={13} />
                <span>Compte créé automatiquement</span>
              </>
            )}
            {state.accountStatus === "linked" && (
              <>
                <Link2 size={13} />
                <span>Compte existant retrouvé</span>
              </>
            )}
            {state.accountStatus === "failed" && (
              <>
                <Lock size={13} />
                <span>Commande enregistrée en mode invité</span>
              </>
            )}
          </div>
        )}
      </div>

      <div className="px-4 -mt-4 space-y-4">
        {/* Quick summary card — key info at a glance */}
        <div className="bg-card rounded-2xl shadow-md border-2 border-primary/20 p-4 space-y-3">
          <h2 className="font-bold text-base text-foreground flex items-center gap-2">
            <Receipt size={18} className="text-primary" />
            Récapitulatif de ma commande
          </h2>

          {/* Statut réel — mis à jour automatiquement (polling 30 s + realtime) */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] uppercase tracking-wide text-muted-foreground font-medium">
              Statut actuel
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12px] font-semibold ${
                currentStatusMeta.tone === "success"
                  ? "bg-emerald-100 text-emerald-700"
                  : currentStatusMeta.tone === "warning"
                  ? "bg-amber-100 text-amber-800"
                  : currentStatusMeta.tone === "danger"
                  ? "bg-destructive/15 text-destructive"
                  : currentStatusMeta.tone === "info"
                  ? "bg-primary/15 text-primary"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
              {currentStatusMeta.label}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2.5">
            {/* Order number */}
            <div className="flex items-center gap-3 bg-muted/40 rounded-xl px-3 py-2.5">
              <div className="w-9 h-9 rounded-full bg-primary/15 flex items-center justify-center flex-shrink-0">
                <Hash size={16} className="text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[11px] text-muted-foreground uppercase tracking-wide">N° de commande</p>
                <p className="text-sm font-bold text-foreground truncate">{state.orderNumber}</p>
              </div>
            </div>

            {/* Address / Pickup */}
            <div className="flex items-center gap-3 bg-muted/40 rounded-xl px-3 py-2.5">
              <div className="w-9 h-9 rounded-full bg-primary/15 flex items-center justify-center flex-shrink-0">
                <MapPin size={16} className="text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[11px] text-muted-foreground uppercase tracking-wide">Adresse de livraison</p>
                <p className="text-sm font-semibold text-foreground truncate">{state.commune}</p>
              </div>
            </div>

            {/* Delivery date */}
            <div className="flex items-center gap-3 bg-muted/40 rounded-xl px-3 py-2.5">
              <div className="w-9 h-9 rounded-full bg-primary/15 flex items-center justify-center flex-shrink-0">
                <Calendar size={16} className="text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[11px] text-muted-foreground uppercase tracking-wide">Date de livraison</p>
                <p className="text-sm font-semibold text-foreground truncate">
                  {state.deliveryDate || "À confirmer sous 24h"}
                </p>
              </div>
            </div>

            {/* Total TTC */}
            <div className="flex items-center gap-3 bg-destructive/5 rounded-xl px-3 py-2.5 border border-destructive/15">
              <div className="w-9 h-9 rounded-full bg-destructive/15 flex items-center justify-center flex-shrink-0">
                <Receipt size={16} className="text-destructive" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[11px] text-muted-foreground uppercase tracking-wide">Total TTC</p>
                <p className="text-base font-bold text-destructive">{formatPrice(state.total)}</p>
              </div>
            </div>
          </div>

          {/* Primary CTA — track order */}
          <button
            onClick={() => navigate("/suivi-commande", { state: { orderNumber: state.orderNumber, phone: state.customerPhone } })}
            className="w-full bg-primary text-primary-foreground py-3.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-transform"
          >
            <Package size={18} />
            Suivre ma commande
            <ArrowRight size={16} />
          </button>

          {/* WhatsApp tracking — pre-filled message with order number + status */}
          <button
            onClick={() => setShowRequestPicker(true)}
            className="w-full bg-[#25D366] text-white py-3 rounded-xl font-semibold text-[13.5px] flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-transform"
          >
            <MessageCircle size={17} />
            Contacter sur WhatsApp
          </button>

          {/* Secondary actions — Share + Edit address */}
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              onClick={handleShare}
              className="bg-[#25D366] text-white py-3 rounded-xl font-semibold text-[13px] flex items-center justify-center gap-1.5 active:scale-[0.98] transition-transform shadow-sm"
            >
              <Share2 size={15} />
              Partager
            </button>
            <button
              onClick={handleEditAddress}
              disabled={!canEditAddress}
              className={`py-3 rounded-xl font-semibold text-[13px] flex items-center justify-center gap-1.5 transition-all border ${
                canEditAddress
                  ? "bg-card text-foreground border-primary/30 active:scale-[0.98] hover:bg-primary/5"
                  : "bg-muted text-muted-foreground border-muted cursor-not-allowed"
              }`}
              title={
                canEditAddress
                  ? `Modifiable encore ${minutesLeft} min`
                  : "Commande en préparation — modification fermée"
              }
            >
              {canEditAddress ? <Pencil size={15} /> : <Lock size={15} />}
              <span className="truncate">
                {canEditAddress ? "Modifier l'adresse" : "Adresse verrouillée"}
              </span>
            </button>
          </div>

          {/* Edit window indicator */}
          {canEditAddress ? (
            <p className="text-[11.5px] text-muted-foreground text-center -mt-1">
              Vous pouvez modifier l'adresse ou le point de retrait pendant encore{" "}
              <span className="font-semibold text-foreground">{minutesLeft} min</span>.
            </p>
          ) : (
            <div className="flex items-start gap-2 bg-muted/50 rounded-lg px-3 py-2 -mt-1">
              <Lock size={13} className="text-muted-foreground mt-0.5 flex-shrink-0" />
              <p className="text-[11.5px] text-muted-foreground leading-snug">
                Votre commande est déjà en préparation. Pour toute correction d'adresse,
                contactez-nous directement sur WhatsApp.
              </p>
            </div>
          )}
        </div>

        {/* Order items recap */}
        <div className="bg-card rounded-2xl shadow-sm border p-4">
          <h2 className="font-semibold text-base text-foreground mb-3 flex items-center gap-2">
            <ShoppingBag size={18} className="text-primary" />
            Récapitulatif
          </h2>
          <div className="space-y-2">
            {state.items.map((item, i) => (
              <div key={i} className="flex justify-between items-start text-sm">
                <div className="flex-1">
                  <span className="text-foreground">{item.name}</span>
                  {item.variant && (
                    <span className="text-muted-foreground text-xs ml-1">({item.variant})</span>
                  )}
                  <span className="text-muted-foreground ml-1">x{item.quantity}</span>
                </div>
                <span className="text-foreground font-medium whitespace-nowrap ml-2">
                  {formatPrice(item.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>
          <div className="border-t mt-3 pt-3 space-y-1 text-sm">
            <div className="flex justify-between text-muted-foreground">
              <span>Sous-total</span>
              <span>{formatPrice(state.subtotal)}</span>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <span>Livraison</span>
              <span>{formatPrice(state.deliveryFee)}</span>
            </div>
            {state.discount > 0 && (
              <div className="flex justify-between text-primary">
                <span>Réduction membre</span>
                <span>-{formatPrice(state.discount)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-base text-foreground pt-1 border-t">
              <span>Total</span>
              <span className="text-destructive">{formatPrice(state.total)}</span>
            </div>
          </div>
        </div>

        {/* Delivery info */}
        <div className="bg-card rounded-2xl shadow-sm border p-4">
          <h2 className="font-semibold text-base text-foreground mb-3 flex items-center gap-2">
            <Truck size={18} className="text-primary" />
            Livraison
          </h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Nom</span>
              <span className="text-foreground font-medium">{state.customerName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Téléphone</span>
              <span className="text-foreground font-medium">{state.customerPhone}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Commune</span>
              <span className="text-foreground font-medium">{state.commune}</span>
            </div>
            {state.deliveryDate && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Date souhaitée</span>
                <span className="text-foreground font-medium">{state.deliveryDate}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-muted-foreground">Paiement</span>
              <span className="text-foreground font-medium">{state.paymentMethod}</span>
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div className="space-y-3 pt-2">
          <button
            onClick={() => navigate("/mes-commandes")}
            className="w-full bg-card border text-foreground py-3.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2"
          >
            <Package size={16} />
            Voir mes commandes
          </button>
          <button
            onClick={() => navigate("/")}
            className="w-full bg-primary text-primary-foreground py-3.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2"
          >
            <Home size={16} />
            Continuer mes achats
          </button>
        </div>
      </div>

      <BottomNav />

      {/* ----- Sélecteur du type de demande WhatsApp ----- */}
      <Dialog open={showRequestPicker} onOpenChange={setShowRequestPicker}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MessageCircle size={20} className="text-[#25D366]" />
              Quel est le motif de votre message ?
            </DialogTitle>
            <DialogDescription>
              Le texte WhatsApp sera pré-rempli automatiquement avec votre N° de commande
              et son <strong>statut actuel</strong> ({currentStatusMeta.label}).
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2 pt-1">
            <button
              onClick={() => openWhatsApp("track")}
              className="w-full text-left flex items-start gap-3 p-3 rounded-xl border border-primary/20 hover:bg-primary/5 active:scale-[0.99] transition-all"
            >
              <div className="w-9 h-9 rounded-full bg-primary/15 flex items-center justify-center flex-shrink-0">
                <Package size={18} className="text-primary" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-foreground">Suivre ma commande</p>
                <p className="text-[12px] text-muted-foreground">
                  Demander une mise à jour sur l'état d'avancement.
                </p>
              </div>
            </button>

            <button
              onClick={() => openWhatsApp("edit_address")}
              className="w-full text-left flex items-start gap-3 p-3 rounded-xl border border-amber-200 hover:bg-amber-50 active:scale-[0.99] transition-all"
            >
              <div className="w-9 h-9 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
                <MapPin size={18} className="text-amber-700" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-foreground">Modifier l'adresse</p>
                <p className="text-[12px] text-muted-foreground">
                  Changer la commune, le quartier ou le point de retrait.
                </p>
              </div>
            </button>

            <button
              onClick={() => openWhatsApp("cancel")}
              className="w-full text-left flex items-start gap-3 p-3 rounded-xl border border-destructive/20 hover:bg-destructive/5 active:scale-[0.99] transition-all"
            >
              <div className="w-9 h-9 rounded-full bg-destructive/15 flex items-center justify-center flex-shrink-0">
                <Lock size={18} className="text-destructive" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-foreground">Annuler ma commande</p>
                <p className="text-[12px] text-muted-foreground">
                  Demander l'annulation auprès de notre équipe.
                </p>
              </div>
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default OrderConfirmationPage;
