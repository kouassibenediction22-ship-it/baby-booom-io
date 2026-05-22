import { useState, useEffect, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CalendarIcon,
  BadgePercent,
  Truck,
  Store,
  CheckCircle2,
  Wallet,
  Tag,
  ShoppingBag,
  Pencil,
  AlertTriangle,
  X,
  ChevronDown,
  Bus,
  Shield,
  RefreshCw,
  Copy,
  Clock,
  MapPin,
} from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { useQuery } from "@tanstack/react-query";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useCart, getItemPrice } from "@/context/CartContext";
import { supabase } from "@/integrations/supabase/client";
import { deliveryFees, getAllCommunes, getQuartiersByCommune } from "@/data/deliveryFees";
import { detectColisType, colisTypeLabel, type ColisType } from "@/utils/deliveryFees";
import VariantBadges from "@/components/VariantBadges";
import { sheetMobileFullBoundedStyle } from "@/lib/sheet-layout";
import DeliverySheetInfo from "@/components/DeliverySheetInfo";
import PaymentProofModal from "@/components/PaymentProofModal";
import { usePaymentConfig } from "@/lib/payment-config";
import orangeMoneyLogo from "@/assets/orange_money.png";
import waveLogo from "@/assets/wave.jpg";
import mtnMoneyLogo from "@/assets/mtn_money.png";
import moovMoneyLogo from "@/assets/moov_money.png";

type OptionKey = "recuperation" | "livraison" | "expedition" | "reservation";

const DRAFT_KEY = "reservation_draft_v1";
const SELECTION_BY_OPTION_KEY = "delivery_selection_by_option_v1";
type EditFocus = "products" | "amounts" | "fulfillment" | null;

const OPTIONS: { key: OptionKey; title: string; subtitle: string; details: string }[] = [
  {
    key: "recuperation",
    title: "Récupération",
    subtitle: "Vérifiez et récupérez votre colis directement à notre magasin",
    details:
      "Passez en magasin aux heures d'ouverture, présentez votre numéro de commande, vérifiez le contenu de votre colis sur place puis repartez avec. Aucun frais de livraison.",
  },
  {
    key: "livraison",
    title: "Livraison",
    subtitle: "Faites-vous livrer directement à domicile à bas prix",
    details:
      "Un livreur vous contacte par téléphone, se rend à votre adresse à Abidjan ou en banlieue, et vous remet votre colis contre paiement. Frais selon la commune.",
  },
  {
    key: "expedition",
    title: "Expédition",
    subtitle: "Envoyez facilement vos colis dans toutes les villes de la Côte d'Ivoire",
    details:
      "Nous déposons votre colis à la gare de votre choix (UTB, STC, etc.). Vous le récupérez à l'arrivée en présentant une pièce d'identité. Frais de gare en sus.",
  },
  {
    key: "reservation",
    title: "Réservation d'un produit",
    subtitle: "Réservez vos produits en versant une partie du prix du produit",
    details:
      "Versez un acompte pour bloquer le produit à votre nom. Récupérez-le ou faites-vous livrer le jour où vous êtes prêt(e), en réglant le reste du montant.",
  },
];

const Switch = ({ on, onClick }: { on: boolean; onClick: () => void }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={on}
    className={`relative w-[58px] h-[32px] rounded-full transition-colors duration-200 shrink-0 ${
      on ? "bg-black" : "bg-gray-300"
    }`}
  >
    <span
      className={`absolute top-[3px] w-[26px] h-[26px] rounded-full bg-white shadow-md transition-all duration-200 ${
        on ? "left-[29px]" : "left-[3px]"
      }`}
    />
  </button>
);

/**
 * Champ de formulaire avec label flottant en haut-gauche, dans le style
 * du fichier de référence (bordure arrondie, label dans une encoche).
 */
const FloatingField = ({
  label,
  children,
  required,
}: {
  label: string;
  children: React.ReactNode;
  required?: boolean;
}) => (
  <label
    className="relative block rounded-[14px] border border-gray-300 bg-white px-4 pt-4 pb-3 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/30 transition-colors"
  >
    <span className="sr-only">
      {label}
      {required && <span className="sr-only"> (obligatoire)</span>}
    </span>
    {children}
  </label>
);

