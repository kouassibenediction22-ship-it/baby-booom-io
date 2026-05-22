import { useState, useRef, useEffect } from "react";
import { House, User, ShoppingCart, Search, X, ChevronRight, Info, Bookmark, Settings, Package, Minus, Plus, Truck, ArrowLeft, Loader2, CheckCircle2, LogOut } from "lucide-react";
import { toast } from "sonner";
import { trackSearch } from "@/lib/meta-pixel";
import { getCategoryIcon } from "@/lib/category-icons";
import { useLocation, useNavigate } from "react-router-dom";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/hooks/useAuth";
import { categories } from "@/data/categories";
import { formatPrice } from "@/hooks/useProducts";
import DeliveryOptionsSheet from "@/components/DeliveryOptionsSheet";
import CartDeliveryZoneSelector from "@/components/CartDeliveryZoneSelector";
import { useCartDeliveryZone } from "@/hooks/useCartDeliveryZone";
import { sheetMobileFullStyle } from "@/lib/sheet-layout";
import { detectColisType } from "@/utils/deliveryFees";
import { cartHasAnyFreeDelivery, isFreeDeliveryCommune } from "@/lib/free-delivery";
import GoogleAuthButton from "@/components/GoogleAuthButton";

/* ── custom "hamburger + search" icon ── */
const ExploreIcon = () => (
  <svg
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className="text-black"
  >
    {/* 3 hamburger lines */}
    <line x1="3" y1="5" x2="21" y2="5" />
    <line x1="3" y1="12" x2="21" y2="12" />
    <line x1="3" y1="19" x2="21" y2="19" />
    {/* search lens centered, masking middle line */}
    <circle cx="12" cy="12" r="4" fill="white" />
    <circle cx="12" cy="12" r="4" />
    <line x1="15" y1="15" x2="17.5" y2="17.5" />
  </svg>
);

/* ── Overlay ──
 * Scrim transparent : capte uniquement les clics extérieurs pour fermer le
 * sheet, sans assombrir le contenu sous-jacent (demande UX : pas d'effet
 * d'assombrissement derrière les bandes des onglets du header bas). */
const Overlay = ({ onClick }: { onClick: () => void }) => (
  <div
    className="fixed inset-0 z-overlay bg-transparent"
    onClick={onClick}
    aria-hidden="true"
  />
);