const RecapRow = ({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) => (
  <div className="flex items-baseline justify-between px-4 py-2.5 gap-3">
    <p className="text-[13.5px] text-gray-600">{label}</p>
    <p
      className={cn(
        "tabular-nums text-right",
        highlight
          ? "text-[16px] font-semibold text-black"
          : "text-[14px] text-black"
      )}
    >
      {value}
    </p>
  </div>
);

interface Props {
  open: boolean;
  onClose: () => void;
  /**
   * Liste de clés à masquer dans la liste des options.
   * Utilisé p.ex. pour le flow « Acheter maintenant » qui cache « Récupération ».
   */
  hideKeys?: OptionKey[];
  /**
   * Ouvre automatiquement le formulaire de la première option disponible
   * (après application de `hideKeys`). Utilisé p.ex. pour le bouton
   * « Commander » du panier.
   */
  autoOpenFirst?: boolean;
  /**
   * Active ou désactive le bandeau d'info qui se déplie quand on tape sur
   * une option (étapes, conditions, preuve de paiement, etc.).
   * Quand `false`, taper sur une option ouvre directement son formulaire.
   * Par défaut : `true` (comportement existant).
   */
  showInfoPanel?: boolean;
}

const DeliveryOptionsSheet = ({
  open,
  onClose,
  hideKeys,
  autoOpenFirst,
  showInfoPanel = true,
}: Props) => {
  const navigate = useNavigate();
  const [openKey, setOpenKey] = useState<OptionKey | null>(null);
  // Onglet info actuellement déplié dans la vue d'accueil (style Yango).
  // Indépendant de openKey (qui pilote l'ouverture du formulaire).
  const [infoKey, setInfoKey] = useState<OptionKey | null>(null);
  const [showLivraisonFees, setShowLivraisonFees] = useState(false);
  const [view, setView] = useState<"list" | "select" | "reservation" | "recap">("list");
  const [proofOpen, setProofOpen] = useState(false);
  const { data: payCfg } = usePaymentConfig();

  const { items: cartItems, removeFromCart } = useCart();
  // Mode invité-only : aucune dépendance à l'auth côté client public.
  const [submitting, setSubmitting] = useState(false);

  // Mode compact : activé automatiquement quand la hauteur de l'écran est
  // limitée (≤ 720px), pour garantir que les 4 options restent visibles
  // sans défilement sur petits écrans / barres navigateur dépliées.
  const [isCompact, setIsCompact] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.innerHeight <= 720;
  });
  useEffect(() => {
    if (typeof window === "undefined") return;
    const update = () => setIsCompact(window.innerHeight <= 720);
    update();
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
    };
  }, []);

  // ---------------------------------------------------------------------------
  // Coordonnées invité (utilisées si non connecté). Permettent de créer un
  // compte automatiquement à la confirmation, sans interrompre le parcours.
  // ---------------------------------------------------------------------------
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");

  // Pré-remplissage depuis localStorage / profil connecté
  useEffect(() => {
    if (!open) return;
    try {
      // Source 1 : profil invité (page "Mes infos")
      const profileRaw = localStorage.getItem("guest_profile_v1");
      if (profileRaw) {
        const p = JSON.parse(profileRaw);
        if (!guestName && p?.full_name) setGuestName(p.full_name);
        if (!guestPhone && p?.phone) setGuestPhone(p.phone);
      }
      // Source 2 : brouillon de checkout précédent
      const raw = localStorage.getItem("checkout_guest_v1");
      if (raw) {
        const g = JSON.parse(raw);
        if (!guestName && (g?.customer_name ?? g?.name)) setGuestName(g.customer_name ?? g.name);
        if (!guestPhone && (g?.customer_phone ?? g?.phone)) setGuestPhone(g.customer_phone ?? g.phone);
      }
    } catch {
      /* ignore */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // ---------------------------------------------------------------------------
  // Fiches « Récupération / Livraison / Expédition »
  // ---------------------------------------------------------------------------
  // Récupération
  const [pickupName, setPickupName] = useState("");
  const [pickupPhone, setPickupPhone] = useState("");
  const [pickupFormDate, setPickupFormDate] = useState<Date | undefined>(undefined);
  // Livraison
  const [deliveryName, setDeliveryName] = useState("");
  const [deliveryPhone, setDeliveryPhone] = useState("");
  const [deliveryCity, setDeliveryCity] = useState("Abidjan");
  const [deliveryCommune, setDeliveryCommune] = useState("");
  const [deliveryQuartier, setDeliveryQuartier] = useState("");
  const [deliveryFormDate, setDeliveryFormDate] = useState<Date | undefined>(undefined);
  // Expédition
  const [shipName, setShipName] = useState("");
  const [shipPhone, setShipPhone] = useState("");
  const [shipCity, setShipCity] = useState("");
  const [shipCompany, setShipCompany] = useState("");
  const [shipCompanyCommune, setShipCompanyCommune] = useState("");
  const [shipFormDate, setShipFormDate] = useState<Date | undefined>(undefined);
  // Total cart price (used by Livraison / Expédition forms)
  const cartTotalPrice = useMemo(
    () => cartItems.reduce((s, i) => s + getItemPrice(i) * i.quantity, 0),
    [cartItems]
  );
  const cartProductIds = useMemo(
    () => Array.from(new Set(cartItems.map((item) => item.product.id).filter(Boolean))),
    [cartItems]
  );
  const { data: cartProductParcelSizes } = useQuery({
    queryKey: ["cart-product-parcel-sizes", cartProductIds],
    enabled: cartProductIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("id, parcel_size")
        .in("id", cartProductIds);

      if (error) throw error;

      return new Map(
        (data ?? []).map((product) => [product.id, product.parcel_size ?? "small"])
      );
    },
  });
  const autoParcelType: ColisType = useMemo(() => {
    return detectColisType(
      cartItems.map((item) => ({
        product: {
          parcel_size:
            cartProductParcelSizes?.get(item.product.id) ??
            (item.product as { parcel_size?: string | null }).parcel_size,
        },
        quantity: item.quantity,
      })),
    );
  }, [cartItems, cartProductParcelSizes]);
  // Taille du colis : déduite automatiquement du panier (non modifiable)
  const cartParcelType: ColisType = autoParcelType;
  const cartParcelFeeTier = cartParcelType === "petit" ? "petit" : "gros";
  const cartParcelLabel = colisTypeLabel(cartParcelType);

  // Fee lookup for Livraison
  const deliveryFee = useMemo(() => {
    if (!deliveryCommune) return 0;
    // Si un quartier est choisi, on retourne le tarif exact.
    if (deliveryQuartier) {
      const row = deliveryFees.find(
        (f) => f.commune === deliveryCommune && f.quartier === deliveryQuartier
      );
      if (row) return row[cartParcelFeeTier];
    }
    // Sinon : afficher le tarif minimum disponible dans la commune
    // pour donner une estimation à l'utilisateur dès qu'il choisit une ville.
    const rows = deliveryFees.filter((f) => f.commune === deliveryCommune);
    if (rows.length === 0) return 0;
    const min = rows.reduce(
      (m, r) => Math.min(m, r[cartParcelFeeTier]),
      Infinity
    );
    return Number.isFinite(min) ? min : 0;
  }, [deliveryCommune, deliveryQuartier, cartParcelFeeTier]);
  // Fee lookup for Expédition (based on company location in Abidjan)
  const shipFee = useMemo(() => {
    if (!shipCompanyCommune) return 0;
    const rows = deliveryFees.filter((f) => f.commune === shipCompanyCommune);
    if (rows.length === 0) return 0;
    // Use the lowest fee of that commune (drop-off is usually generic)
    const base = rows.reduce(
      (min, r) => Math.min(min, r[cartParcelFeeTier]),
      Infinity
    );
    return Number.isFinite(base) ? base : 0;
  }, [shipCompanyCommune, cartParcelFeeTier]);

  // Per-item selection: which products from the cart will be reserved
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());

  // Build a stable key per cart line (product + variant)
  const lineKey = (i: typeof cartItems[number]) =>
    i.variant?.variant_id ? `${i.product.id}__${i.variant.variant_id}` : i.product.id;

  // ---------------------------------------------------------------------------
  // Persistance de la sélection par option (réservation/livraison/expédition/
  // récupération). On conserve le dernier choix de l'utilisateur pour chaque
  // option et on le restaure quand il y revient.
  // ---------------------------------------------------------------------------
  const readSelectionMap = (): Partial<Record<OptionKey, string[]>> => {
    try {
      const raw = localStorage.getItem(SELECTION_BY_OPTION_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return typeof parsed === "object" && parsed !== null ? parsed : {};
    } catch {
      return {};
    }
  };

  const writeSelectionForOption = (key: OptionKey, keys: string[]) => {
    try {
      const map = readSelectionMap();
      map[key] = keys;
      localStorage.setItem(SELECTION_BY_OPTION_KEY, JSON.stringify(map));
    } catch {
      /* ignore */
    }
  };

  const restoreSelectionForOption = (key: OptionKey): Set<string> => {
    const map = readSelectionMap();
    const saved = map[key];
    const currentKeys = new Set(cartItems.map(lineKey));
    if (Array.isArray(saved) && saved.length > 0) {
      // Garder uniquement les lignes encore présentes dans le panier
      const valid = saved.filter((k) => currentKeys.has(k));
      if (valid.length > 0) return new Set(valid);
    }
    // Par défaut : tout le panier sélectionné
    return new Set(cartItems.map(lineKey));
  };

  // Selected items derived from selectedKeys
  const selectedItems = useMemo(
    () => cartItems.filter((i) => selectedKeys.has(lineKey(i))),
    [cartItems, selectedKeys]
  );

  // Totals based on selection (fallback to full cart if nothing selected yet)
  const cartSummary = useMemo(() => {
    const source = selectedItems.length > 0 ? selectedItems : [];
    const totalQty = source.reduce((sum, i) => sum + i.quantity, 0);
    const totalPrice = source.reduce(
      (sum, i) => sum + getItemPrice(i) * i.quantity,
      0
    );
    return { totalQty, totalPrice };
  }, [selectedItems]);

  const DEPOSIT_RATE = 0.3; // 30% par défaut

  // Reservation form state
  const [depositAmount, setDepositAmount] = useState<string>("");
  const [productPrice, setProductPrice] = useState<string>("");
  const [pickupDate, setPickupDate] = useState<Date | undefined>(undefined);
  const [fulfillment, setFulfillment] = useState<"pickup" | "delivery">("pickup");
  // Track if the user manually overrode the auto-filled values
  const [priceManuallyEdited, setPriceManuallyEdited] = useState(false);
  const [depositManuallyEdited, setDepositManuallyEdited] = useState(false);
  // Inline validation
  const [showErrors, setShowErrors] = useState(false);

  // Snapshot frozen at recap step — used to detect post-recap edits
  const [recapSnapshot, setRecapSnapshot] = useState<{
    productPrice: number;
    depositAmount: number;
    remaining: number;
    totalQty: number;
    fulfillment: "pickup" | "delivery";
    pickupDateIso: string;
    itemKeys: string[];
  } | null>(null);

  // Tells the form which section to focus when returning from recap
  const [editFocus, setEditFocus] = useState<EditFocus>(null);
  const depositInputRef = useRef<HTMLInputElement>(null);
  const priceInputRef = useRef<HTMLInputElement>(null);
  const fulfillmentRef = useRef<HTMLDivElement>(null);
  const draftHydratedRef = useRef(false);
  // Auto-scroll horizontal de la bande des articles du panier (Livraison)
  const livraisonStripRef = useRef<HTMLDivElement>(null);
  const expeditionStripRef = useRef<HTMLDivElement>(null);
  const selectStripRef = useRef<HTMLDivElement>(null);
  // Hook utilitaire : défilement horizontal automatique avec pause sur survol/toucher
  const useAutoScrollX = (
    ref: React.RefObject<HTMLDivElement>,
    enabled: boolean,
    deps: unknown[]
  ) => {
    useEffect(() => {
      if (!enabled) return;
      const el = ref.current;
      if (!el) return;
      // Respect user motion preferences — no auto-scroll if reduced motion is requested.
      const prefersReducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      if (prefersReducedMotion) return;
      let raf = 0;
      let last = performance.now();
      const speed = 28; // px/sec
      let paused = false;
      const onEnter = () => { paused = true; };
      const onLeave = () => { paused = false; };
      // Pause when keyboard focus is inside the strip (e.g. tabbing to a delete button).
      const onFocusIn = () => { paused = true; };
      const onFocusOut = (e: FocusEvent) => {
        // Only resume when focus leaves the strip entirely.
        if (!el.contains(e.relatedTarget as Node | null)) paused = false;
      };
      // Allow arrow-key horizontal scrolling for keyboard users.
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === "ArrowRight") {
          el.scrollBy({ left: 120, behavior: "smooth" });
          e.preventDefault();
        } else if (e.key === "ArrowLeft") {
          el.scrollBy({ left: -120, behavior: "smooth" });
          e.preventDefault();
        }
      };
      el.addEventListener("pointerenter", onEnter);
      el.addEventListener("pointerleave", onLeave);
      el.addEventListener("touchstart", onEnter, { passive: true });
      el.addEventListener("touchend", onLeave, { passive: true });
      el.addEventListener("focusin", onFocusIn);
      el.addEventListener("focusout", onFocusOut);
      el.addEventListener("keydown", onKeyDown);
      const tick = (t: number) => {
        const dt = (t - last) / 1000;
        last = t;
        if (!paused && el.scrollWidth > el.clientWidth + 4) {
          const max = el.scrollWidth - el.clientWidth;
          let next = el.scrollLeft + speed * dt;
          if (next >= max - 1) next = 0;
          el.scrollLeft = next;
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      return () => {
        cancelAnimationFrame(raf);
        el.removeEventListener("pointerenter", onEnter);
        el.removeEventListener("pointerleave", onLeave);
        el.removeEventListener("touchstart", onEnter);
        el.removeEventListener("touchend", onLeave);
        el.removeEventListener("focusin", onFocusIn);
        el.removeEventListener("focusout", onFocusOut);
        el.removeEventListener("keydown", onKeyDown);
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, deps);
  };
  useAutoScrollX(livraisonStripRef, openKey === "livraison" && cartItems.length > 1, [openKey, cartItems.length]);
  useAutoScrollX(expeditionStripRef, openKey === "expedition" && cartItems.length > 1, [openKey, cartItems.length]);
  useAutoScrollX(selectStripRef, view === "select" && cartItems.length > 1, [view, cartItems.length]);

  // Keep "Prix total du produit" in sync with the cart (price × quantity).
  // Re-runs whenever cart total changes, unless the user manually edited the field.
  useEffect(() => {
    if (view !== "reservation") return;
    if (cartSummary.totalPrice <= 0) return;
    if (priceManuallyEdited) return;
    setProductPrice(String(cartSummary.totalPrice));
  }, [view, cartSummary.totalPrice, priceManuallyEdited]);

  // Suggest deposit (30%) whenever cart total changes, unless user edited it.
  useEffect(() => {
    if (view !== "reservation") return;
    if (cartSummary.totalPrice <= 0) return;
    if (depositManuallyEdited) return;
    const suggested = Math.round((cartSummary.totalPrice * DEPOSIT_RATE) / 100) * 100;
    setDepositAmount(String(suggested));
  }, [view, cartSummary.totalPrice, depositManuallyEdited]);

  // Invalidate recap snapshot whenever any tracked field changes
  useEffect(() => {
    if (recapSnapshot) setRecapSnapshot(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    productPrice,
    depositAmount,
    pickupDate,
    fulfillment,
    selectedItems.length,
    cartSummary.totalPrice,
  ]);

  // ---------------------------------------------------------------------------
  // Draft persistence — never lose user's progress if the sheet closes
  // ---------------------------------------------------------------------------
  // Hydrate from localStorage on first open
  useEffect(() => {
    if (!open || draftHydratedRef.current) return;
    draftHydratedRef.current = true;
    // Si on ouvre via « Acheter maintenant » (hideKeys fournies),
    // on ignore le brouillon et on affiche la liste des options disponibles.
    if (hideKeys && hideKeys.length > 0) {
      // Si autoOpenFirst : ouvrir directement le formulaire
      // de la première option visible.
      if (autoOpenFirst) {
        const firstVisible = OPTIONS.find((o) => !hideKeys.includes(o.key));
        if (firstVisible) {
          if (firstVisible.key === "reservation") {
            if (cartItems.length > 0) {
              setSelectedKeys(new Set(cartItems.map(lineKey)));
              setOpenKey("reservation");
              setView("select");
              return;
            }
          } else {
            setOpenKey(firstVisible.key);
            setView("list");
            return;
          }
        }
      }
      setOpenKey(null);
      setView("list");
      return;
    }
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const draft = JSON.parse(raw) as {
        view?: typeof view;
        selectedKeys?: string[];
        productPrice?: string;
        depositAmount?: string;
        pickupDateIso?: string | null;
        fulfillment?: "pickup" | "delivery";
        priceManuallyEdited?: boolean;
        depositManuallyEdited?: boolean;
      };
      if (Array.isArray(draft.selectedKeys) && draft.selectedKeys.length > 0) {
        // Keep only keys still present in the current cart
        const currentKeys = new Set(cartItems.map(lineKey));
        const valid = draft.selectedKeys.filter((k) => currentKeys.has(k));
        if (valid.length > 0) {
          setSelectedKeys(new Set(valid));
          if (draft.productPrice) setProductPrice(draft.productPrice);
          if (draft.depositAmount) setDepositAmount(draft.depositAmount);
          if (draft.pickupDateIso) setPickupDate(new Date(draft.pickupDateIso));
          if (draft.fulfillment) setFulfillment(draft.fulfillment);
          if (draft.priceManuallyEdited) setPriceManuallyEdited(true);
          if (draft.depositManuallyEdited) setDepositManuallyEdited(true);
          setOpenKey("reservation");
          // Resume on the same step (default to select)
          setView(
            draft.view === "reservation" || draft.view === "recap"
              ? draft.view
              : "select"
          );
        }
      }
    } catch {
      /* ignore corrupted draft */
    }
  }, [open, cartItems]);

  // Persist draft whenever a meaningful field changes (only inside the flow)
  useEffect(() => {
    if (!open) return;
    if (view === "list") return;
    try {
      localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({
          view,
          selectedKeys: Array.from(selectedKeys),
          productPrice,
          depositAmount,
          pickupDateIso: pickupDate ? pickupDate.toISOString() : null,
          fulfillment,
          priceManuallyEdited,
          depositManuallyEdited,
        })
      );
    } catch {
      /* storage full or disabled */
    }
  }, [
    open,
    view,
    selectedKeys,
    productPrice,
    depositAmount,
    pickupDate,
    fulfillment,
    priceManuallyEdited,
    depositManuallyEdited,
  ]);

  // After returning to "reservation" via "Modifier", focus the right section
  useEffect(() => {
    if (view !== "reservation" || !editFocus) return;
    const t = setTimeout(() => {
      if (editFocus === "amounts") {
        depositInputRef.current?.focus();
        depositInputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      } else if (editFocus === "fulfillment") {
        fulfillmentRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      setEditFocus(null);
    }, 80);
    return () => clearTimeout(t);
  }, [view, editFocus]);

  // Persiste la sélection courante pour l'option ouverte (réservation,
  // livraison, expédition, récupération). Permet de retrouver les choix
  // quand l'utilisateur revient sur cette option.
  useEffect(() => {
    if (!open || !openKey) return;
    writeSelectionForOption(openKey, Array.from(selectedKeys));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, openKey, selectedKeys]);

  const clearDraft = () => {
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      /* ignore */
    }
  };

  const editFromRecap = (target: "products" | "amounts" | "fulfillment") => {
    setRecapSnapshot(null);
    if (target === "products") {
      setView("select");
    } else {
      setEditFocus(target);
      setView("reservation");
    }
  };

  // Live validation
  const parsedAmount = parseInt(depositAmount.replace(/\D/g, ""), 10) || 0;
  const parsedPrice = parseInt(productPrice.replace(/\D/g, ""), 10) || 0;
  const minDeposit = parsedPrice > 0 ? Math.max(Math.round(parsedPrice * 0.1), 1000) : 0;

  const priceError = !parsedPrice
    ? "Le prix total du produit est requis"
    : parsedPrice < parsedAmount
    ? "Le prix total doit être supérieur ou égal à l'acompte"
    : null;
  const depositError = !parsedAmount
    ? "Le montant de l'acompte est requis"
    : parsedPrice > 0 && parsedAmount > parsedPrice
    ? "L'acompte ne peut pas dépasser le prix du produit"
    : parsedPrice > 0 && parsedAmount < minDeposit
    ? `Minimum ${minDeposit.toLocaleString("fr-FR")} F (10% du prix)`
    : null;
  const dateError = !pickupDate ? "Choisissez une date" : null;
  const isValid = !priceError && !depositError && !dateError;

  // Drag-to-close state — DOIT être déclaré avant tout early return
  // pour respecter les Rules of Hooks.
  const [dragOffset, setDragOffset] = useState(0);
  const dragStartY = useRef<number | null>(null);
  const dragStartX = useRef<number | null>(null);
  const dragging = useRef(false);
  const dragLocked = useRef<"vertical" | "horizontal" | null>(null);
  const DRAG_ACTIVATION = 8;
  const DRAG_CLOSE_THRESHOLD = 100;

  if (!open) return null;

  const toggle = (key: OptionKey) => {
    // Toggle off if already open
    if (openKey === key) {
      setOpenKey(null);
      return;
    }
    if (cartItems.length === 0) {
      toast.error("Votre panier est vide. Ajoutez d'abord des produits.");
      return;
    }
    // Restaurer la sélection précédente pour cette option (ou tout cocher
    // par défaut). Permet à l'utilisateur de retrouver ses choix quand il
    // revient en arrière sur un onglet.
    setOpenKey(key);
    setSelectedKeys(restoreSelectionForOption(key));
    // Redirection directe vers la bande/formulaire spécifique de l'onglet :
    // - réservation → étape « Détails de la réservation »
    // - livraison / expédition / récupération → bande inline dans la vue list
    //   (l'utilisateur reste sur `view=list` avec l'option dépliée).
    if (key === "reservation") {
      setView("reservation");
    } else {
      setView("list");
    }
  };

  const handleClose = () => {
    setView("list");
    setPriceManuallyEdited(false);
    setDepositManuallyEdited(false);
    setShowErrors(false);
    setRecapSnapshot(null);
    setSelectedKeys(new Set());
    setEditFocus(null);
    draftHydratedRef.current = false;
    // Note: we keep the draft so the user can resume later
    onClose();
  };

  const goBackFromCurrent = () => {
    if (view === "recap") {
      setRecapSnapshot(null);
      setView("reservation");
      return;
    }
    if (view === "reservation") {
      // Depuis « Détails de la réservation », on revient à la liste des
      // 3 onglets (livraison / expédition / réservation), pas à un
      // sous-écran « Mon panier ».
      setOpenKey(null);
      setView("list");
      return;
    }
    if (view === "select") {
      setOpenKey(null);
      setView("list");
      return;
    }
    handleClose();
  };

  const goToReservationForm = () => {
    if (selectedItems.length === 0) {
      toast.error("Sélectionnez au moins un produit");
      return;
    }
    setPriceManuallyEdited(false);
    setDepositManuallyEdited(false);
    setShowErrors(false);
    // For « Réservation », show the dedicated reservation form.
    // For other options (livraison, expédition, récupération), return to the
    // list with the chosen option opened so the inline form is shown.
    if (openKey === "reservation") {
      setView("reservation");
    } else {
      setView("list");
    }
  };

  const goToRecap = () => {
    if (!isValid) {
      setShowErrors(true);
      const firstError = priceError || depositError || dateError;
      if (firstError) toast.error(firstError);
      return;
    }
    setRecapSnapshot({
      productPrice: parsedPrice,
      depositAmount: parsedAmount,
      remaining: Math.max(parsedPrice - parsedAmount, 0),
      totalQty: cartSummary.totalQty,
      fulfillment,
      pickupDateIso: pickupDate!.toISOString(),
      itemKeys: selectedItems.map(lineKey).sort(),
    });
    setView("recap");
  };

  const handleConfirmReservation = async () => {
    if (!recapSnapshot) {
      toast.error("Veuillez d'abord vérifier le récapitulatif");
      return;
    }
    if (!isValid) {
      setShowErrors(true);
      toast.error(priceError || depositError || dateError || "Formulaire invalide");
      setView("reservation");
      return;
    }
    // Integrity check: nothing must have changed since the recap was shown
    const currentKeys = selectedItems.map(lineKey).sort();
    const mismatch =
      recapSnapshot.productPrice !== parsedPrice ||
      recapSnapshot.depositAmount !== parsedAmount ||
      recapSnapshot.remaining !== Math.max(parsedPrice - parsedAmount, 0) ||
      recapSnapshot.totalQty !== cartSummary.totalQty ||
      recapSnapshot.fulfillment !== fulfillment ||
      !pickupDate ||
      recapSnapshot.pickupDateIso !== pickupDate.toISOString() ||
      recapSnapshot.itemKeys.length !== currentKeys.length ||
      recapSnapshot.itemKeys.some((k, i) => k !== currentKeys[i]);
    if (mismatch) {
      toast.error("Les informations ont changé. Vérifiez à nouveau le récapitulatif.");
      setRecapSnapshot(null);
      setView("reservation");
      return;
    }
    if (submitting) return;
    const amount = parsedAmount;
    const price = parsedPrice;
    setSubmitting(true);

    // ---------------------------------------------------------------------
    // Coordonnées finales (priorité aux champs du formulaire)
    // ---------------------------------------------------------------------
    const finalName = guestName.trim() || null;
    const phoneDigits = guestPhone.replace(/\D/g, "");
    const finalPhone = phoneDigits || null;

    // Validation invité minimale (nom + téléphone ≥ 8 chiffres)
    if (!finalName) {
      toast.error("Indiquez votre nom pour continuer");
      setSubmitting(false);
      setView("reservation");
      return;
    }
    if (!phoneDigits || phoneDigits.length < 8) {
      toast.error("Numéro de téléphone invalide (8 chiffres min.)");
      setSubmitting(false);
      setView("reservation");
      return;
    }

    // Mode invité-only : la commande n'est jamais rattachée à un user_id côté client.
    const createdUserId: string | null = null;

    // Persistance des coordonnées pour les prochaines visites
    try {
      localStorage.setItem(
        "checkout_guest_v1",
        JSON.stringify({ customer_name: finalName, customer_phone: phoneDigits })
      );
    } catch {
      /* ignore */
    }

    const cartItemsPayload = selectedItems.map((i) => ({
      id: i.product.id,
      name: i.product.name,
      quantity: i.quantity,
      unitPrice: getItemPrice(i),
      variantId: i.variant?.variant_id ?? null,
    }));

    const payload = {
      user_id: createdUserId,
      customer_name: finalName,
      customer_phone: finalPhone,
      fulfillment,
      pickup_date: format(pickupDate!, "yyyy-MM-dd"),
      product_price: price,
      deposit_amount: amount,
      remaining_amount: Math.max(price - amount, 0),
      total_quantity: cartSummary.totalQty || null,
      cart_items: cartItemsPayload,
      status: "pending" as const,
    };

    const { data, error } = await supabase
      .from("reservations")
      .insert(payload)
      .select("id, reservation_number, lookup_token, status")
      .single();

    if (error || !data) {
      console.error("Reservation insert failed:", error);
      toast.error("Impossible d'enregistrer la réservation. Réessayez.");
      setSubmitting(false);
      return;
    }

    try {
      localStorage.setItem(
        "delivery_reservation_v1",
        JSON.stringify({
          id: data.id,
          reservationNumber: data.reservation_number,
          lookupToken: data.lookup_token,
          status: data.status,
          depositAmount: amount,
          productPrice: price || null,
          remainingAmount: price ? Math.max(price - amount, 0) : null,
          totalQuantity: cartSummary.totalQty || null,
          cartItems: cartItemsPayload,
          pickupDate: pickupDate!.toISOString(),
          fulfillment,
        })
      );
    } catch {
      /* ignore */
    }
    toast.success(`Réservation ${data.reservation_number} en attente`, {
      description: `Acompte ${amount.toLocaleString("fr-FR")} F · ${format(
        pickupDate!,
        "EEEE d MMMM",
        { locale: fr }
      )}`,
    });
    clearDraft();
    setView("list");
    setPriceManuallyEdited(false);
    setDepositManuallyEdited(false);
    setShowErrors(false);
    setRecapSnapshot(null);
    setSelectedKeys(new Set());
    setOpenKey(null);
    setSubmitting(false);
    onClose();
  };

  const tomorrow = (() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + 1);
    return d;
  })();

  // Drag-to-close (mobile) — n'est armé que sur la poignée pour ne pas
  // entrer en conflit avec le scroll interne du panneau.
  const onTouchStart = (e: React.TouchEvent) => {
    dragStartY.current = e.touches[0].clientY;
    dragStartX.current = e.touches[0].clientX;
    dragging.current = true;
    dragLocked.current = null;
  };
  const onTouchMove = (e: React.TouchEvent) => {
    if (!dragging.current || dragStartY.current == null || dragStartX.current == null) return;
    const dy = e.touches[0].clientY - dragStartY.current;
    const dx = e.touches[0].clientX - dragStartX.current;
    if (dragLocked.current == null) {
      if (Math.abs(dy) < DRAG_ACTIVATION && Math.abs(dx) < DRAG_ACTIVATION) return;
      if (Math.abs(dx) > Math.abs(dy) || dy < 0) {
        dragging.current = false;
        dragLocked.current = "horizontal";
        return;
      }
      dragLocked.current = "vertical";
    }
    if (dy > 0) setDragOffset(dy - DRAG_ACTIVATION);
  };
  const onTouchEnd = () => {
    if (!dragging.current) return;
    dragging.current = false;
    dragLocked.current = null;
    if (dragOffset > DRAG_CLOSE_THRESHOLD) {
      setDragOffset(0);
      handleClose();
    } else {
      setDragOffset(0);
    }
    dragStartY.current = null;
    dragStartX.current = null;
  };

  return (
    <>
      {/* Overlay (scrim) — transparent : on capte uniquement les clics
          extérieurs pour fermer le sheet, sans assombrir l'arrière-plan
          (cohérent avec les sheets BottomNav). */}
      <div
        className="fixed inset-0 z-[80] bg-transparent"
        onClick={handleClose}
        aria-hidden="true"
      />

      {/* Sheet — bottom sheet on mobile, centered modal on desktop.
          - Hauteur max basée sur 100dvh (et fallback vh) afin de ne jamais
            dépasser la zone visible, même si la barre d'URL mobile change
            de taille ou si des traductions allongent les libellés.
          - Réserve l'espace de la BottomNav (58px + safe-area-inset-bottom).
          - `min-h-0` sur le conteneur flex pour que l'enfant scrollable
            (`overflow-y-auto`) fonctionne correctement sans déborder. */}
      <div
        id="bottomnav-sheet-delivery"
        role="dialog"
        aria-modal="true"
        aria-labelledby="bottomnav-sheet-delivery-title"
        className="fixed inset-x-0 z-drawer bg-white rounded-t-[24px] shadow-2xl animate-in slide-in-from-bottom duration-300 flex flex-col min-h-0 lg:inset-x-auto lg:[bottom:auto!important] lg:top-1/2 lg:left-1/2 lg:-translate-x-1/2 lg:-translate-y-1/2 lg:w-[560px] lg:max-w-[92vw] lg:rounded-3xl lg:max-h-[88dvh] lg:max-h-[88vh]"
        style={{
          ...sheetMobileFullBoundedStyle,
          transform: dragOffset ? `translateY(${dragOffset}px)` : undefined,
          transition: dragging.current ? "none" : "transform 0.25s ease",
        }}
      >
        {/* Drag handle */}
        <div
          className="flex justify-center pt-3 pb-1 shrink-0 cursor-grab touch-none"
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
        >
          <div className="w-10 h-1 rounded-full bg-gray-300" />
        </div>

        {/* Header */}
        <div className={cn("flex items-center gap-3 px-5 shrink-0", isCompact ? "pt-1 pb-2" : "pt-2 pb-3")}>
          <button
            onClick={() => {
              if (view === "list") {
                if (openKey) {
                  setOpenKey(null);
                } else {
                  handleClose();
                }
              } else {
                goBackFromCurrent();
              }
            }}
            aria-label="Retour"
            className="text-black"
          >
            <ArrowLeft size={26} strokeWidth={2.2} />
          </button>
          {view === "list" && openKey ? (
            (() => {
              const opt = OPTIONS.find((o) => o.key === openKey);
              if (!opt) return null;
              return (
                <div className="flex-1 min-w-0">
                  <p className="text-[19px] text-black leading-tight">{opt.title}</p>
                  <p className="text-[13px] text-gray-500 mt-0.5 leading-snug line-clamp-2">
                    {opt.subtitle}
                  </p>
                </div>
              );
            })()
          ) : (
            <h2 id="bottomnav-sheet-delivery-title" className="text-[19px] font-normal text-black">
              {view === "select" && "Mon panier"}
              {view === "reservation" && "Détails de la réservation"}
              {view === "recap" && "Récapitulatif"}
            </h2>
          )}
        </div>

        {/* Body — `flex-1 min-h-0` permet à la zone de prendre toute la
            place restante et de défiler en interne UNIQUEMENT si le contenu
            dépasse, garantissant que le bouton « Continuer / Enregistrer »
            du footer reste toujours visible. */}
        {view === "list" ? (
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
          {/* Strip "Achetez en toute sécurité" — uniquement quand aucun
              formulaire n'est ouvert (vue d'accueil style Yango). */}
          {!openKey && (
            <div className="px-4 pt-2 pb-3">
              <h3 className="text-[15px] font-black text-black uppercase tracking-tight mb-2">
                Achetez en toute sécurité
              </h3>
              <div className="bg-gray-100 rounded-2xl px-3 py-3 grid grid-cols-3 gap-2 divide-x divide-gray-300">
                <div className="flex flex-col items-center text-center px-1">
                  <Truck size={22} className="text-black mb-1" strokeWidth={1.8} />
                  <p className="text-[12px] font-semibold text-black leading-tight">Livraison<br/>rapide</p>
                </div>
                <div className="flex flex-col items-center text-center px-1">
                  <Shield size={22} className="text-black mb-1" strokeWidth={1.8} />
                  <p className="text-[12px] font-semibold text-black leading-tight">Paiements<br/>sécurisés</p>
                </div>
                <div className="flex flex-col items-center text-center px-1">
                  <RefreshCw size={22} className="text-black mb-1" strokeWidth={1.8} />
                  <p className="text-[12px] font-semibold text-black leading-tight">Retours<br/>sécurisés</p>
                </div>
              </div>
            </div>
          )}
          {OPTIONS.filter((o) => !hideKeys?.includes(o.key))
            .filter((o) => (openKey ? o.key === openKey : true))
            .map((opt) => {
            const isOpen = openKey === opt.key;
            const isInfoOpen = showInfoPanel && !openKey && infoKey === opt.key;
            const optIcon =
              opt.key === "livraison" ? <Truck size={22} strokeWidth={1.8} className="text-black" />
              : opt.key === "expedition" ? <Bus size={22} strokeWidth={1.8} className="text-black" />
              : opt.key === "reservation" ? <Tag size={22} strokeWidth={1.8} className="text-black" />
              : <Store size={22} strokeWidth={1.8} className="text-black" />;
            const displayTitle =
              opt.key === "expedition" ? "Expédition à l'intérieur"
              : opt.key === "reservation" ? "Réserver une commande"
              : opt.title;
            return (
              <div key={opt.key} className="border-b border-gray-100 last:border-b-0">
                {!isOpen && (
                  <>
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      if (showInfoPanel) {
                        setInfoKey(isInfoOpen ? null : opt.key);
                      } else {
                        toggle(opt.key);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        if (showInfoPanel) {
                          setInfoKey(isInfoOpen ? null : opt.key);
                        } else {
                          toggle(opt.key);
                        }
                      }
                    }}
                    aria-expanded={isInfoOpen}
                    className={cn(
                      "flex items-center gap-3 px-4 cursor-pointer transition-colors outline-none",
                      "hover:bg-[#FFF8D6] active:bg-[#FFE97A] focus-visible:bg-[#FFF8D6]",
                      isInfoOpen && "bg-[#FFE97A]",
                      isCompact ? "py-3" : "py-4"
                    )}
                  >
                    <div className="w-11 h-11 rounded-full bg-[#FFD700]/30 flex items-center justify-center shrink-0">
                      {optIcon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={cn("text-black font-bold leading-tight", isCompact ? "text-[15px]" : "text-[17px]")}>{displayTitle}</p>
                      <p className={cn("text-gray-600 leading-snug mt-0.5", isCompact ? "text-[12px] line-clamp-1" : "text-[13px] line-clamp-2")}>
                        {opt.subtitle}
                      </p>
                    </div>
                    <ChevronDown
                      size={22}
                      className={cn(
                        "text-gray-500 shrink-0 transition-transform duration-200",
                        isInfoOpen && "rotate-180"
                      )}
                    />
                  </div>
                  {isInfoOpen && (
                    <div className="px-5 pb-5 pt-1 bg-[#FFFDF2] animate-in fade-in slide-in-from-top-1 duration-200 space-y-3">
                      {opt.key === "livraison" && (
                        <>
                          <div className="bg-white rounded-xl p-3 space-y-2 border border-gray-100">
                            <div className="flex items-start gap-2">
                              <Clock size={18} className="text-[#3a6a8f] mt-0.5 shrink-0" />
                              <div>
                                <p className="text-[14px] font-bold text-black">Délais de livraison</p>
                                <p className="text-[13px] text-gray-700 leading-relaxed mt-1">
                                  • Commande avant 15h : livraison le jour même<br/>
                                  • Commande après 15h : livraison le lendemain<br/>
                                  • Zones : Abidjan, Bingerville, Grand-Bassam
                                </p>
                              </div>
                            </div>
                          </div>
                          <div className="bg-white rounded-xl p-3 border border-gray-100">
                            <div className="flex items-start gap-2">
                              <Wallet size={18} className="text-[#3a6a8f] mt-0.5 shrink-0" />
                              <div>
                                <p className="text-[14px] font-bold text-black">Paiement à la livraison</p>
                                <p className="text-[13px] text-gray-700 leading-relaxed mt-1">
                                  Paiement à la livraison sur <span className="font-semibold">Abidjan</span>, <span className="font-semibold">Grand-Bassam</span> et <span className="font-semibold">Bingerville</span>.
                                </p>
                              </div>
                            </div>
                          </div>
                          <div className="bg-white rounded-xl p-3 border border-gray-100">
                            <div className="flex items-start gap-2">
                              <Wallet size={18} className="text-[#3a6a8f] mt-0.5 shrink-0" />
                              <div>
                                <p className="text-[14px] font-bold text-black">Frais selon la taille du colis</p>
                                <p className="text-[13px] text-gray-700 mt-1">
                                  Les frais varient selon votre commune et la taille du colis (petit / gros).
                                  <br/><span className="text-[#3a6a8f] font-semibold">Gratuit dès 50 000 FCFA d'achat.</span>
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => setShowLivraisonFees((v) => !v)}
                              className="mt-2 w-full bg-[#FFD700] hover:bg-[#FFC700] active:bg-[#FFB700] text-black font-bold text-[13px] rounded-full py-2.5 transition-colors"
                            >
                              {showLivraisonFees ? "Masquer les tarifs" : "Voir les tarifs de livraison sur Abidjan"}
                            </button>
                          </div>
                          {showLivraisonFees && (
                            <div className="bg-white rounded-xl border border-gray-100 overflow-hidden animate-in fade-in slide-in-from-top-1 duration-200">
                              <div className="px-3 py-2 bg-[#FFFDF2] border-b border-gray-100">
                                <p className="text-[13px] font-bold text-black">Tarifs de livraison</p>
                                <p className="text-[11px] text-gray-600">Abidjan, Grand-Bassam, Bingerville</p>
                              </div>
                              <div className="max-h-[320px] overflow-y-auto">
                                {Array.from(
                                  deliveryFees.reduce((map, row) => {
                                    const arr = map.get(row.commune) ?? [];
                                    arr.push(row);
                                    map.set(row.commune, arr);
                                    return map;
                                  }, new Map<string, typeof deliveryFees>())
                                ).map(([commune, rows]) => (
                                  <div key={commune} className="border-b border-gray-100 last:border-b-0">
                                    <p className="px-3 pt-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-[#3a6a8f]">{commune}</p>
                                    <table className="w-full text-[12px]">
                                      <thead className="bg-gray-50 text-gray-600">
                                        <tr>
                                          <th className="text-left px-3 py-1 font-medium">Quartier</th>
                                          <th className="text-right px-3 py-1 font-medium whitespace-nowrap">Petit colis</th>
                                          <th className="text-right px-3 py-1 font-medium whitespace-nowrap">Gros colis</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {rows.map((r, i) => (
                                          <tr key={r.quartier} className={i % 2 ? "bg-white" : "bg-[#FFFDF2]/60"}>
                                            <td className="px-3 py-1.5 text-gray-800">{r.quartier}</td>
                                            <td className="px-3 py-1.5 text-right tabular-nums font-medium">{r.petit.toLocaleString("fr-FR")} F</td>
                                            <td className="px-3 py-1.5 text-right tabular-nums font-medium">{r.gros.toLocaleString("fr-FR")} F</td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </>
                      )}
                      {opt.key === "expedition" && (
                        <>
                          <div className="bg-white rounded-xl p-3 space-y-2 border border-gray-100">
                            <p className="text-[14px] font-bold text-black mb-1">Comment ça marche ?</p>
                            <ol className="text-[13px] text-gray-700 leading-relaxed space-y-1.5 list-none">
                              <li><span className="font-bold text-[#3a6a8f]">1.</span> Paiement en avance pour les expéditions à l'intérieur, de la facture totale de votre commande (valeur des articles + frais de livraison dans la commune d'Abidjan où se situe la gare de la compagnie de transport).</li>
                              <li><span className="font-bold text-[#3a6a8f]">2.</span> Mode de paiement : paiement via mobile money.</li>
                              <li>
                                <span className="font-bold text-[#3a6a8f]">3.</span> Moyens de paiement :
                                <ul className="mt-1 ml-4 space-y-0.5 list-none">
                                  <li>• Orange Money : <span className="font-semibold tabular-nums">{payCfg?.orange_number ?? ""}</span></li>
                                  <li>• Moov Money : <span className="font-semibold tabular-nums">{payCfg?.moov_number ?? ""}</span></li>
                                  <li>• MTN Money : <span className="font-semibold tabular-nums">{payCfg?.mtn_number ?? ""}</span></li>
                                  <li>• Wave : un lien de paiement Wave vous sera envoyé pour vous éviter les frais, ou au <span className="font-semibold tabular-nums">{payCfg?.wave_number ?? ""}</span></li>
                                </ul>
                              </li>
                              <li><span className="font-bold text-[#3a6a8f]">4.</span> Après quoi, un livreur ira déposer votre colis à la gare choisie (UTB, STC, etc.).</li>
                              <li><span className="font-bold text-[#3a6a8f]">5.</span> Une fois le livreur à la gare, l'agent de la compagnie en charge d'enregistrer votre colis estimera les frais d'expédition selon la taille et la valeur du colis. Vous enverrez ces frais directement au livreur en charge de votre expédition via mobile money, ou à l'agent de la compagnie de transport si vous le souhaitez.</li>
                              <li><span className="font-bold text-[#3a6a8f]">6.</span> Vous recevez les références d'expédition par WhatsApp.</li>
                              <li><span className="font-bold text-[#3a6a8f]">7.</span> Vous récupérez votre colis à l'arrivée dans votre ville avec une pièce d'identité.</li>
                            </ol>
                          </div>
                          <div className="bg-white rounded-xl p-3 border border-gray-100">
                            <div className="flex items-start gap-2">
                              <MapPin size={18} className="text-[#3a6a8f] mt-0.5 shrink-0" />
                              <p className="text-[13px] text-gray-700">
                                <span className="font-bold text-black">Frais</span> : transport jusqu'à la gare facturé selon la commune. Les frais de la compagnie sont réglés à la gare.
                              </p>
                            </div>
                          </div>
                          <div className="bg-white rounded-xl p-3 border border-gray-100">
                            <p className="text-[13px] font-bold text-black mb-2">Numéros de dépôt</p>
                            <div className="space-y-2">
                              {[
                                { label: "Orange Money", num: payCfg?.orange_number ?? "", logo: orangeMoneyLogo, bg: "#FFFFFF" },
                                { label: "Wave", num: payCfg?.wave_number ?? "", logo: waveLogo, bg: "#1DC8F0" },
                                { label: "MTN Money", num: payCfg?.mtn_number ?? "", logo: mtnMoneyLogo, bg: "#FFCC00" },
                                { label: "Moov Money", num: payCfg?.moov_number ?? "", logo: moovMoneyLogo, bg: "#FFFFFF" },
                              ].map((m) => (
                                <button
                                  key={m.label}
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard?.writeText(m.num);
                                    toast.success(`${m.label} copié`);
                                  }}
                                  className="w-full bg-white rounded-xl border border-gray-200 px-3 py-2.5 flex items-center gap-3 hover:bg-gray-50 active:bg-gray-100 transition-colors"
                                >
                                  <div
                                    className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 overflow-hidden border border-gray-100"
                                    style={{ background: m.bg }}
                                  >
                                    <img src={m.logo} alt={m.label} className="w-full h-full object-contain" />
                                  </div>
                                  <div className="flex-1 min-w-0 text-left">
                                    <p className="text-[13px] font-bold text-black">{m.label}</p>
                                    <p className="text-[14px] text-gray-700 tabular-nums">{m.num}</p>
                                  </div>
                                  <Copy size={16} className="text-gray-400 shrink-0" />
                                </button>
                              ))}
                            </div>
                          </div>
                        </>
                      )}
                      {opt.key === "reservation" && (
                        <>
                          <div className="bg-white rounded-xl p-3 border border-gray-100">
                            <p className="text-[14px] font-bold text-black mb-1">Réservez en versant un acompte</p>
                            <p className="text-[13px] text-gray-700 leading-relaxed">
                              Versez au minimum <span className="font-bold text-[#3a6a8f]">30%</span> du prix pour bloquer le produit à votre nom. Réglez le reste le jour de la livraison ou du retrait.
                            </p>
                          </div>
                          <div>
                            <p className="text-[13px] font-bold text-black mb-2">Numéros de dépôt</p>
                            <div className="space-y-2">
                              {[
                                { label: "Orange Money", num: payCfg?.orange_number, color: "#FF6600" },
                                { label: "Wave", num: payCfg?.wave_number, color: "#1DA1F2" },
                                { label: "MTN Money", num: payCfg?.mtn_number, color: "#FFCC00" },
                                { label: "Moov Money", num: payCfg?.moov_number, color: "#005BAA" },
                              ].filter(m => m.num).map((m) => (
                                <button
                                  key={m.label}
                                  type="button"
                                  onClick={() => {
                                    if (!m.num) return;
                                    navigator.clipboard?.writeText(m.num);
                                    toast.success(`${m.label} copié`);
                                  }}
                                  className="w-full bg-white rounded-xl border border-gray-200 px-3 py-2.5 flex items-center gap-3 hover:bg-gray-50 active:bg-gray-100 transition-colors"
                                >
                                  <div
                                    className="w-9 h-9 rounded-full flex items-center justify-center text-white text-[11px] font-bold shrink-0"
                                    style={{ background: m.color }}
                                  >
                                    {m.label.split(" ")[0].slice(0, 4)}
                                  </div>
                                  <div className="flex-1 min-w-0 text-left">
                                    <p className="text-[13px] font-bold text-black">{m.label}</p>
                                    <p className="text-[14px] text-gray-700 tabular-nums">{m.num}</p>
                                  </div>
                                  <Copy size={16} className="text-gray-400 shrink-0" />
                                </button>
                              ))}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setProofOpen(true)}
                            className="w-full bg-[#FFD700] hover:bg-[#FFC700] active:bg-[#FFB700] text-black font-bold text-[14px] rounded-full py-3 transition-colors"
                          >
                            Envoyer ma preuve de paiement
                          </button>
                        </>
                      )}
                      {opt.key === "recuperation" && (
                        <>
                          <div className="bg-white rounded-xl p-3 border border-gray-100">
                            <p className="text-[14px] font-bold text-black mb-1">Comment ça marche ?</p>
                            <ol className="text-[13px] text-gray-700 leading-relaxed space-y-1.5 list-none">
                              <li><span className="font-bold text-[#3a6a8f]">1.</span> Vous pouvez récupérer votre colis directement en magasin.</li>
                            </ol>
                          </div>
                          <div className="bg-white rounded-xl p-3 border border-gray-100 space-y-1.5">
                            <div className="flex items-start gap-2">
                              <MapPin size={18} className="text-[#3a6a8f] mt-0.5 shrink-0" />
                              <div>
                                <p className="text-[14px] font-bold text-black">Notre localisation</p>
                                <p className="text-[13px] text-gray-700 leading-relaxed mt-1">
                                  Nous sommes situés à <span className="font-semibold">Koumassi, carrefour Marie Dominique</span>, non loin de la pharmacie Marais.
                                </p>
                                <p className="text-[13px] text-gray-700 mt-1">
                                  <span className="font-semibold">Rue :</span> H192, 1246
                                </p>
                                <p className="text-[13px] text-gray-700 mt-1">
                                  <span className="font-semibold">Numéro à joindre :</span>{" "}
                                  <a href="tel:+2250777645389" className="text-[#3a6a8f] font-semibold tabular-nums">+225 0777645389</a>
                                </p>
                              </div>
                            </div>
                          </div>
                          <div className="bg-white rounded-xl p-3 border border-gray-100 space-y-1.5">
                            <p className="text-[14px] font-bold text-black">Conditions</p>
                            <p className="text-[13px] text-gray-700">• <span className="font-semibold">Jours d'ouverture :</span> du Lundi au Samedi</p>
                            <p className="text-[13px] text-gray-700">• <span className="font-semibold">Heures d'ouverture :</span> 08h à 17h GMT</p>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                  </>
                )}
                {isOpen && (
                  <div className="px-5 pb-6 -mt-1 animate-in fade-in slide-in-from-top-1 duration-200">
                    {/* ==== RÉCUPÉRATION ==== */}
                    {opt.key === "recuperation" && (
                      <div className="space-y-4">
                        <FloatingField label="Votre nom" required>
                          <input
                            type="text"
                            value={pickupName}
                            onChange={(e) => setPickupName(e.target.value)}
                            placeholder=""
                            className="w-full bg-transparent text-[16px] text-black placeholder:text-gray-400 focus:outline-none"
                          />
                        </FloatingField>

                        <FloatingField label="Date prévue pour la récupération" required>
                          <Popover>
                            <PopoverTrigger asChild>
                              <button
                                type="button"
                                className="w-full flex items-center justify-between text-left text-[16px] text-black"
                              >
                                <span className={cn(!pickupFormDate && "text-gray-400")}>
                                  {pickupFormDate
                                    ? format(pickupFormDate, "EEEE d MMMM yyyy", { locale: fr })
                                    : "Choisir une date"}
                                </span>
                                <CalendarIcon size={18} className="text-gray-400 shrink-0" />
                              </button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0 z-[110]" align="start">
                              <Calendar
                                mode="single"
                                selected={pickupFormDate}
                                onSelect={setPickupFormDate}
                                disabled={(date) => date < tomorrow}
                                locale={fr}
                                initialFocus
                                className="p-3 pointer-events-auto"
                              />
                            </PopoverContent>
                          </Popover>
                        </FloatingField>

                        <FloatingField label="Numéro de téléphone" required>
                          <input
                            type="tel"
                            inputMode="tel"
                            value={pickupPhone}
                            onChange={(e) => setPickupPhone(e.target.value)}
                            placeholder=""
                            className="w-full bg-transparent text-[16px] text-black placeholder:text-gray-400 focus:outline-none"
                          />
                        </FloatingField>

                        <DeliverySheetInfo kind="recuperation" />
                      </div>
                    )}

                    {/* ==== LIVRAISON ==== */}
                    {opt.key === "livraison" && (
                      <div
                        className="space-y-4"
                        role="group"
                        aria-labelledby={`delivery-section-${opt.key}-title`}
                      >
                        <h3
                          id={`delivery-section-${opt.key}-title`}
                          className="sr-only"
                        >
                          Formulaire de livraison à domicile
                        </h3>
                        <FloatingField label="Nom et prénom" required>
                          <input
                            type="text"
                            value={deliveryName}
                            onChange={(e) => setDeliveryName(e.target.value)}
                            placeholder="Nom et prénom"
                            autoComplete="name"
                            aria-required="true"
                            aria-label="Nom et prénom"
                            className="w-full bg-transparent text-[16px] text-black placeholder:text-gray-400 focus:outline-none"
                          />
                        </FloatingField>

                        <FloatingField label="Numéro de téléphone" required>
                          <input
                            type="tel"
                            inputMode="tel"
                            value={deliveryPhone}
                            onChange={(e) => setDeliveryPhone(e.target.value)}
                            placeholder="Numéro de téléphone"
                            autoComplete="tel"
                            aria-required="true"
                            aria-label="Numéro de téléphone"
                            className="w-full bg-transparent text-[16px] text-black placeholder:text-gray-400 focus:outline-none"
                          />
                        </FloatingField>

                        <FloatingField label="Ville de livraison" required>
                          <select
                            value={deliveryCommune}
                            onChange={(e) => {
                              setDeliveryCommune(e.target.value);
                              setDeliveryQuartier("");
                            }}
                            aria-required="true"
                            aria-label="Ville ou commune de livraison"
                            className="w-full bg-transparent text-[16px] text-black focus:outline-none appearance-none"
                          >
                            <option value="">Choisir une commune ou ville</option>
                            {getAllCommunes().map((c) => (
                              <option key={c} value={c}>{c}</option>
                            ))}
                          </select>
                        </FloatingField>

                        <FloatingField label="Quartier" required>
                          <input
                            type="text"
                            value={deliveryQuartier}
                            onChange={(e) => setDeliveryQuartier(e.target.value)}
                            placeholder="Quel est votre quartier ?"
                            list="quartier-suggestions"
                            autoComplete="address-level3"
                            aria-required="true"
                            aria-label="Quartier"
                            className="w-full bg-transparent text-[16px] text-black placeholder:text-gray-400 focus:outline-none"
                          />
                          <datalist id="quartier-suggestions">
                            {getQuartiersByCommune(deliveryCommune).map((q) => (
                              <option key={q.quartier} value={q.quartier} />
                            ))}
                          </datalist>
                        </FloatingField>

                        <FloatingField label="Date de livraison" required>
                          <Popover>
                            <PopoverTrigger asChild>
                              <button
                                type="button"
                                aria-required="true"
                                aria-label={
                                  deliveryFormDate
                                    ? `Date de livraison sélectionnée : ${format(deliveryFormDate, "EEEE d MMMM yyyy", { locale: fr })}. Cliquez pour modifier.`
                                    : "Choisir une date de livraison"
                                }
                                aria-haspopup="dialog"
                                className="w-full flex items-center justify-between text-left text-[16px] text-black"
                              >
                                <span className={cn(!deliveryFormDate && "text-gray-400")}>
                                  {deliveryFormDate
                                    ? format(deliveryFormDate, "EEEE d MMMM yyyy", { locale: fr })
                                    : "Choisir une date"}
                                </span>
                                <CalendarIcon size={18} className="text-gray-400 shrink-0" aria-hidden="true" />
                              </button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0 z-[110]" align="start">
                              <Calendar
                                mode="single"
                                selected={deliveryFormDate}
                                onSelect={setDeliveryFormDate}
                                disabled={(date) => date < tomorrow}
                                locale={fr}
                                initialFocus
                                className="p-3 pointer-events-auto"
                              />
                            </PopoverContent>
                          </Popover>
                        </FloatingField>

                        <FloatingField label="Taille du colis">
                          <div className="flex items-center justify-between">
                            <span className="text-[14px] font-medium text-black">
                              {cartParcelLabel}
                            </span>
                          </div>
                        </FloatingField>

                        <div
                          key={`fee-${deliveryCommune}-${deliveryQuartier}-${cartParcelType}`}
                          className="rounded-[14px] border border-gray-200 px-4 py-3 flex items-baseline justify-between animate-in fade-in zoom-in-95 duration-200"
                        >
                          <div className="min-w-0">
                            <p className="text-[12.5px] text-gray-500 uppercase tracking-wide">
                              Frais de livraison
                            </p>
                            <p className="text-[11.5px] text-gray-400 mt-0.5">
                              {cartParcelLabel}
                              {deliveryQuartier
                                ? ` · ${deliveryQuartier}`
                                : deliveryCommune
                                ? ` · ${deliveryCommune}`
                                : ""}
                            </p>
                          </div>
                          <p className="text-[18px] font-semibold text-black tabular-nums">
                            {deliveryFee > 0 ? (
                              <>
                                {deliveryFee.toLocaleString("fr-FR")} F
                                {!deliveryQuartier && deliveryCommune && (
                                  <span className="block text-[10.5px] font-normal text-gray-400 normal-case">
                                    estimation — précisez le quartier
                                  </span>
                                )}
                              </>
                            ) : (
                              <span className="text-[12px] font-normal text-gray-400">
                                Sélectionnez une commune
                              </span>
                            )}
                          </p>
                        </div>

                        <div
                          key={`total-${deliveryCommune}-${deliveryQuartier}-${cartParcelType}-${cartTotalPrice}`}
                          className="rounded-[14px] bg-gray-900 text-white px-4 py-3.5 flex items-baseline justify-between animate-in fade-in zoom-in-95 duration-200"
                        >
                          <p className="text-[14px]">Facture totale</p>
                          <p className="text-[20px] font-semibold tabular-nums">
                            {(cartTotalPrice + deliveryFee).toLocaleString("fr-FR")} F
                          </p>
                        </div>

                        {/* Bouton « Valider la commande » : enregistre les
                            coordonnées dans le brouillon checkout puis ouvre
                            WhatsApp avec le récapitulatif de commande. */}
                        <button
                          type="button"
                          onClick={() => {
                            const phoneDigits = deliveryPhone.replace(/\D/g, "");
                            if (!deliveryName.trim()) {
                              toast.error("Indiquez votre nom");
                              return;
                            }
                            if (phoneDigits.length < 8) {
                              toast.error("Numéro de téléphone invalide (8 chiffres min.)");
                              return;
                            }
                            if (!deliveryCommune) {
                              toast.error("Choisissez une commune ou ville de livraison");
                              return;
                            }
                            if (!deliveryQuartier.trim()) {
                              toast.error("Indiquez votre quartier");
                              return;
                            }
                            if (cartItems.length === 0) {
                              toast.error("Votre panier est vide");
                              return;
                            }
                            try {
                              localStorage.setItem(
                                "checkout_guest_v1",
                                JSON.stringify({
                                  customer_name: deliveryName.trim(),
                                  customer_phone: phoneDigits,
                                  customer_city: deliveryCommune,
                                  customer_commune: deliveryQuartier.trim(),
                                })
                              );
                            } catch {
                              /* ignore */
                            }
                            const lines: string[] = [];
                            lines.push("*Nouvelle commande - Livraison*");
                            lines.push("");
                            lines.push(`Client : ${deliveryName.trim()}`);
                            lines.push(`Téléphone : ${phoneDigits}`);
                            lines.push(`Adresse : ${deliveryQuartier.trim()}, ${deliveryCommune}`);
                            if (deliveryFormDate) {
                              lines.push(
                                `Date souhaitée : ${format(deliveryFormDate, "EEEE d MMMM yyyy", { locale: fr })}`
                              );
                            }
                            lines.push("");
                            lines.push("*Articles :*");
                            cartItems.forEach((it) => {
                              const unit = getItemPrice(it);
                              lines.push(
                                `• ${it.product.name} — ${it.quantity} × ${unit.toLocaleString("fr-FR")} F = ${(unit * it.quantity).toLocaleString("fr-FR")} F`
                              );
                            });
                            lines.push("");
                            lines.push(`Sous-total : ${cartTotalPrice.toLocaleString("fr-FR")} F`);
                            lines.push(
                                `Frais de livraison (${cartParcelLabel.toLowerCase()}) : ${deliveryFee.toLocaleString("fr-FR")} F`
                            );
                            lines.push(
                              `*Total : ${(cartTotalPrice + deliveryFee).toLocaleString("fr-FR")} F*`
                            );
                            const text = encodeURIComponent(lines.join("\n"));
                            window.open(
                              `https://wa.me/2250777645389?text=${text}`,
                              "_blank",
                              "noopener,noreferrer"
                            );
                            toast.success("Commande envoyée sur WhatsApp");
                            handleClose();
                          }}
                          className="w-full rounded-full bg-primary text-primary-foreground text-[16px] font-semibold py-3.5 active:scale-[0.98] transition-transform shadow-md"
                        >
                          Valider la commande
                        </button>

                        <DeliverySheetInfo kind="livraison" />
                      </div>
                    )}

                    {/* ==== EXPÉDITION ==== */}
                    {opt.key === "expedition" && (
                      <div className="space-y-4">
                        {/* Articles du panier — défilement horizontal auto */}
                        {cartItems.length === 0 ? (
                          <p className="text-[14px] text-gray-500">
                            Votre panier est vide.
                          </p>
                        ) : (
                          <div
                            ref={expeditionStripRef}
                            className="-mx-5 px-5 overflow-x-auto scroll-smooth focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-md"
                            role="region"
                            aria-label="Articles du panier (défilement automatique, utilisez les flèches gauche/droite pour naviguer)"
                            tabIndex={0}
                          >
                            <div className="flex gap-3 pb-1">
                              {cartItems.map((it) => {
                                const unit = getItemPrice(it);
                                const img =
                                  it.variant?.image_url ||
                                  (it.product as { image?: string; images?: string[] }).image ||
                                  (it.product as { image?: string; images?: string[] }).images?.[0] ||
                                  "";
                                return (
                                  <div key={lineKey(it)} className="w-[120px] shrink-0 relative">
                                    <button
                                      type="button"
                                      aria-label={`Retirer ${it.product.name}`}
                                      onClick={() =>
                                        removeFromCart(
                                          it.product.id,
                                          it.variant?.variant_id,
                                          (it as { bundleId?: string }).bundleId
                                        )
                                      }
                                      className="absolute top-1 right-1 z-10 w-6 h-6 rounded-full bg-black/70 text-white flex items-center justify-center shadow-sm hover:bg-black"
                                    >
                                      <X size={14} strokeWidth={2.5} />
                                    </button>
                                    {img ? (
                                      <img
                                        src={img}
                                        alt={it.product.name}
                                        className="w-[120px] h-[120px] rounded-xl object-cover bg-gray-100"
                                      />
                                    ) : (
                                      <div className="w-[120px] h-[120px] rounded-xl bg-gray-100" />
                                    )}
                                    <p className="mt-2 text-[13px] text-black leading-tight line-clamp-2">
                                      {it.product.name}
                                    </p>
                                    <VariantBadges variant={it.variant} className="mt-1" />
                                    <p className="text-[12px] text-gray-500 mt-0.5">
                                      {it.quantity} × {unit.toLocaleString("fr-FR")} F
                                    </p>
                                    <p className="text-[13px] font-semibold text-black tabular-nums mt-0.5">
                                      {(unit * it.quantity).toLocaleString("fr-FR")} F
                                    </p>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        <FloatingField label="Nom et prénom" required>
                          <input
                            type="text"
                            value={shipName}
                            onChange={(e) => setShipName(e.target.value)}
                            placeholder="Nom et prénom"
                            className="w-full bg-transparent text-[16px] text-black placeholder:text-gray-400 focus:outline-none"
                          />
                        </FloatingField>

                        <FloatingField label="Numéro de téléphone" required>
                          <input
                            type="tel"
                            inputMode="tel"
                            value={shipPhone}
                            onChange={(e) => setShipPhone(e.target.value)}
                            placeholder="Numéro de téléphone"
                            className="w-full bg-transparent text-[16px] text-black placeholder:text-gray-400 focus:outline-none"
                          />
                        </FloatingField>

                        <FloatingField label="Ville de destination" required>
                          <input
                            type="text"
                            value={shipCity}
                            onChange={(e) => setShipCity(e.target.value)}
                            placeholder="Ex : Bouaké, San-Pédro…"
                            className="w-full bg-transparent text-[16px] text-black placeholder:text-gray-400 focus:outline-none"
                          />
                        </FloatingField>

                        <FloatingField label="Nom de la compagnie de transport" required>
                          <input
                            type="text"
                            value={shipCompany}
                            onChange={(e) => setShipCompany(e.target.value)}
                            placeholder="Ex : UTB, STC, STIF…"
                            className="w-full bg-transparent text-[16px] text-black placeholder:text-gray-400 focus:outline-none"
                          />
                        </FloatingField>

                        <FloatingField label="Où se situe cette compagnie sur Abidjan ?" required>
                          <select
                            value={shipCompanyCommune}
                            onChange={(e) => {
                              setShipCompanyCommune(e.target.value);
                              if (e.target.value) setShowErrors(false);
                            }}
                            className={cn(
                              "w-full bg-transparent text-[16px] text-black focus:outline-none appearance-none",
                              showErrors && !shipCompanyCommune && "text-red-600"
                            )}
                          >
                            <option value="">Où se situe cette compagnie sur ABIDJAN ?</option>
                            {getAllCommunes().map((c) => (
                              <option key={c} value={c}>{c}</option>
                            ))}
                          </select>
                        </FloatingField>
                        {showErrors && !shipCompanyCommune && openKey === "expedition" && (
                          <p className="text-[12.5px] text-red-600 -mt-2 px-1">
                            Veuillez sélectionner où se situe la compagnie sur Abidjan avant de continuer.
                          </p>
                        )}

                        <FloatingField label="Taille du colis">
                          <div className="flex items-center justify-between">
                            <span className="text-[14px] font-medium text-black">
                              {cartParcelLabel}
                            </span>
                          </div>
                        </FloatingField>

                        <div
                          key={`shipfee-${shipCompanyCommune}-${cartParcelType}`}
                          className="rounded-[14px] border border-gray-200 px-4 py-3 flex items-baseline justify-between animate-in fade-in zoom-in-95 duration-200"
                        >
                          <div className="min-w-0">
                            <p className="text-[12.5px] text-gray-500 uppercase tracking-wide">
                              Frais de transport sur Abidjan
                            </p>
                            <p className="text-[11.5px] text-gray-400 mt-0.5">
                              {cartParcelLabel}
                              {shipCompanyCommune ? ` · ${shipCompanyCommune}` : ""}
                            </p>
                          </div>
                          <p className="text-[18px] font-semibold text-black tabular-nums">
                            {shipFee > 0
                              ? `${shipFee.toLocaleString("fr-FR")} F`
                              : "—"}
                          </p>
                        </div>

                        <FloatingField label="Date de livraison à la gare" required>
                          <Popover>
                            <PopoverTrigger asChild>
                              <button
                                type="button"
                                className="w-full flex items-center justify-between text-left text-[16px] text-black"
                              >
                                <span className={cn(!shipFormDate && "text-gray-400")}>
                                  {shipFormDate
                                    ? format(shipFormDate, "EEEE d MMMM yyyy", { locale: fr })
                                    : "Choisir une date"}
                                </span>
                                <CalendarIcon size={18} className="text-gray-400 shrink-0" />
                              </button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0 z-[110]" align="start">
                              <Calendar
                                mode="single"
                                selected={shipFormDate}
                                onSelect={setShipFormDate}
                                disabled={(date) => date < tomorrow}
                                locale={fr}
                                initialFocus
                                className="p-3 pointer-events-auto"
                              />
                            </PopoverContent>
                          </Popover>
                        </FloatingField>

                        <div
                          key={`shiptotal-${shipCompanyCommune}-${cartParcelType}-${cartTotalPrice}`}
                          className="rounded-[14px] bg-gray-900 text-white px-4 py-3.5 flex items-baseline justify-between animate-in fade-in zoom-in-95 duration-200"
                        >
                          <p className="text-[14px]">Facture totale</p>
                          <p className="text-[20px] font-semibold tabular-nums">
                            {(cartTotalPrice + shipFee).toLocaleString("fr-FR")} F
                          </p>
                        </div>

                        <div className="rounded-[14px] border border-amber-200 bg-amber-50 px-4 py-3 flex gap-3">
                          <AlertTriangle size={18} className="text-amber-600 mt-0.5 shrink-0" />
                          <p className="text-[12.5px] text-amber-900 leading-relaxed">
                            <strong>Nota bene&nbsp;:</strong> pour les expéditions, le paiement de
                            cette facture s'effectue en avance. Les frais de transport de la
                            compagnie sont réglés directement à la gare une fois le livreur sur place.
                          </p>
                        </div>

                        <DeliverySheetInfo kind="expedition" />
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        ) : view === "select" ? (
          /* Product selection step */
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pb-4 animate-in fade-in slide-in-from-right-2 duration-200">
            <p className="text-[14px] text-gray-500 mb-4">
              {openKey === "reservation"
                ? "Sélectionnez les produits du panier que vous souhaitez réserver."
                : "Voici les produits de votre panier. Décochez ceux que vous ne souhaitez pas inclure."}
            </p>
            {cartItems.length === 0 ? (
              <div className="bg-gray-50 rounded-xl px-4 py-6 text-center">
                <ShoppingBag size={28} className="mx-auto text-gray-400 mb-2" />
                <p className="text-[14px] text-gray-600">Votre panier est vide.</p>
              </div>
            ) : (
              <div
                ref={selectStripRef}
                className="-mx-5 px-5 overflow-x-auto scroll-smooth focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-md"
                role="region"
                aria-label="Sélection des articles du panier (défilement automatique, utilisez les flèches gauche/droite pour naviguer)"
                tabIndex={0}
              >
                <div className="flex gap-3 pb-1">
                  {cartItems.map((item) => {
                    const k = lineKey(item);
                    const checked = selectedKeys.has(k);
                    const unit = getItemPrice(item);
                    const lineTotal = unit * item.quantity;
                    const img =
                      item.variant?.image_url ||
                      (item.product as { image?: string; images?: string[] }).image ||
                      (item.product as { image?: string; images?: string[] }).images?.[0] ||
                      "";
                    return (
                      <div key={k} className="w-[120px] shrink-0 relative">
                        {/* Bouton supprimer */}
                        <button
                          type="button"
                          aria-label={`Retirer ${item.product.name}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            removeFromCart(
                              item.product.id,
                              item.variant?.variant_id,
                              (item as { bundleId?: string }).bundleId
                            );
                          }}
                          className="absolute top-1 right-1 z-10 w-6 h-6 rounded-full bg-black/70 text-white flex items-center justify-center shadow-sm hover:bg-black"
                        >
                          <X size={14} strokeWidth={2.5} />
                        </button>
                        {/* Image cliquable = bascule la sélection */}
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedKeys((prev) => {
                              const next = new Set(prev);
                              if (next.has(k)) next.delete(k);
                              else next.add(k);
                              return next;
                            });
                          }}
                          className="block w-[120px] text-left"
                        >
                          <div className="relative">
                            {img ? (
                              <img
                                src={img}
                                alt={item.product.name}
                                className={cn(
                                  "w-[120px] h-[120px] rounded-xl object-cover bg-gray-100 transition-all",
                                  checked ? "ring-2 ring-black" : "opacity-90"
                                )}
                              />
                            ) : (
                              <div className="w-[120px] h-[120px] rounded-xl bg-gray-100" />
                            )}
                            {/* Badge coche */}
                            <div
                              className={cn(
                                "absolute bottom-1 left-1 w-[22px] h-[22px] rounded-md border-2 flex items-center justify-center transition-colors",
                                checked
                                  ? "bg-black border-black"
                                  : "bg-white/90 border-gray-300"
                              )}
                            >
                              {checked && (
                                <CheckCircle2 size={14} className="text-white" strokeWidth={3} />
                              )}
                            </div>
                          </div>
                          <p className="mt-2 text-[13px] text-black leading-tight line-clamp-2">
                            {item.product.name}
                          </p>
                          <VariantBadges variant={item.variant} className="mt-1" />
                          <p className="text-[12px] text-gray-500 mt-0.5">
                            {item.quantity} × {unit.toLocaleString("fr-FR")} F
                          </p>
                          <p className="text-[13px] font-semibold text-black tabular-nums mt-0.5">
                            {lineTotal.toLocaleString("fr-FR")} F
                          </p>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {selectedItems.length > 0 && (
              <div className="mt-5 rounded-xl bg-gray-50 px-4 py-3 flex items-baseline justify-between">
                <p className="text-[14px] text-gray-600">
                  {cartSummary.totalQty} article{cartSummary.totalQty > 1 ? "s" : ""} sélectionné
                  {cartSummary.totalQty > 1 ? "s" : ""}
                </p>
                <p className="text-[17px] font-semibold text-black tabular-nums">
                  {cartSummary.totalPrice.toLocaleString("fr-FR")} F
                </p>
              </div>
            )}
          </div>
        ) : view === "recap" ? (
          /* Recap step */
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pb-4 animate-in fade-in slide-in-from-right-2 duration-200">
            <div className="bg-amber-50 rounded-xl px-4 py-3 mb-5 flex gap-3">
              <AlertTriangle size={20} className="text-amber-600 mt-0.5 shrink-0" />
              <p className="text-[13.5px] text-amber-900 leading-relaxed">
                Vérifiez les informations ci-dessous avant de confirmer. Toute modification annulera ce récapitulatif.
              </p>
            </div>

            {/* Products */}
            <div className="rounded-xl border border-gray-200 mb-4 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                <p className="text-[13px] text-gray-500 uppercase tracking-wide">Produits</p>
                <button
                  type="button"
                  onClick={() => editFromRecap("products")}
                  className="text-[13px] text-black underline-offset-2 hover:underline flex items-center gap-1"
                >
                  <Pencil size={13} /> Modifier
                </button>
              </div>
              <div className="divide-y divide-gray-100">
                {selectedItems.map((item) => {
                  const unit = getItemPrice(item);
                  return (
                    <div key={lineKey(item)} className="px-4 py-2.5 flex items-baseline justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <p className="text-[14.5px] text-black leading-tight line-clamp-1">
                          {item.product.name}
                        </p>
                        <p className="text-[12.5px] text-gray-500 mt-0.5">
                          {item.quantity} × {unit.toLocaleString("fr-FR")} F
                        </p>
                      </div>
                      <p className="text-[14px] font-semibold text-black tabular-nums">
                        {(unit * item.quantity).toLocaleString("fr-FR")} F
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Amounts */}
            <div className="rounded-xl border border-gray-200 mb-4 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                <p className="text-[13px] text-gray-500 uppercase tracking-wide">Montants</p>
                <button
                  type="button"
                  onClick={() => editFromRecap("amounts")}
                  className="text-[13px] text-black underline-offset-2 hover:underline flex items-center gap-1"
                >
                  <Pencil size={13} /> Modifier
                </button>
              </div>
              <div className="divide-y divide-gray-100">
                <RecapRow label="Quantité totale" value={`${cartSummary.totalQty}`} />
                <RecapRow
                  label="Prix total du produit"
                  value={`${parsedPrice.toLocaleString("fr-FR")} F`}
                />
                <RecapRow
                  label="Acompte versé"
                  value={`${parsedAmount.toLocaleString("fr-FR")} F`}
                />
                <RecapRow
                  label="Solde à régler"
                  value={`${Math.max(parsedPrice - parsedAmount, 0).toLocaleString("fr-FR")} F`}
                  highlight
                />
              </div>
            </div>

            {/* Fulfillment + Date */}
            <div className="rounded-xl border border-gray-200 mb-2 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                <p className="text-[13px] text-gray-500 uppercase tracking-wide">
                  Remise
                </p>
                <button
                  type="button"
                  onClick={() => editFromRecap("fulfillment")}
                  className="text-[13px] text-black underline-offset-2 hover:underline flex items-center gap-1"
                >
                  <Pencil size={13} /> Modifier
                </button>
              </div>
              <div className="divide-y divide-gray-100">
                <RecapRow
                  label="Mode"
                  value={fulfillment === "pickup" ? "Récupération en magasin" : "Livraison à domicile"}
                />
                <RecapRow
                  label={fulfillment === "pickup" ? "Date de récupération" : "Date de livraison"}
                  value={pickupDate ? format(pickupDate, "EEEE d MMMM yyyy", { locale: fr }) : "—"}
                />
              </div>
            </div>
          </div>
        ) : (
          /* Reservation confirmation step */
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pb-4 animate-in fade-in slide-in-from-right-2 duration-200">
            <div className="bg-gray-50 rounded-xl px-4 py-3 mb-5 flex gap-3">
              <CheckCircle2 size={20} className="text-black mt-0.5 shrink-0" />
              <p className="text-[13.5px] text-gray-700 leading-relaxed">
                Versez un acompte pour bloquer le produit. Récupérez-le ou faites-vous livrer le jour choisi en réglant le reste.
              </p>
            </div>

            <div className="mb-5">
              <DeliverySheetInfo kind="reservation" />
            </div>

            {/* Coordonnées invité */}
            {(
              <div className="rounded-xl border border-gray-200 px-4 py-4 mb-5 space-y-4 bg-white">
                <div>
                  <p className="text-[13px] text-gray-500 uppercase tracking-wide">Vos coordonnées</p>
                  <p className="text-[12px] text-gray-400 mt-1 leading-snug">
                    Indiquez votre nom et numéro pour finaliser la commande.
                  </p>
                </div>
                <label className="block">
                  <span className="text-[14px] text-gray-500 block mb-1.5">Nom complet</span>
                  <input
                    type="text"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="Ex : Aïcha Koné"
                    className="w-full h-[48px] px-4 rounded-xl border border-gray-200 bg-white text-[16px] text-black focus:border-black focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-[14px] text-gray-500 block mb-1.5">Numéro de téléphone</span>
                  <input
                    type="tel"
                    inputMode="tel"
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    placeholder="Ex : 07 12 34 56 78"
                    className="w-full h-[48px] px-4 rounded-xl border border-gray-200 bg-white text-[16px] text-black focus:border-black focus:outline-none tabular-nums"
                  />
                </label>
              </div>
            )}

            {/* Auto-detected cart summary */}
            {cartSummary.totalPrice > 0 && (
              <div className="rounded-xl border border-gray-200 px-4 py-3 mb-5 bg-white">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-[13px] text-gray-500">Panier détecté</p>
                  <span className="text-[11px] uppercase tracking-wide text-green-600 font-semibold">
                    Auto
                  </span>
                </div>
                <div className="flex items-baseline justify-between">
                  <p className="text-[15px] text-black">
                    {cartSummary.totalQty} article{cartSummary.totalQty > 1 ? "s" : ""}
                  </p>
                  <p className="text-[17px] text-black font-semibold tabular-nums">
                    {cartSummary.totalPrice.toLocaleString("fr-FR")} F
                  </p>
                </div>
                <p className="text-[12px] text-gray-500 mt-1.5">
                  Acompte suggéré : 30 % du total
                </p>
              </div>
            )}

            {/* Numéros Mobile Money pour le dépôt + preuve de paiement */}
            <div className="rounded-xl border border-gray-200 bg-white px-4 py-4 mb-5">
              <div className="flex items-center justify-between mb-3">
                <p className="text-[14px] font-semibold text-black">Numéros pour le dépôt</p>
                <span className="text-[11px] uppercase tracking-wide text-gray-500">Mobile Money</span>
              </div>
              <div className="space-y-2">
                {[
                  { label: "Orange Money", num: payCfg?.orange_number, color: "#FF6600" },
                  { label: "Wave / Moov", num: payCfg?.wave_number || payCfg?.moov_number, color: "#1DA1F2" },
                  { label: "MTN Money", num: payCfg?.mtn_number, color: "#FFCC00" },
                ].map((m) => (
                  <button
                    key={m.label}
                    type="button"
                    onClick={() => {
                      if (!m.num) return;
                      navigator.clipboard?.writeText(m.num).then(
                        () => toast.success(`Numéro ${m.label} copié`),
                        () => toast.error("Impossible de copier")
                      );
                    }}
                    className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg border border-gray-200 hover:bg-[#FFF8D6] active:bg-[#FFE97A] transition-colors"
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ background: m.color }} />
                      <span className="text-[13.5px] text-black">{m.label}</span>
                    </span>
                    <span className="text-[14px] font-semibold tabular-nums text-black">
                      {m.num || "—"}
                    </span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setProofOpen(true)}
                className="mt-4 w-full h-[46px] rounded-xl bg-[#FFD700] hover:bg-[#FFC700] active:scale-[0.99] text-black font-semibold text-[14.5px] flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                Envoyer ma preuve de paiement
              </button>
              <p className="text-[11.5px] text-gray-500 mt-2 leading-snug">
                Faites votre dépôt sur l'un des numéros ci-dessus, puis envoyez la capture d'écran pour valider votre réservation.
              </p>
            </div>

            {/* Deposit amount */}
            <label className="block mb-5">
              <span className="text-[14px] text-gray-500 block mb-2">
                Montant de l'acompte (FCFA)
              </span>
              <div className="relative">
                <BadgePercent
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  type="text"
                  inputMode="numeric"
                  ref={depositInputRef}
                  value={depositAmount}
                  onChange={(e) => {
                    setDepositAmount(e.target.value.replace(/\D/g, ""));
                    setDepositManuallyEdited(true);
                  }}
                  placeholder="Ex : 5000"
                  className={cn(
                    "w-full h-[52px] pl-10 pr-4 rounded-xl border text-[17px] text-black bg-white focus:outline-none transition-colors tabular-nums",
                    showErrors && depositError
                      ? "border-red-500 focus:border-red-500"
                      : "border-gray-200 focus:border-black"
                  )}
                />
              </div>
              {showErrors && depositError && (
                <p className="text-[12.5px] text-red-600 mt-1.5 px-1">
                  {depositError}
                </p>
              )}
            </label>

            {/* Product price */}
            <label className="block mb-5">
              <span className="text-[14px] text-gray-500 block mb-2">
                Prix total du produit (FCFA)
              </span>
              <div className="relative">
                <Tag
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  type="text"
                  inputMode="numeric"
                  ref={priceInputRef}
                  value={productPrice}
                  onChange={(e) => {
                    setProductPrice(e.target.value.replace(/\D/g, ""));
                    setPriceManuallyEdited(true);
                  }}
                  placeholder="Ex : 25000"
                  className={cn(
                    "w-full h-[52px] pl-10 pr-4 rounded-xl border text-[17px] text-black bg-white focus:outline-none transition-colors tabular-nums",
                    showErrors && priceError
                      ? "border-red-500 focus:border-red-500"
                      : "border-gray-200 focus:border-black"
                  )}
                />
              </div>
              {showErrors && priceError && (
                <p className="text-[12.5px] text-red-600 mt-1.5 px-1">
                  {priceError}
                </p>
              )}
              {!priceManuallyEdited && cartSummary.totalPrice > 0 && (
                <p className="text-[12px] text-gray-400 mt-1.5 px-1">
                  Synchronisé avec le panier
                </p>
              )}
            </label>

            {/* Remaining balance estimate */}
            {(() => {
              const a = parseInt(depositAmount.replace(/\D/g, ""), 10) || 0;
              const p = parseInt(productPrice.replace(/\D/g, ""), 10) || 0;
              if (!p) return null;
              const remaining = Math.max(p - a, 0);
              const overpaid = a > p;
              return (
                <div
                  className={cn(
                    "rounded-xl px-4 py-3 mb-5 flex items-center gap-3",
                    overpaid ? "bg-red-50" : "bg-gray-50"
                  )}
                >
                  <Wallet
                    size={20}
                    className={cn("shrink-0", overpaid ? "text-red-600" : "text-black")}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] text-gray-500 leading-tight">
                      Reste à payer après l'acompte
                    </p>
                    <p
                      className={cn(
                        "text-[19px] font-semibold tabular-nums leading-tight mt-0.5",
                        overpaid ? "text-red-600" : "text-black"
                      )}
                    >
                      {remaining.toLocaleString("fr-FR")} F
                    </p>
                    {overpaid && (
                      <p className="text-[12px] text-red-600 mt-1">
                        L'acompte dépasse le prix du produit
                      </p>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* Fulfillment choice */}
            <div className="mb-5" ref={fulfillmentRef}>
              <span className="text-[14px] text-gray-500 block mb-2">
                Mode de réception du colis
              </span>
              <Popover>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    className="w-full h-[52px] px-4 rounded-xl border border-gray-200 bg-white flex items-center gap-3 text-left text-[17px] transition-colors hover:border-black"
                  >
                    {fulfillment === "pickup" ? (
                      <Store size={18} className="text-gray-500 shrink-0" />
                    ) : (
                      <Truck size={18} className="text-gray-500 shrink-0" />
                    )}
                    <span className="flex-1 text-black">
                      {fulfillment === "pickup" ? "Récupération" : "Livraison"}
                    </span>
                    <ChevronDown size={18} className="text-gray-400 shrink-0" />
                  </button>
                </PopoverTrigger>
                <PopoverContent
                  align="start"
                  sideOffset={6}
                  className="p-1 z-[110] rounded-xl shadow-lg border border-gray-200"
                  style={{ width: "var(--radix-popover-trigger-width)" }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setFulfillment("pickup");
                      (document.activeElement as HTMLElement)?.blur();
                    }}
                    className={cn(
                      "w-full h-[48px] px-3 rounded-lg flex items-center gap-3 text-left text-[15px] transition-colors",
                      fulfillment === "pickup"
                        ? "bg-black text-white"
                        : "bg-white text-black hover:bg-gray-50"
                    )}
                  >
                    <Store size={18} />
                    <span className="flex-1 font-medium">Récupération</span>
                    {fulfillment === "pickup" && <CheckCircle2 size={18} />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFulfillment("delivery");
                      (document.activeElement as HTMLElement)?.blur();
                    }}
                    className={cn(
                      "w-full h-[48px] px-3 rounded-lg flex items-center gap-3 text-left text-[15px] transition-colors mt-1",
                      fulfillment === "delivery"
                        ? "bg-black text-white"
                        : "bg-white text-black hover:bg-gray-50"
                    )}
                  >
                    <Truck size={18} />
                    <span className="flex-1 font-medium">Livraison</span>
                    {fulfillment === "delivery" && <CheckCircle2 size={18} />}
                  </button>
                </PopoverContent>
              </Popover>
            </div>

            {/* Date picker */}
            <div className="mb-2">
              <span className="text-[14px] text-gray-500 block mb-2">
                Date de {fulfillment === "pickup" ? "récupération" : "livraison"}
              </span>
              <Popover>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    className={cn(
                      "w-full h-[52px] px-4 rounded-xl border bg-white flex items-center gap-3 text-left text-[17px] transition-colors hover:border-black",
                      !pickupDate && "text-gray-400",
                      showErrors && dateError ? "border-red-500" : "border-gray-200"
                    )}
                  >
                    <CalendarIcon size={18} className="text-gray-400 shrink-0" />
                    {pickupDate
                      ? format(pickupDate, "EEEE d MMMM yyyy", { locale: fr })
                      : "Choisir une date"}
                  </button>
                </PopoverTrigger>
                <PopoverContent
                  className="w-auto p-0 z-[110]"
                  align="start"
                >
                  <Calendar
                    mode="single"
                    selected={pickupDate}
                    onSelect={setPickupDate}
                    disabled={(date) => date < tomorrow}
                    locale={fr}
                    initialFocus
                    className={cn("p-3 pointer-events-auto")}
                  />
                </PopoverContent>
              </Popover>
              {showErrors && dateError && (
                <p className="text-[12.5px] text-red-600 mt-1.5 px-1">
                  {dateError}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Footer button — sticky en bas du sheet avec fond opaque qui
            couvre intégralement la zone de scroll interne (le contenu
            défilant ne transparaît jamais derrière le bouton). Bordure
            haute + ombre douce pour le détacher visuellement. */}
      </div>
      <PaymentProofModal open={proofOpen} onOpenChange={setProofOpen} />
    </>
  );
};

export default DeliveryOptionsSheet;