/* ── Sheet shell ── */
const Sheet = ({
  open,
  onClose,
  children,
  id,
  labelledBy,
}: {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  id?: string;
  labelledBy?: string;
}) => {
  const sheetRef = useRef<HTMLDivElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; }, [onClose]);
  const [dragOffset, setDragOffset] = useState(0);
  const dragStartY = useRef<number | null>(null);
  const dragStartX = useRef<number | null>(null);
  const dragging = useRef(false);
  const dragLocked = useRef<"vertical" | "horizontal" | null>(null);
  const DRAG_ACTIVATION = 8;       // px avant d'activer le glisser
  const DRAG_CLOSE_THRESHOLD = 100; // px pour fermer

  // Sélecteur d'éléments focalisables
  const FOCUSABLE_SELECTOR =
    'a[href], area[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), iframe, object, embed, [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';

  const getFocusable = (): HTMLElement[] => {
    const root = sheetRef.current;
    if (!root) return [];
    return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
      (el) => !el.hasAttribute("disabled") && el.offsetParent !== null
    );
  };

  useEffect(() => {
    if (!open) return;
    setDragOffset(0);

    // Mémorise le déclencheur pour restaurer le focus à la fermeture
    previouslyFocused.current = document.activeElement as HTMLElement | null;

    // Focus initial sur le premier élément focalisable (ou le conteneur)
    requestAnimationFrame(() => {
      const focusables = getFocusable();
      if (focusables.length > 0) {
        focusables[0].focus();
      } else {
        sheetRef.current?.focus();
      }
    });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab") return;

      const focusables = getFocusable();
      if (focusables.length === 0) {
        e.preventDefault();
        sheetRef.current?.focus();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement as HTMLElement | null;
      const insideSheet = sheetRef.current?.contains(active ?? null);

      if (!insideSheet) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
        return;
      }
      if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      // Restaure le focus sur l'élément déclencheur
      const prev = previouslyFocused.current;
      if (prev && typeof prev.focus === "function") {
        prev.focus();
      }
    };
    // IMPORTANT : on n'inclut volontairement PAS `onClose` dans les deps,
    // sinon chaque re-render parent (ex : frappe clavier dans un input du sheet)
    // recrée l'effet, refocus l'élément précédent et vole le focus à l'input
    // — bug bloquant qui empêchait l'utilisateur de taper plus d'un caractère.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  if (!open) return null;

  const onTouchStart = (e: React.TouchEvent) => {
    // On n'arme le drag-to-close que si le contenu est tout en haut.
    // Sinon le geste appartient au scroll interne du panneau.
    const root = sheetRef.current;
    if (root && root.scrollTop > 0) {
      dragging.current = false;
      dragLocked.current = null;
      return;
    }
    dragStartY.current = e.touches[0].clientY;
    dragStartX.current = e.touches[0].clientX;
    dragging.current = true;
    dragLocked.current = null;
  };
  const onTouchMove = (e: React.TouchEvent) => {
    if (!dragging.current || dragStartY.current == null || dragStartX.current == null) return;
    const dy = e.touches[0].clientY - dragStartY.current;
    const dx = e.touches[0].clientX - dragStartX.current;

    // Tant qu'on n'a pas dépassé le seuil, on observe la direction dominante.
    if (dragLocked.current == null) {
      if (Math.abs(dy) < DRAG_ACTIVATION && Math.abs(dx) < DRAG_ACTIVATION) return;
      // Direction horizontale dominante → on annule (laisse passer carousels/swipes).
      if (Math.abs(dx) > Math.abs(dy)) {
        dragging.current = false;
        dragLocked.current = "horizontal";
        return;
      }
      // Mouvement vers le haut depuis le sommet → c'est un scroll, pas un close.
      if (dy < 0) {
        dragging.current = false;
        dragLocked.current = "horizontal";
        return;
      }
      dragLocked.current = "vertical";
    }
    // Si le contenu s'est mis à scroller entre-temps, on relâche le drag.
    const root = sheetRef.current;
    if (root && root.scrollTop > 0) {
      dragging.current = false;
      setDragOffset(0);
      return;
    }
    if (dy > 0) setDragOffset(dy - DRAG_ACTIVATION);
  };
  const onTouchEnd = () => {
    if (!dragging.current) return;
    dragging.current = false;
    dragLocked.current = null;
    if (dragOffset > DRAG_CLOSE_THRESHOLD) {
      onClose();
    } else {
      setDragOffset(0);
    }
    dragStartY.current = null;
    dragStartX.current = null;
  };

  return (
    <>
      <Overlay onClick={onClose} />
      <div
        ref={sheetRef}
        id={id}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        style={{
          ...sheetMobileFullStyle,
          transform: dragOffset ? `translateY(${dragOffset}px)` : undefined,
          transition: dragging.current ? "none" : "transform 0.25s ease",
        }}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        className="fixed left-0 right-0 z-drawer bg-white rounded-t-[20px] shadow-elevated animate-in slide-in-from-bottom duration-300 overflow-y-auto overscroll-contain lg:hidden focus:outline-none"
      >
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-border" />
        </div>
        {children}
      </div>
    </>
  );
};

/* ── Main component ── */
interface BottomNavProps {
  /** Cache la barre visuelle du BottomNav, en gardant les sheets opérationnels.
   *  Utilisé sur les pages qui ont leur propre barre d'actions (ex. ProductPage). */
  hideBar?: boolean;
}
const BottomNav = ({ hideBar = false }: BottomNavProps = {}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { totalItems, totalPrice, items, removeFromCart, updateQuantity, clearCart } = useCart();
  const { isAdmin, user, signIn, signUp, signOut } = useAuth();

  // Inline auth state for the mobile account sheet — mirrors desktop AccountPanel UX.
  const [authView, setAuthView] = useState<"menu" | "login" | "signup">("menu");
  const [authIdentifier, setAuthIdentifier] = useState("");
  const [authFullName, setAuthFullName] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Phone→synthetic email helpers (same scheme as DesktopHoverBand AccountPanel).
  const _phoneToEmail = (raw: string) => `bb${raw.replace(/\D/g, "")}@phone.babybooom.io`;
  const _phoneToPassword = (raw: string) => `BB!${raw.replace(/\D/g, "")}#v1`;
  const _isEmail = (s: string) => /\S+@\S+\.\S+/.test(s.trim());

  const handleMobileSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!authIdentifier.trim()) return;
    setAuthBusy(true);
    const email = _isEmail(authIdentifier) ? authIdentifier.trim() : _phoneToEmail(authIdentifier);
    const password = _isEmail(authIdentifier) ? "BB!email#v1" : _phoneToPassword(authIdentifier);
    const { error } = await signIn(email, password);
    setAuthBusy(false);
    if (error) {
      setAuthError("Numéro inconnu. Inscrivez-vous d'abord.");
    } else {
      setAuthView("menu");
      setAuthIdentifier("");
    }
  };

  const handleMobileSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!authFullName.trim() || !authIdentifier.trim()) return;
    setAuthBusy(true);
    const email = _isEmail(authIdentifier) ? authIdentifier.trim() : _phoneToEmail(authIdentifier);
    const password = _isEmail(authIdentifier) ? "BB!email#v1" : _phoneToPassword(authIdentifier);
    const { error } = await signUp(email, password, authFullName.trim());
    if (error && !/already/i.test(error.message || "")) {
      setAuthBusy(false);
      setAuthError(error.message || "Erreur lors de l'inscription.");
      return;
    }
    await signIn(email, password);
    setAuthBusy(false);
    setAuthView("menu");
    setAuthFullName("");
    setAuthIdentifier("");
  };

  const [exploreOpen, setExploreOpen] = useState(false);
  const [cartSheetOpen, setCartSheetOpen] = useState(false);
  const [accountSheetOpen, setAccountSheetOpen] = useState(false);
  const [deliverySheetOpen, setDeliverySheetOpen] = useState(false);
  const [deliveryHideKeys, setDeliveryHideKeys] = useState<("recuperation" | "livraison" | "expedition" | "reservation")[] | undefined>(undefined);
  const [deliveryAutoOpenFirst, setDeliveryAutoOpenFirst] = useState(false);
  const [exploreTab, setExploreTab] = useState<"search" | "categories">("search");
  const [searchQuery, setSearchQuery] = useState("");
  const [bouncingKey, setBouncingKey] = useState<string | null>(null);
  const [orderOpening, setOrderOpening] = useState(false);
  const [cartBump, setCartBump] = useState(false);
  const prevTotalItems = useRef(totalItems);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  useEffect(() => {
    const open = () => setCheckoutOpen(true);
    const close = () => setCheckoutOpen(false);
    window.addEventListener("open-checkout-drawer", open);
    window.addEventListener("open-cart-sheet", open);
    window.addEventListener("open-delivery-sheet", open);
    window.addEventListener("checkout-drawer-opened", open);
    window.addEventListener("close-checkout-drawer", close);
    return () => {
      window.removeEventListener("open-checkout-drawer", open);
      window.removeEventListener("open-cart-sheet", open);
      window.removeEventListener("open-delivery-sheet", open);
      window.removeEventListener("checkout-drawer-opened", open);
      window.removeEventListener("close-checkout-drawer", close);
    };
  }, []);

  useEffect(() => {
    if (totalItems > prevTotalItems.current) {
      setCartBump(true);
      const t = setTimeout(() => setCartBump(false), 500);
      prevTotalItems.current = totalItems;
      return () => clearTimeout(t);
    }
    prevTotalItems.current = totalItems;
  }, [totalItems]);

  const isActive = (path: string) => location.pathname === path;

  // Permet à d'autres pages (ex. ProductPage > « Acheter maintenant ») d'ouvrir
  // la feuille de livraison avec une configuration personnalisée.
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail as
        | {
            hideKeys?: ("recuperation" | "livraison" | "expedition" | "reservation")[];
            autoOpenFirst?: boolean;
          }
        | undefined;
      setDeliveryHideKeys(detail?.hideKeys);
      setDeliveryAutoOpenFirst(Boolean(detail?.autoOpenFirst));
      setDeliverySheetOpen(true);
    };
    window.addEventListener("open-delivery-sheet", handler as EventListener);
    return () => window.removeEventListener("open-delivery-sheet", handler as EventListener);
  }, []);

  // Ouvrir la feuille Panier ou la feuille Explorer depuis n'importe quelle page.
  useEffect(() => {
    const openCart = () => {
      setExploreOpen(false);
      setAccountSheetOpen(false);
      setDeliverySheetOpen(false);
      // Cart is now handled by the global CheckoutDrawer (right-side slide-over).
    };
    const openExplore = () => {
      setCartSheetOpen(false);
      setAccountSheetOpen(false);
      setDeliverySheetOpen(false);
      setExploreOpen(true);
    };
    const openAccount = () => {
      setCartSheetOpen(false);
      setExploreOpen(false);
      setDeliverySheetOpen(false);
      setAccountSheetOpen(true);
    };
    window.addEventListener("open-cart-sheet", openCart);
    window.addEventListener("open-explore-sheet", openExplore);
    window.addEventListener("open-account-sheet", openAccount);
    return () => {
      window.removeEventListener("open-cart-sheet", openCart);
      window.removeEventListener("open-explore-sheet", openExplore);
      window.removeEventListener("open-account-sheet", openAccount);
    };
  }, []);

  const subtotal = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const cartColisType = detectColisType(
    items.map((i) => ({ product: i.product, quantity: i.quantity })),
  );
  const { matchedFee, zone } = useCartDeliveryZone();
  const baseFee = matchedFee ? (cartColisType === "petit" ? matchedFee.petit : matchedFee.gros) : 0;
  const freeDeliveryEligible =
    items.length > 0 && cartHasAnyFreeDelivery(items) && isFreeDeliveryCommune(zone?.commune);
  const deliveryFee = freeDeliveryEligible ? 0 : baseFee;
  const grandTotal = subtotal + deliveryFee;

  const navButtons: {
    key: "home" | "account" | "explore" | "cart";
    label: string;
    icon: React.ReactNode;
    activeIcon: React.ReactNode;
    badge?: number;
  }[] = [
    {
      key: "home",
      label: "Accueil",
      icon: <House size={24} strokeWidth={2} className="text-black" />,
      activeIcon: <House size={24} strokeWidth={2} className="text-black" />,
    },
    {
      key: "account",
      label: user ? "Mon compte" : "Se connecter",
      icon: <User size={22} strokeWidth={2.5} className="text-black" />,
      activeIcon: <User size={22} strokeWidth={2.5} fill="currentColor" className="text-black" />,
    },
    {
      key: "explore",
      label: "Explorer",
      icon: <ExploreIcon />,
      activeIcon: <ExploreIcon />,
    },
    {
      key: "cart",
      label: totalItems > 0 ? `${totalItems} commande${totalItems > 1 ? "s" : ""}` : "Commander",
      icon: <ShoppingCart size={22} strokeWidth={2} className="text-black" />,
      activeIcon: <ShoppingCart size={22} strokeWidth={2.4} className="text-black" />,
      badge: totalItems > 0 ? totalItems : undefined,
    },
  ];

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleNavClick = (key: string) => {
    setBouncingKey(key);
    setTimeout(() => setBouncingKey(null), 300);
    // Exclusion mutuelle : un seul sheet ouvert à la fois — on ferme
    // toujours les autres avant d'ouvrir le nouveau pour éviter le
    // chevauchement entre les bandes des onglets du header bas.
    setExploreOpen(false);
    setAccountSheetOpen(false);
    setDeliverySheetOpen(false);
    setCartSheetOpen(false);
    if (key === "home") {
      if (location.pathname === "/") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        navigate("/");
      }
    } else if (key === "account") {
      setAccountSheetOpen(true);
    } else if (key === "explore") {
      setExploreTab("search");
      setExploreOpen(true);
    } else if (key === "cart") {
      window.dispatchEvent(new CustomEvent("open-checkout-drawer"));
    }
  };

  return (
    <>
      {/* ── Bottom Nav Bar ── */}
      {(() => {
        const anySheetOpen = exploreOpen || cartSheetOpen || accountSheetOpen || deliverySheetOpen || checkoutOpen;
        return (
      <nav
        aria-hidden={hideBar || anySheetOpen}
        className={`fixed bottom-0 left-0 right-0 z-header h-[58px] bg-white shadow-card flex justify-around items-center pb-safe lg:hidden transition-transform duration-300 ease-out ${
          hideBar ? "hidden" : ""
        } ${anySheetOpen ? "translate-y-full pointer-events-none" : "translate-y-0"}`}
      >
        {navButtons.map((btn) => {
          const active =
            btn.key === "cart" ? cartSheetOpen :
            btn.key === "explore" ? exploreOpen :
            btn.key === "account" ? accountSheetOpen :
            btn.key === "home" ? isActive("/") :
            false;

          const sheetId =
            btn.key === "cart" ? "bottomnav-sheet-cart" :
            btn.key === "explore" ? "bottomnav-sheet-explore" :
            btn.key === "account" ? "bottomnav-sheet-account" :
            undefined;

          return (
            <button
              key={btn.key}
              onClick={() => handleNavClick(btn.key)}
              aria-label={btn.label}
              aria-current={active ? "page" : undefined}
              aria-haspopup={sheetId ? "dialog" : undefined}
              aria-expanded={sheetId ? active : undefined}
              aria-controls={sheetId}
              className="flex flex-col items-center gap-0.5 relative select-none group/nav rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              <div className="relative">
                <div
                  className={`flex items-center justify-center transition-all duration-200 rounded-2xl px-[14px] py-1.5 ${
                    active
                      ? "text-black"
                      : "text-black group-hover/nav:bg-[#FFD700]/30 group-active/nav:bg-[#FFD700]/40"
                  } ${bouncingKey === btn.key ? "animate-[bounce-icon_0.3s_ease-out]" : ""}`}
                  style={active ? { backgroundColor: "#FFD700" } : undefined}
                >
                  {active ? btn.activeIcon : btn.icon}
                </div>
                {btn.badge && (
                  <span
                    className={`absolute -top-1 -right-0.5 text-accent-gold-foreground text-[9px] font-bold rounded-full w-4 h-4 flex items-center justify-center bg-accent-gold ${
                      btn.key === "cart" && cartBump ? "animate-cart-bump" : ""
                    }`}
                  >
                    {btn.badge}
                  </span>
                )}
              </div>
              <span
                className="text-[10px] font-bold transition-colors text-black"
              >
                {btn.label}
              </span>
            </button>
          );
        })}
      </nav>
        );
      })()}

      {/* ── Explorer Sheet ── */}
      <Sheet open={exploreOpen} onClose={() => setExploreOpen(false)}>
        <div className="px-4 pb-2 flex items-center gap-3 bg-white">
          <button onClick={() => setExploreOpen(false)} className="text-muted-foreground" aria-label="Fermer">
            <X size={20} />
          </button>
          <span className="text-[16px] font-bold text-foreground">Explorer</span>
        </div>

        {(
          <div className="pb-4">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => {
                  setExploreOpen(false);
                  navigate(`/categories?cat=${cat.slug}`);
                }}
                className="w-full flex items-center gap-3 px-5 py-3 text-left border-b border-border last:border-0 hover:bg-secondary transition-colors"
              >
                <span className="text-muted-foreground">{getCategoryIcon(cat.icon, 18)}</span>
                <span className="flex-1 text-sm font-medium text-foreground">{cat.name}</span>
                <ChevronRight size={16} className="text-border" />
              </button>
            ))}

            <div className="border-t border-border mt-1">
              <button
                onClick={() => { setExploreOpen(false); navigate("/a-propos"); }}
                className="w-full flex items-center gap-3 px-5 py-3 text-left hover:bg-secondary transition-colors"
              >
                <Info size={18} className="text-primary" />
                <span className="flex-1 text-sm font-medium text-foreground">À propos</span>
                <ChevronRight size={16} className="text-border" />
              </button>
            </div>
          </div>
        )}
      </Sheet>

      {/* ── Cart Sheet ── */}
      <Sheet open={cartSheetOpen} onClose={() => setCartSheetOpen(false)} id="bottomnav-sheet-cart" labelledBy="bottomnav-sheet-cart-title">
        {/* Header identique à DeliveryOptionsSheet : flèche + titre fin */}
        <div className="flex items-center gap-4 px-5 pt-3 pb-5">
          <button
            onClick={() => setCartSheetOpen(false)}
            aria-label="Retour"
            className="text-black"
          >
            <ArrowLeft size={26} strokeWidth={2.2} />
          </button>
          <h2 id="bottomnav-sheet-cart-title" className="text-[22px] font-normal text-black">
            Mon panier
          </h2>
        </div>

        {items.length === 0 ? (
          <div className="px-5 pb-8 pt-2">
            <p className="text-[15px] text-muted-foreground mb-6">
              Votre panier est vide.
            </p>
            <button
              onClick={() => { setCartSheetOpen(false); navigate("/"); }}
              className="w-full bg-black text-white text-[17px] font-medium py-4 rounded-full transition-all active:scale-[0.98]"
            >
              Explorer les produits
            </button>
          </div>
        ) : (
          <div className="px-5 pb-6">
            <p className="text-[14px] text-gray-500 mb-4">
              Sélectionnez les produits du panier que vous souhaitez réserver.
            </p>

            <div className="space-y-2.5 max-h-[42vh] overflow-y-auto pr-0.5">
              {items.map((item) => {
                const unit = item.product.price;
                const lineTotal = unit * item.quantity;
                return (
                  <div
                    key={item.product.id}
                    className="w-full flex items-center gap-3 rounded-xl border border-black bg-gray-50 px-3 py-3 text-left"
                  >
                    {/* Case cochée (visuel) */}
                    <div className="w-[22px] h-[22px] rounded-md border-2 bg-black border-black flex items-center justify-center shrink-0">
                      <CheckCircle2 size={16} className="text-white" strokeWidth={3} />
                    </div>

                    {/* Image produit */}
                    {item.product.image ? (
                      <img
                        src={item.product.image}
                        alt={item.product.name}
                        className="w-[52px] h-[52px] rounded-lg object-cover bg-gray-100 shrink-0"
                      />
                    ) : (
                      <div className="w-[52px] h-[52px] rounded-lg bg-gray-100 shrink-0 flex items-center justify-center">
                        <Package size={22} className="text-muted-foreground" />
                      </div>
                    )}

                    {/* Nom + détail quantité × prix unitaire */}
                    <div className="flex-1 min-w-0">
                      <p className="text-[14.5px] text-black leading-tight line-clamp-2">
                        {item.product.name}
                      </p>
                      <p className="text-[12.5px] text-gray-500 mt-1">
                        {item.quantity} × {unit.toLocaleString("fr-FR")} F
                      </p>
                    </div>

                    {/* Total ligne */}
                    <p className="text-[14px] font-semibold text-black tabular-nums shrink-0">
                      {lineTotal.toLocaleString("fr-FR")} F
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Sélecteur de zone de livraison */}
            <div className="mt-5">
              <CartDeliveryZoneSelector colisType={cartColisType} />
            </div>

            {/* Récap gris arrondi */}
            <div className="mt-4 rounded-xl bg-gray-50 px-4 py-3 space-y-1.5">
              <div className="flex items-baseline justify-between">
                <p className="text-[13.5px] text-gray-600">
                  Sous-total ({totalItems} article{totalItems > 1 ? "s" : ""})
                </p>
                <p className="text-[14px] text-black tabular-nums">
                  {subtotal.toLocaleString("fr-FR")} F
                </p>
              </div>
              <div className="flex items-baseline justify-between">
                <p className="text-[13.5px] text-gray-600">Livraison</p>
                <p className="text-[14px] text-black tabular-nums">
                  {matchedFee ? `${deliveryFee.toLocaleString("fr-FR")} F` : "À choisir"}
                </p>
              </div>
              <div className="flex items-baseline justify-between pt-1.5 border-t border-gray-200">
                <p className="text-[14px] font-semibold text-black">Total</p>
                <p className="text-[17px] font-semibold text-black tabular-nums">
                  {grandTotal.toLocaleString("fr-FR")} F
                </p>
              </div>
            </div>

            {/* Bouton noir arrondi pleine largeur — "Continuer" */}
            <button
              disabled={orderOpening}
              onClick={() => {
                if (orderOpening) return;
                setOrderOpening(true);
                toast.loading("Ouverture des options de livraison…", { id: "open-delivery" });
                setCartSheetOpen(false);
                setDeliveryHideKeys(["recuperation"]);
                setDeliveryAutoOpenFirst(false);
                setTimeout(() => {
                  setDeliverySheetOpen(true);
                  toast.dismiss("open-delivery");
                  setOrderOpening(false);
                }, 250);
              }}
              className="mt-5 w-full bg-black text-white text-[17px] font-medium py-4 rounded-full transition-all active:scale-[0.98] disabled:opacity-70 flex items-center justify-center gap-2"
            >
              {orderOpening && <Loader2 size={18} className="animate-spin" />}
              {orderOpening ? "Chargement…" : "Continuer"}
            </button>
          </div>
        )}
      </Sheet>

      {/* ── Account Sheet ── */}
      <Sheet open={accountSheetOpen} onClose={() => setAccountSheetOpen(false)} id="bottomnav-sheet-account" labelledBy="bottomnav-sheet-account-title">
        <div className="px-4 pb-2 flex items-center justify-between">
          <h3 id="bottomnav-sheet-account-title" className="text-[16px] font-bold text-foreground">
            {authView === "login" ? "Se connecter" : authView === "signup" ? "Créer un compte" : "Mon Compte"}
          </h3>
          <button onClick={() => setAccountSheetOpen(false)} className="text-muted-foreground">
            <X size={20} />
          </button>
        </div>

        <div className="pb-4">
          {/* ── Auth block (mirrors desktop AccountPanel) ── */}
          {!user && authView === "menu" && (
            <div className="px-4 pt-1 pb-3 space-y-2.5 border-b border-border mb-2">
              <button
                onClick={() => { setAuthError(null); setAuthView("login"); }}
                className="w-full rounded-full bg-[#1a1a2e] text-white text-[15px] font-semibold py-3 active:scale-[0.98] transition-transform"
              >
                Se connecter
              </button>
              <button
                onClick={() => { setAuthError(null); setAuthView("signup"); }}
                className="w-full rounded-full bg-accent-gold text-[#5a3a00] text-[15px] font-semibold py-3 active:scale-[0.98] transition-transform"
              >
                S'inscrire
              </button>
              <div className="flex items-center gap-2 text-[11px] text-muted-foreground pt-1">
                <span className="flex-1 h-px bg-border" />ou<span className="flex-1 h-px bg-border" />
              </div>
              <GoogleAuthButton />
            </div>
          )}

          {!user && authView === "login" && (
            <form onSubmit={handleMobileSignIn} className="px-4 pt-1 pb-4 space-y-3 border-b border-border mb-2">
              <button
                type="button"
                onClick={() => { setAuthError(null); setAuthView("menu"); }}
                className="text-[13px] text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
              >
                <ArrowLeft size={14} /> Retour
              </button>
              <input
                type="text"
                inputMode="tel"
                placeholder="Numéro WhatsApp ou téléphone"
                value={authIdentifier}
                onChange={(e) => setAuthIdentifier(e.target.value)}
                className="w-full rounded-lg border border-border px-4 py-3 text-[15px] focus:outline-none focus:ring-2 focus:ring-primary/40"
                required
              />
              {authError && <p className="text-[12px] text-destructive">{authError}</p>}
              <button
                type="submit"
                disabled={authBusy}
                className="w-full rounded-full bg-[#3a6a8f] text-white text-[15px] font-semibold py-3 disabled:opacity-60"
              >
                {authBusy ? "Connexion…" : "Se connecter"}
              </button>
              <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                <span className="flex-1 h-px bg-border" />ou<span className="flex-1 h-px bg-border" />
              </div>
              <GoogleAuthButton />
              <p className="text-center text-[12px] text-muted-foreground">
                Pas encore de compte ?{" "}
                <button type="button" onClick={() => { setAuthError(null); setAuthView("signup"); }} className="text-primary font-semibold">
                  S'inscrire
                </button>
              </p>
            </form>
          )}

          {!user && authView === "signup" && (
            <form onSubmit={handleMobileSignUp} className="px-4 pt-1 pb-4 space-y-3 border-b border-border mb-2">
              <button
                type="button"
                onClick={() => { setAuthError(null); setAuthView("menu"); }}
                className="text-[13px] text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
              >
                <ArrowLeft size={14} /> Retour
              </button>
              <input
                type="text"
                placeholder="Nom complet"
                value={authFullName}
                onChange={(e) => setAuthFullName(e.target.value)}
                className="w-full rounded-lg border border-border px-4 py-3 text-[15px] focus:outline-none focus:ring-2 focus:ring-primary/40"
                required
              />
              <input
                type="text"
                inputMode="tel"
                placeholder="Numéro WhatsApp ou téléphone"
                value={authIdentifier}
                onChange={(e) => setAuthIdentifier(e.target.value)}
                className="w-full rounded-lg border border-border px-4 py-3 text-[15px] focus:outline-none focus:ring-2 focus:ring-primary/40"
                required
              />
              {authError && <p className="text-[12px] text-destructive">{authError}</p>}
              <button
                type="submit"
                disabled={authBusy}
                className="w-full rounded-full bg-accent-gold text-[#5a3a00] text-[15px] font-semibold py-3 disabled:opacity-60"
              >
                {authBusy ? "Création…" : "Créer mon compte"}
              </button>
              <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                <span className="flex-1 h-px bg-border" />ou<span className="flex-1 h-px bg-border" />
              </div>
              <GoogleAuthButton label="S'inscrire avec Google" />
              <p className="text-center text-[12px] text-muted-foreground">
                Déjà inscrit·e ?{" "}
                <button type="button" onClick={() => { setAuthError(null); setAuthView("login"); }} className="text-primary font-semibold">
                  Se connecter
                </button>
              </p>
            </form>
          )}

          {user && (
            <div className="px-4 pt-1 pb-3 flex items-center gap-3 border-b border-border mb-2">
              <div className="w-11 h-11 rounded-full bg-secondary flex items-center justify-center text-xl">👶</div>
              <div className="flex-1 min-w-0">
                <p className="text-[14px] font-bold text-foreground truncate">
                  {user.user_metadata?.full_name || "Mon compte"}
                </p>
                <p className="text-[12px] text-muted-foreground truncate">{user.email}</p>
              </div>
            </div>
          )}

          <button
            onClick={() => { setAccountSheetOpen(false); navigate("/mes-commandes"); }}
            className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-secondary transition-colors"
          >
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <Package size={18} className="text-primary" />
            </div>
            <div className="flex-1">
              <p className="text-[16px] font-medium text-foreground">Mes commandes</p>
              <p className="text-[13px] text-muted-foreground">Suivre vos achats</p>
            </div>
          </button>

          <button
            onClick={() => { setAccountSheetOpen(false); navigate("/favoris"); }}
            className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-secondary transition-colors"
          >
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <Bookmark size={18} className="text-primary" />
            </div>
            <div className="flex-1">
              <p className="text-[16px] font-medium text-foreground">Mes favoris</p>
              <p className="text-[13px] text-muted-foreground">Produits sauvegardés</p>
            </div>
          </button>

          <button
            onClick={() => { setAccountSheetOpen(false); navigate("/profil"); }}
            className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-secondary transition-colors"
          >
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <Settings size={18} className="text-primary" />
            </div>
            <div className="flex-1">
              <p className="text-[16px] font-medium text-foreground">Mes infos</p>
              <p className="text-[13px] text-muted-foreground">Coordonnées de livraison</p>
            </div>
          </button>

          {isAdmin && (
            <button
              onClick={() => { setAccountSheetOpen(false); navigate("/admin"); }}
              className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-secondary transition-colors"
            >
              <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
                <Settings size={18} className="text-white" />
              </div>
              <div className="flex-1">
                <p className="text-[16px] font-medium text-foreground">Administration</p>
                <p className="text-[13px] text-muted-foreground">Tableau de bord</p>
              </div>
            </button>
          )}

          {user && (
            <button
              onClick={async () => { await signOut(); }}
              className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-secondary transition-colors border-t border-border mt-2"
            >
              <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center">
                <LogOut size={18} className="text-muted-foreground" />
              </div>
              <div className="flex-1">
                <p className="text-[16px] font-medium text-foreground">Se déconnecter</p>
              </div>
            </button>
          )}
        </div>
      </Sheet>

      <DeliveryOptionsSheet
        open={deliverySheetOpen}
        onClose={() => {
          setDeliverySheetOpen(false);
          setDeliveryHideKeys(undefined);
          setDeliveryAutoOpenFirst(false);
        }}
        hideKeys={deliveryHideKeys}
        autoOpenFirst={deliveryAutoOpenFirst}
      />
    </>
  );
};

export default BottomNav;