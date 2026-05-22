import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { X, ArrowLeft, Minus, Plus, Trash2, Calendar as CalendarIcon, Upload, CheckCircle2, Share2, Package } from "lucide-react";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { useCart, getItemPrice } from "@/context/CartContext";
import { formatPrice } from "@/hooks/useProducts";
import { supabase } from "@/integrations/supabase/client";
import { getAllCommunes } from "@/data/deliveryFees";
import { INTERIOR_LOCALITY_NAMES, ALL_CI_LOCALITY_NAMES } from "@/data/ivoryCoastLocalities";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import DeliveryLocationPicker from "@/components/DeliveryLocationPicker";
import { submitOrderWithRetry } from "@/utils/pendingOrdersQueue";
import { usePaymentConfig, DEFAULT_PAYMENT_CONFIG, buildPayLink } from "@/lib/payment-config";
import { Copy } from "lucide-react";
import {
  colisTypeLabel,
  detectColisType,
  getTariffFeeForColis,
  matchDeliveryTariff,
  type DeliveryTariffLike,
} from "@/utils/deliveryFees";
import { cartHasAnyFreeDelivery, isFreeDeliveryCommune } from "@/lib/free-delivery";

const GREEN = "#25D366";

const ABIDJAN_COMMUNES = getAllCommunes();
// Liste complète des localités intérieures (départements + sous-préfectures
// + communes) issue du PDF officiel "communes_de_ci".
const INTERIOR_CITIES = INTERIOR_LOCALITY_NAMES;

const ALL_LOCATIONS: Array<{ value: string; label: string; type: "abidjan" | "direct" | "interior" }> = [
  ...ABIDJAN_COMMUNES.map((c) => ({ value: c, label: c, type: "abidjan" as const })),
  { value: "GRAND-BASSAM", label: "Grand-Bassam", type: "direct" },
  { value: "BINGERVILLE", label: "Bingerville", type: "direct" },
  ...INTERIOR_CITIES.map((c) => ({ value: c.toUpperCase(), label: c, type: "interior" as const })),
];

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const PAYMENT_METHODS = [
  { id: "wave", label: "Wave" },
  { id: "orange", label: "Orange Money" },
  { id: "mtn", label: "MTN Money" },
  { id: "moov", label: "Moov Money" },
];

type Step = 1 | 2 | 3 | 4 | 5;

const DEPOSIT_METHODS = [
  { id: "orange", label: "Orange Money", short: "Oran", color: "#FF6600", numberKey: "orange_number" },
  { id: "wave", label: "Wave", short: "Wave", color: "#1DA1F2", numberKey: "wave_number" },
  { id: "mtn", label: "MTN Money", short: "MTN", color: "#FFCC00", numberKey: "mtn_number" },
  { id: "moov", label: "Moov Money", short: "Moov", color: "#0066CC", numberKey: "moov_number" },
] as const;

const InteriorPaymentSection = ({
  cfg, amount, paymentMethod, setPaymentMethod, proofFile, setProofFile,
}: {
  cfg: typeof DEFAULT_PAYMENT_CONFIG;
  amount: number;
  paymentMethod: string;
  setPaymentMethod: (v: string) => void;
  proofFile: File | null;
  setProofFile: (f: File | null) => void;
}) => {
  const waveLink = buildPayLink("wave", String(amount), cfg);
  const copy = (val: string) => {
    try { navigator.clipboard.writeText(val); toast.success("Numéro copié"); } catch { /* ignore */ }
  };
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-[13px] text-amber-900 leading-relaxed">
        ℹ️ Pour les expéditions à l'intérieur du pays, <b>le paiement de votre commande se fait en avance</b>{" "}
        avant le dépôt à la gare. Choisissez un moyen de paiement, payez le montant total, puis envoyez la
        capture d'écran de votre paiement.
      </div>

      <div>
        <p className="text-[13px] font-semibold text-black mb-2">Numéros de dépôt</p>
        <div className="space-y-2">
          {DEPOSIT_METHODS.map((m) => {
            const num = (cfg as any)[m.numberKey] as string;
            const active = paymentMethod === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setPaymentMethod(m.id)}
                className={cn(
                  "w-full flex items-center gap-3 rounded-2xl border bg-white px-3 py-2.5 text-left transition-colors",
                  active ? "border-[#25D366] ring-2 ring-[#25D366]/20" : "border-gray-200"
                )}
              >
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-white text-[11px] font-bold shrink-0"
                  style={{ background: m.color }}
                >
                  {m.short}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[13.5px] font-semibold text-black">{m.label}</p>
                  <p className="text-[13px] text-gray-600 tabular-nums">{num}</p>
                </div>
                <span
                  role="button"
                  onClick={(e) => { e.stopPropagation(); copy(num); }}
                  className="text-gray-400 hover:text-gray-600 p-1"
                  aria-label="Copier"
                >
                  <Copy size={16} />
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {paymentMethod === "wave" && waveLink && (
        <a
          href={waveLink.url}
          target="_blank"
          rel="noreferrer"
          className="block text-center w-full h-12 leading-[48px] rounded-full text-white font-semibold text-[14px]"
          style={{ backgroundColor: GREEN }}
        >
          Payer {formatPrice(amount)} via Wave →
        </a>
      )}

      <div>
        <p className="text-[13px] font-semibold text-black mb-2">Preuve de paiement</p>
        <label className="block border-2 border-dashed border-gray-300 rounded-2xl p-4 text-center cursor-pointer hover:border-[#25D366] transition-colors">
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => setProofFile(e.target.files?.[0] || null)}
          />
          {proofFile ? (
            <div className="flex items-center gap-3">
              <img src={URL.createObjectURL(proofFile)} alt="" className="w-12 h-12 rounded-lg object-cover" />
              <span className="text-[13px] text-gray-700 truncate flex-1 text-left">{proofFile.name}</span>
            </div>
          ) : (
            <div className="text-[13px] text-gray-500">
              <Upload size={20} className="mx-auto mb-1 text-gray-400" />
              📎 Envoyer une capture d'écran de votre paiement
            </div>
          )}
        </label>
        {proofFile && paymentMethod && (
          <p className="text-[12px] text-[#128C7E] mt-2 text-center">
            ✓ Preuve prête. Cliquez sur « Confirmer votre commande » ci-dessous pour recevoir votre reçu.
          </p>
        )}
      </div>
    </div>
  );
};

const StepDots = ({ current }: { current: Step }) => (
  <div className="flex items-center gap-1.5 px-4 pt-3">
    {[1, 2, 3, 4, 5].map((n) => (
      <div
        key={n}
        className={cn(
          "h-1 flex-1 rounded-full transition-colors",
          n < current ? "bg-[#128C7E]" : n === current ? "bg-[#25D366]" : "bg-gray-200"
        )}
      />
    ))}
  </div>
);

const FloatingInput = ({
  label, value, onChange, type = "text", inputMode, autoFocus,
}: {
  label: string; value: string; onChange: (v: string) => void;
  type?: string; inputMode?: "text" | "tel" | "numeric" | "email"; autoFocus?: boolean;
}) => {
  const id = useMemo(() => `f-${Math.random().toString(36).slice(2, 8)}`, []);
  const filled = value.length > 0;
  return (
    <div className="relative">
      <input
        id={id}
        type={type}
        inputMode={inputMode}
        value={value}
        autoFocus={autoFocus}
        onChange={(e) => onChange(e.target.value)}
        className="peer w-full h-14 rounded-[14px] border border-gray-300 bg-white px-4 pt-4 pb-1.5 text-[15px] text-black outline-none focus:border-[#25D366] focus:ring-2 focus:ring-[#25D366]/20 transition-colors"
        placeholder=" "
      />
      <label
        htmlFor={id}
        className={cn(
          "absolute left-3 top-1/2 -translate-y-1/2 px-1 bg-white text-gray-500 text-[14px] pointer-events-none transition-all",
          filled && "top-2 -translate-y-0 text-[11px] text-[#128C7E] font-medium",
          "peer-focus:top-2 peer-focus:-translate-y-0 peer-focus:text-[11px] peer-focus:text-[#128C7E] peer-focus:font-medium"
        )}
      >
        {label}
      </label>
    </div>
  );
};

const PrimaryButton = ({
  children, onClick, disabled, loading,
}: { children: React.ReactNode; onClick: () => void; disabled?: boolean; loading?: boolean }) => (
  <button
    onClick={onClick}
    disabled={disabled || loading}
    className="w-full h-14 rounded-full bg-black text-white font-semibold text-[15px] disabled:opacity-50 active:scale-[0.98] transition-transform"
  >
    {loading ? "Veuillez patienter…" : children}
  </button>
);

const Row = ({ label, value, bold }: { label: string; value: string; bold?: boolean }) => (
  <div className="flex justify-between items-baseline gap-3">
    <span className="text-gray-500">{label}</span>
    <span className={cn("text-right tabular-nums", bold ? "text-[15px] font-bold text-black" : "text-black")}>
      {value}
    </span>
  </div>
);

const CheckoutDrawer = () => {
  const { items, updateQuantity, removeFromCart, totalPrice, clearCart } = useCart();
  const { data: paymentCfg } = usePaymentConfig();
  const cfg = paymentCfg || DEFAULT_PAYMENT_CONFIG;

  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>(1);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [mode, setMode] = useState<"abidjan" | "interior">("abidjan");
  const [location, setLocation] = useState<string>("");
  const [quartier, setQuartier] = useState("");
  const [transport, setTransport] = useState("");
  const [interiorPickupCommune, setInteriorPickupCommune] = useState("");
  const [option, setOption] = useState<"scheduled" | "reservation" | null>(null);
  const [scheduledDate, setScheduledDate] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<string>("");
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<{
    orderNumber: string; total: number; fee: number; optionLabel: string; locationLabel: string;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    try {
      const raw = localStorage.getItem("checkout_guest_v1");
      if (raw) {
        const g = JSON.parse(raw);
        if (!name && (g.customer_name || g.name)) setName(g.customer_name || g.name);
        if (!phone && (g.customer_phone || g.phone)) setPhone(g.customer_phone || g.phone);
      }
    } catch { /* ignore */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    const openDrawer = () => {
      setStep(1);
      setConfirmation(null);
      setOpen(true);
    };
    window.addEventListener("open-checkout-drawer", openDrawer);
    window.addEventListener("open-cart-sheet", openDrawer);
    window.addEventListener("open-delivery-sheet", openDrawer);
    return () => {
      window.removeEventListener("open-checkout-drawer", openDrawer);
      window.removeEventListener("open-cart-sheet", openDrawer);
      window.removeEventListener("open-delivery-sheet", openDrawer);
    };
  }, []);

  const isInterior = mode === "interior";
  const selectedLocation = isInterior
    ? ALL_LOCATIONS.find((l) => l.value === location && l.type === "interior")
    : { value: "ABIDJAN", label: "Abidjan", type: "direct" as const };
  const [gpsFee, setGpsFee] = useState<number | null>(null);
  const [gpsAddress, setGpsAddress] = useState<string>("");
  const [gpsZone, setGpsZone] = useState<string>("");
  const [deliveryTariffs, setDeliveryTariffs] = useState<DeliveryTariffLike[]>([]);
  const cartProductIds = useMemo(
    () => Array.from(new Set(items.map((it) => it.product.id).filter((id) => UUID_RE.test(id)))),
    [items],
  );
  const [cartParcelSizes, setCartParcelSizes] = useState<Map<string, string>>(new Map());

  useEffect(() => {
    if (cartProductIds.length === 0) {
      setCartParcelSizes(new Map());
      return;
    }

    let cancelled = false;
    supabase
      .from("products")
      .select("id, parcel_size")
      .in("id", cartProductIds)
      .then(({ data }) => {
        if (cancelled) return;
        setCartParcelSizes(new Map((data ?? []).map((product) => [product.id, product.parcel_size ?? "small"])));
      });

    return () => {
      cancelled = true;
    };
  }, [cartProductIds]);

  useEffect(() => {
    let cancelled = false;
    (supabase.from("delivery_fees" as any) as any)
      .select("id, zone_name, city, commune, administrative_region, location_type, search_terms, small_parcel_fee, large_parcel_fee, very_large_parcel_fee")
      .then(({ data }: { data: DeliveryTariffLike[] | null }) => {
        if (!cancelled) setDeliveryTariffs(data ?? []);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Stable callback so the picker's effect doesn't re-run unnecessarily.
  const handleGpsDelivery = useCallback(
    (fee: number, address: string, _km: number, _colis: string, zone: string) => {
      setGpsFee(fee > 0 ? fee : null);
      setGpsAddress(address);
      setGpsZone(zone);
    },
    [],
  );

  // Reset GPS-derived fee whenever the cart empties.
  useEffect(() => {
    if (items.length === 0) {
      setGpsFee(null);
      setGpsAddress("");
      setGpsZone("");
    }
  }, [items.length]);

  const detectedColis = useMemo(
    () =>
      detectColisType(
        items.map((it) => ({
          parcel_size: cartParcelSizes.get(it.product.id) ?? (it.product as any)?.parcel_size,
          quantity: it.quantity,
        })),
      ),
    [items, cartParcelSizes],
  );

  const handleOfficialZoneSelected = useCallback((tariff: DeliveryTariffLike) => {
    setQuartier(tariff.zone_name);
    setGpsZone(tariff.zone_name);
    setGpsAddress([tariff.zone_name, tariff.commune].filter(Boolean).join(" — "));
    setGpsFee(getTariffFeeForColis(tariff, detectedColis));
  }, [detectedColis]);

  // Tarif de dépôt à la gare (Abidjan) pour les expéditions intérieur,
  // calculé en fonction de la commune où se trouve la compagnie de transport.
  const interiorPickupTariff = useMemo(() => {
    if (!isInterior || !interiorPickupCommune) return null;
    return matchDeliveryTariff(interiorPickupCommune, deliveryTariffs);
  }, [isInterior, interiorPickupCommune, deliveryTariffs]);
  const interiorPickupFees = useMemo(() => {
    if (!interiorPickupTariff) return null;
    return {
      small: getTariffFeeForColis(interiorPickupTariff, "petit"),
      large: getTariffFeeForColis(interiorPickupTariff, "gros"),
      veryLarge: getTariffFeeForColis(interiorPickupTariff, "tres_gros"),
    };
  }, [interiorPickupTariff]);
  const interiorPickupFee = interiorPickupTariff
    ? getTariffFeeForColis(interiorPickupTariff, detectedColis)
    : null;

  const matchedDeliveryTariff = useMemo(() => {
    if (!selectedLocation || isInterior) return null;
    return matchDeliveryTariff(
      [quartier, gpsAddress, gpsZone, selectedLocation.label].filter(Boolean).join(" "),
      deliveryTariffs,
    );
  }, [deliveryTariffs, gpsAddress, gpsZone, isInterior, quartier, selectedLocation]);
  const fallbackFee = useMemo(() => {
    if (!selectedLocation) return 0;
    if (selectedLocation.type === "interior") {
      return interiorPickupFee != null ? interiorPickupFee : 3500;
    }
    const communeTariff = matchDeliveryTariff(selectedLocation.label, deliveryTariffs);
    return communeTariff ? getTariffFeeForColis(communeTariff, detectedColis) : 2000;
  }, [deliveryTariffs, detectedColis, selectedLocation, interiorPickupFee]);
  const computedDeliveryFee = matchedDeliveryTariff
    ? getTariffFeeForColis(matchedDeliveryTariff, detectedColis)
    : gpsFee != null ? gpsFee : fallbackFee;
  // Livraison gratuite automatique : tous les articles ont le tag
  // `livraison_gratuite` ET la zone choisie est Abidjan / Bassam / Bingerville.
  const freeDeliveryEligible =
    items.length > 0 &&
    cartHasAnyFreeDelivery(items) &&
    !!selectedLocation &&
    isFreeDeliveryCommune(selectedLocation.label);
  const deliveryFee = freeDeliveryEligible ? 0 : computedDeliveryFee;
  const grandTotal = totalPrice + deliveryFee;
  const parcelLabel = `📦 ${colisTypeLabel(detectedColis)}`;
  const reservationDeposit = Math.round(totalPrice * 0.3);

  const phoneDigits = phone.replace(/\D/g, "");
  const canStep2 = items.length > 0;
  const canStep3 = name.trim().length >= 2 && phoneDigits.length >= 8;
  const canStep4 = isInterior
    ? !!location && transport.trim().length > 1 && !!interiorPickupCommune
    : (!!matchedDeliveryTariff || gpsFee != null) && (!!quartier || !!gpsZone);
  const canConfirm =
    isInterior ? !!paymentMethod && !!proofFile
    : option === "scheduled" ? !!scheduledDate
    : option === "reservation" ? !!paymentMethod && !!proofFile
    : false;

  const goNext = () => setStep((s) => Math.min(5, s + 1) as Step);
  const goBack = () => setStep((s) => Math.max(1, s - 1) as Step);
  const close = () => setOpen(false);

  // Notify the rest of the app (e.g. BottomNav) when the drawer opens/closes
  // so the bottom navigation can animate in sync with the sheet.
  useEffect(() => {
    window.dispatchEvent(new CustomEvent(open ? "checkout-drawer-opened" : "close-checkout-drawer"));
  }, [open]);

  // Mobile bottom-sheet behavior: open from bottom, swipe down to dismiss
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 640px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const dragStartY = useRef<number | null>(null);

  const getY = (e: any): number => {
    if (e.touches && e.touches[0]) return e.touches[0].clientY;
    if (typeof e.clientY === "number") return e.clientY;
    return 0;
  };
  const onDragStart = (e: any) => {
    dragStartY.current = getY(e);
    setDragging(true);
    if (e.type === "mousedown") {
      const move = (ev: MouseEvent) => onDragMove(ev);
      const up = (ev: MouseEvent) => { onDragEnd(ev); window.removeEventListener("mousemove", move); window.removeEventListener("mouseup", up); };
      window.addEventListener("mousemove", move);
      window.addEventListener("mouseup", up);
    }
  };
  const onDragMove = (e: any) => {
    if (dragStartY.current == null) return;
    const dy = getY(e) - dragStartY.current;
    setDragY(Math.max(0, dy));
  };
  const onDragEnd = (_e: any) => {
    setDragging(false);
    if (dragY > 120) {
      close();
    }
    setTimeout(() => setDragY(0), 50);
    dragStartY.current = null;
  };

  const handleConfirm = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      let proofPath: string | null = null;
      if ((isInterior || option === "reservation") && proofFile) {
        const ext = proofFile.name.split(".").pop() || "jpg";
        const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("payment-proofs")
          .upload(path, proofFile, { contentType: proofFile.type, upsert: false });
        if (upErr) throw upErr;
        proofPath = path;
      }

      const optionLabel = isInterior
        ? `Expédition ${selectedLocation?.label} — paiement en avance via ${paymentMethod}`
        : option === "scheduled"
        ? `Livraison programmée le ${scheduledDate}`
        : `Réservation (acompte 30% via ${paymentMethod})`;

      const composedNotes = [
        `Option: ${optionLabel}`,
        isInterior ? `Compagnie: ${transport}` : `Zone: ${gpsZone || quartier}`,
        isInterior && interiorPickupCommune ? `Dépôt gare: ${interiorPickupCommune}` : null,
        proofPath ? `Preuve: ${proofPath}` : null,
      ].filter(Boolean).join(" — ");

      const paymentMethodEnum = (
        paymentMethod === "orange" ? "orange_money"
        : paymentMethod === "mtn" ? "mtn_money"
        : paymentMethod === "moov" ? "cash"
        : paymentMethod === "wave" ? "wave"
        : null
      ) as "orange_money" | "wave" | "mtn_money" | "cash" | null;

      // Récupère l'utilisateur courant pour satisfaire la RLS :
      // - connecté → user_id = auth.uid() (policy "Users can create orders")
      // - invité  → user_id = null         (policy "Guest users can create orders")
      const { data: authData } = await supabase.auth.getUser();
      const currentUserId = authData?.user?.id ?? null;

      const orderPayload = {
        customer_name: name.trim(),
        customer_phone: phoneDigits,
        customer_city: isInterior ? selectedLocation!.label : "Abidjan",
        customer_commune: !isInterior
          ? (matchedDeliveryTariff?.commune || gpsZone || quartier || "Abidjan")
          : null,
        delivery_fee: deliveryFee,
        subtotal: totalPrice,
        total: grandTotal,
        order_number: "",
        status: isInterior ? "received" : option === "reservation" ? "reserved_partial" : "received",
        payment_method: isInterior ? paymentMethodEnum : option === "reservation" ? paymentMethodEnum : null,
        delivery_date: option === "scheduled" ? scheduledDate : null,
        notes: composedNotes,
        user_id: currentUserId,
      } as Record<string, unknown>;

      const itemsPayload = items.map((i) => ({
        product_id: i.product.id,
        product_name: i.bundle?.name || i.product.name,
        product_image: i.bundle?.cover_image || (i.product as { image?: string; images?: string[] }).image || (i.product as { image?: string; images?: string[] }).images?.[0] || null,
        quantity: i.quantity,
        unit_price: getItemPrice(i),
      }));

      const proofPayload = (isInterior || option === "reservation") && proofPath
        ? {
            customer_name: name.trim(),
            customer_phone: phoneDigits,
            payment_method: paymentMethod,
            amount: isInterior ? grandTotal : reservationDeposit,
            screenshot_url: proofPath,
            status: "received" as const,
          }
        : null;

      const locationLabelForMsg = isInterior
        ? `${selectedLocation!.label} — ${transport}`
        : `${gpsZone || quartier}${matchedDeliveryTariff?.commune ? ` — ${matchedDeliveryTariff.commune}` : ""}`;

      const whatsappText = [
        `Nouvelle commande Baby Booom`,
        `Client: ${name.trim()}`,
        `Téléphone: ${phoneDigits}`,
        `Lieu: ${locationLabelForMsg}`,
        `Type de colis: ${colisTypeLabel(detectedColis)}`,
        `Total: ${formatPrice(grandTotal)}`,
      ].join("\n");

      const result = await submitOrderWithRetry({
        order: orderPayload,
        items: itemsPayload,
        paymentProof: proofPayload,
        whatsappText,
      });

      if (!result.success) {
        toast.success("Commande enregistrée — envoi en attente. Nous réessayons automatiquement.");
        setConfirmation({
          orderNumber: "En attente",
          total: grandTotal,
          fee: deliveryFee,
          optionLabel,
          locationLabel: locationLabelForMsg,
        });
        setStep(5);
        return;
      }

      const order = result.order;

      try {
        localStorage.setItem(
          "checkout_guest_v1",
          JSON.stringify({ customer_name: name.trim(), customer_phone: phoneDigits })
        );
        const guestOrders = JSON.parse(localStorage.getItem("guest_orders_v2") || "[]");
        localStorage.setItem(
          "guest_orders_v2",
          JSON.stringify([{ id: order.id, token: (order as any).lookup_token }, ...guestOrders].slice(0, 20)),
        );
      } catch { /* ignore */ }

      setConfirmation({
        orderNumber: order.order_number,
        total: grandTotal,
        fee: deliveryFee,
        optionLabel,
        locationLabel: locationLabelForMsg,
      });
      setStep(5);
      const finalWa = whatsappText.replace("Nouvelle commande Baby Booom", `Nouvelle commande Baby Booom #${order.order_number}`);
      window.open(`https://wa.me/2250777645389?text=${encodeURIComponent(finalWa)}`, "_blank");
    } catch (err: unknown) {
      console.error("Checkout error:", err);
      const msg = err instanceof Error ? err.message : "Erreur lors de la confirmation";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleFinish = () => {
    clearCart();
    setName(""); setPhone(""); setLocation(""); setQuartier(""); setTransport("");
    setOption(null); setScheduledDate(""); setPaymentMethod(""); setProofFile(null);
    setConfirmation(null); setStep(1); setOpen(false);
  };

  const handleDownloadReceipt = () => {
    if (!confirmation) return;
    const html = `<!doctype html><html><head><meta charset="utf-8"/><title>Reçu ${confirmation.orderNumber}</title>
<style>body{font-family:system-ui,sans-serif;padding:32px;max-width:480px;margin:auto;color:#111}
h1{text-align:center;color:#128C7E}.row{display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #eee}
.total{font-weight:bold;font-size:18px;margin-top:12px}</style></head><body>
<h1>✓ Commande Confirmée</h1>
<p style="text-align:center">Baby Booom — babybooom.io</p>
<div class="row"><span>N° commande</span><b>#${confirmation.orderNumber}</b></div>
<div class="row"><span>Client</span><span>${name}</span></div>
<div class="row"><span>Téléphone</span><span>${phoneDigits}</span></div>
<div class="row"><span>Lieu</span><span>${confirmation.locationLabel}</span></div>
<div class="row"><span>Articles</span><span>${formatPrice(totalPrice)}</span></div>
<div class="row"><span>Frais</span><span>${formatPrice(confirmation.fee)}</span></div>
<div class="row total"><span>Total facture</span><span>${formatPrice(confirmation.total)}</span></div>
<div class="row"><span>Option</span><span>${confirmation.optionLabel}</span></div>
<div class="row"><span>Statut</span><span style="color:#128C7E">🟢 Confirmé</span></div>
<script>window.onload=()=>window.print();</script></body></html>`;
    const w = window.open("", "_blank");
    if (w) { w.document.write(html); w.document.close(); }
  };

  const stepTitle = confirmation ? "Confirmation"
    : step === 1 ? "Votre Panier"
    : step === 2 ? "Vos Coordonnées"
    : step === 3 ? "Lieu de Livraison"
    : step === 4 ? "Récapitulatif"
    : "Confirmation";

  return (
    <Sheet open={open} onOpenChange={(v) => { if (!v) close(); }}>
      <SheetContent
        side={isMobile ? "bottom" : "right"}
        className={cn(
          "p-0 flex flex-col bg-white",
          isMobile
            ? "h-[92vh] w-full rounded-t-2xl border-t-0"
            : "w-full sm:max-w-[420px]"
        )}
        style={isMobile ? { transform: `translateY(${dragY}px)`, transition: dragging ? "none" : "transform 0.25s ease" } : undefined}
      >
        {isMobile && (
          <div
            className="pt-2 pb-1 flex justify-center shrink-0 touch-none cursor-grab active:cursor-grabbing"
            onTouchStart={onDragStart}
            onTouchMove={onDragMove}
            onTouchEnd={onDragEnd}
            onMouseDown={onDragStart}
          >
            <div className="w-10 h-1.5 rounded-full bg-gray-300" />
          </div>
        )}
        <div className="flex items-center gap-3 px-4 h-14 border-b border-gray-100 shrink-0">
          {step > 1 && !confirmation ? (
            <button onClick={goBack} className="text-black p-1 -ml-1" aria-label="Retour">
              <ArrowLeft size={22} />
            </button>
          ) : (<div className="w-8" />)}
          <h2 className="flex-1 text-center text-[16px] font-bold text-black">{stepTitle}</h2>
          <button onClick={close} className="text-black p-1 -mr-1" aria-label="Fermer">
            <X size={22} />
          </button>
        </div>

        <StepDots current={(confirmation ? 5 : step) as Step} />

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {!confirmation && step === 1 && (
            <div className="space-y-3">
              {items.length === 0 ? (
                <div className="text-center py-16 text-gray-500">
                  <Package size={36} className="mx-auto mb-3 text-gray-300" />
                  <p>Votre panier est vide.</p>
                </div>
              ) : (
                items.map((item) => {
                  const cover = item.bundle?.cover_image
                    || item.variant?.image_url
                    || (item.product as { images?: string[] }).images?.[0]
                    || (item.product as { image?: string }).image
                    || "";
                  const price = getItemPrice(item);
                  const k = `${item.product.id}-${item.variant?.variant_id || ""}-${item.bundle?.id || ""}`;
                  return (
                    <div key={k} className="flex gap-3 items-center">
                      <img src={cover} alt="" className="w-14 h-14 rounded-xl object-cover bg-gray-100 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-[14px] font-medium text-black line-clamp-2">
                          {item.bundle?.name || item.product.name}
                        </p>
                        <p className="text-[13px] text-gray-500 tabular-nums mt-0.5">{formatPrice(price)}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateQuantity(item.product.id, item.quantity - 1, item.variant?.variant_id, item.bundle?.id)}
                          className="w-7 h-7 rounded-full border border-gray-300 flex items-center justify-center"
                        ><Minus size={12} /></button>
                        <span className="w-5 text-center text-[14px] font-semibold tabular-nums">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.product.id, item.quantity + 1, item.variant?.variant_id, item.bundle?.id)}
                          className="w-7 h-7 rounded-full border border-gray-300 flex items-center justify-center"
                        ><Plus size={12} /></button>
                        <button
                          onClick={() => removeFromCart(item.product.id, item.variant?.variant_id, item.bundle?.id)}
                          className="ml-1 text-gray-400"
                        ><Trash2 size={14} /></button>
                      </div>
                    </div>
                  );
                })
              )}
              {items.length > 0 && (
                <div className="border-t border-gray-200 mt-4 pt-4 space-y-3">
                  <div className="flex justify-between text-[14px] text-gray-700">
                    <span>Sous-total</span>
                    <span className="tabular-nums">{formatPrice(totalPrice)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[13px] text-gray-500">Type de colis</span>
                    <span className="text-[12px] font-medium px-3 py-1 rounded-full bg-[#25D366]/10 text-[#128C7E]">
                      {parcelLabel}
                    </span>
                  </div>
                  <div className="flex justify-between text-[18px] font-bold pt-2 border-t border-gray-100">
                    <span>Total</span>
                    <span className="tabular-nums">{formatPrice(totalPrice)}</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {!confirmation && step === 2 && (
            <div className="space-y-4">
              <p className="text-[13px] text-gray-500 leading-relaxed">
                Ces informations sont indispensables pour assurer la livraison de votre commande dans les meilleures conditions.
              </p>
              <FloatingInput label="Votre Numéro" value={phone} onChange={setPhone} type="tel" inputMode="tel" autoFocus />
              <FloatingInput label="Votre Nom" value={name} onChange={setName} />
            </div>
          )}

          {!confirmation && step === 3 && (
            <div className="space-y-4">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => { setMode("abidjan"); setLocation(""); setTransport(""); }}
                  className={cn(
                    "flex-1 h-11 rounded-full text-[13px] font-semibold border transition-colors",
                    !isInterior
                      ? "bg-[#128C7E] text-white border-[#128C7E]"
                      : "bg-white text-gray-700 border-gray-300"
                  )}
                >
                  Livraison Abidjan
                </button>
                <button
                  type="button"
                  onClick={() => { setMode("interior"); setQuartier(""); setGpsZone(""); setGpsFee(null); }}
                  className={cn(
                    "flex-1 h-11 rounded-full text-[13px] font-semibold border transition-colors",
                    isInterior
                      ? "bg-amber-600 text-white border-amber-600"
                      : "bg-white text-gray-700 border-gray-300"
                  )}
                >
                  Expédition intérieur
                </button>
              </div>

              {!isInterior && (
                <DeliveryLocationPicker
                  cartItems={items.map((it) => ({
                    parcel_size: cartParcelSizes.get(it.product.id) ?? (it.product as any)?.parcel_size,
                    quantity: it.quantity,
                  }))}
                  officialFee={matchedDeliveryTariff ? getTariffFeeForColis(matchedDeliveryTariff, detectedColis) : null}
                  officialZone={matchedDeliveryTariff ? `${matchedDeliveryTariff.zone_name} (${matchedDeliveryTariff.commune || "Abidjan"})` : ""}
                  onDeliveryCalculated={handleGpsDelivery}
                  onZoneSelected={handleOfficialZoneSelected}
                />
              )}

              {isInterior && (
                <>
                  <div className="relative">
                    <input
                      type="text"
                      list="bb-interior-cities"
                      value={location}
                      onChange={(e) => { setLocation(e.target.value); setTransport(""); }}
                      placeholder="Ville de destination (tapez ou choisissez)"
                      className="w-full h-14 rounded-[14px] border border-gray-300 bg-white px-4 text-[15px] outline-none focus:border-[#25D366]"
                      autoComplete="off"
                    />
                    <datalist id="bb-interior-cities">
                      {INTERIOR_CITIES.map((c) => (
                        <option key={c} value={c} />
                      ))}
                    </datalist>
                    <p className="mt-1 text-[11px] text-gray-500 px-1">
                      Vous pouvez saisir manuellement n'importe quelle ville/village de Côte d'Ivoire.
                    </p>
                  </div>
                  <div className="text-[13px] bg-amber-50 text-amber-800 rounded-xl px-3 py-2.5 border border-amber-200">
                    🚚 Votre commande fera l'objet d'une expédition à l'intérieur de la Côte d'Ivoire.
                  </div>
                  <FloatingInput label="Dans quelle compagnie de transport ?" value={transport} onChange={setTransport} />

                  {transport.trim().length > 1 && (
                    <div className="space-y-2">
                      <label className="block text-[13px] font-semibold text-gray-700 px-1">
                        Où trouve-t-on sur Abidjan cette compagnie ?
                      </label>
                      <select
                        value={interiorPickupCommune}
                        onChange={(e) => setInteriorPickupCommune(e.target.value)}
                        className="w-full h-14 rounded-[14px] border border-gray-300 bg-white px-4 text-[15px] outline-none focus:border-[#25D366] appearance-none"
                      >
                        <option value="">Commune de la gare / agence à Abidjan</option>
                        {ABIDJAN_COMMUNES.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>

                      {interiorPickupFees && (
                        <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-3 text-[13px] text-amber-900 space-y-2">
                          <p className="font-semibold">
                            Tarif de dépôt à la gare ({interiorPickupCommune}) :
                          </p>
                          <div className="grid grid-cols-3 gap-2 text-center">
                            <div className="rounded-xl bg-white px-2 py-2 border border-amber-200">
                              <p className="text-[11px] text-gray-500">Petit colis</p>
                              <p className="font-bold tabular-nums">{formatPrice(interiorPickupFees.small)}</p>
                            </div>
                            <div className="rounded-xl bg-white px-2 py-2 border border-amber-200">
                              <p className="text-[11px] text-gray-500">Gros colis</p>
                              <p className="font-bold tabular-nums">{formatPrice(interiorPickupFees.large)}</p>
                            </div>
                            <div className="rounded-xl bg-white px-2 py-2 border border-amber-200">
                              <p className="text-[11px] text-gray-500">Très gros colis</p>
                              <p className="font-bold tabular-nums">{formatPrice(interiorPickupFees.veryLarge)}</p>
                            </div>
                          </div>
                          <p className="text-[12px] leading-relaxed">
                            Votre colis ({colisTypeLabel(detectedColis)}) sera déposé à la gare pour{" "}
                            <b>{formatPrice(interiorPickupFee ?? 0)}</b>. Le livreur vous contactera pour le
                            paiement des frais d'expédition à verser directement à la compagnie une fois sur place
                            à la gare.
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {!confirmation && step === 4 && (
            <div className="space-y-4">
              <div className="bg-gray-50 rounded-2xl p-4 text-[14px] text-gray-700 leading-relaxed">
                Mr/Mme <b>{name || "—"}</b>, joignable au numéro <b>{phoneDigits || "—"}</b>, souhaite être{" "}
                {isInterior ? "expédié(e)" : "livré(e)"} à{" "}
                <b>{selectedLocation?.label}{isInterior ? ` via ${transport}` : ` (${quartier})`}</b>.
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[14px] text-gray-700">
                  <span>Frais de livraison</span>
                  <span className="tabular-nums">{formatPrice(deliveryFee)}</span>
                </div>
                {matchedDeliveryTariff && (
                  <div className="flex justify-between text-[13px] text-gray-500">
                    <span>Zone tarifaire</span>
                    <span className="text-right">{matchedDeliveryTariff.zone_name}</span>
                  </div>
                )}
                <div className="flex justify-between text-[16px] font-bold">
                  <span>Total commande</span>
                  <span className="tabular-nums">{formatPrice(grandTotal)}</span>
                </div>
              </div>

              {isInterior ? (
                <InteriorPaymentSection
                  cfg={cfg}
                  amount={grandTotal}
                  paymentMethod={paymentMethod}
                  setPaymentMethod={setPaymentMethod}
                  proofFile={proofFile}
                  setProofFile={setProofFile}
                />
              ) : (
              <>
              <button
                type="button"
                onClick={() => setOption("scheduled")}
                className={cn(
                  "w-full text-left rounded-2xl border-2 p-4 transition-colors",
                  option === "scheduled" ? "border-[#25D366] bg-[#25D366]/5" : "border-gray-200 bg-white"
                )}
              >
                <div className="flex items-start gap-3">
                  <CalendarIcon size={20} className="text-black shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-[14px] font-semibold text-black">
                      Je souhaite programmer ma {isInterior ? "expédition" : "livraison"}
                    </p>
                    {option === "scheduled" && (
                      <input
                        type="date"
                        min={new Date(Date.now() + 86400000).toISOString().slice(0, 10)}
                        value={scheduledDate}
                        onChange={(e) => setScheduledDate(e.target.value)}
                        onClick={(e) => e.stopPropagation()}
                        className="mt-3 w-full h-12 rounded-xl border border-gray-300 px-3 text-[14px]"
                      />
                    )}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setOption("reservation")}
                className={cn(
                  "w-full text-left rounded-2xl border-2 p-4 transition-colors",
                  option === "reservation" ? "border-[#25D366] bg-[#25D366]/5" : "border-gray-200 bg-white"
                )}
              >
                <div className="flex items-start gap-3">
                  <Package size={20} className="text-black shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-[14px] font-semibold text-black">
                      Je souhaite réserver mon colis (acompte 30%)
                    </p>
                    {option === "reservation" && (
                      <div className="mt-3 space-y-3">
                        <p className="text-[13px] text-gray-600">
                          Pour réserver votre colis, un acompte de 30% (soit{" "}
                          <b>{formatPrice(reservationDeposit)}</b>) est requis via Mobile Money.
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {PAYMENT_METHODS.map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={(e) => { e.stopPropagation(); setPaymentMethod(p.id); }}
                              className={cn(
                                "px-3 py-2 rounded-full border text-[13px] font-medium transition-colors",
                                paymentMethod === p.id ? "border-[#25D366] bg-[#25D366]/10 text-[#128C7E]" : "border-gray-300 bg-white text-gray-700"
                              )}
                            >📱 {p.label}</button>
                          ))}
                        </div>
                        {paymentMethod === "wave" && (
                          <a
                            href="https://pay.wave.com/m/MERCHANT_LINK"
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="block text-center w-full h-11 leading-[44px] rounded-full text-white font-semibold text-[14px]"
                            style={{ backgroundColor: GREEN }}
                          >Payer via Wave →</a>
                        )}
                        <label
                          onClick={(e) => e.stopPropagation()}
                          className="block border-2 border-dashed border-gray-300 rounded-2xl p-4 text-center cursor-pointer hover:border-[#25D366] transition-colors"
                        >
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => setProofFile(e.target.files?.[0] || null)}
                          />
                          {proofFile ? (
                            <div className="flex items-center gap-3">
                              <img src={URL.createObjectURL(proofFile)} alt="" className="w-12 h-12 rounded-lg object-cover" />
                              <span className="text-[13px] text-gray-700 truncate flex-1 text-left">{proofFile.name}</span>
                            </div>
                          ) : (
                            <div className="text-[13px] text-gray-500">
                              <Upload size={20} className="mx-auto mb-1 text-gray-400" />
                              📎 Déposez ici votre capture d'écran de paiement
                            </div>
                          )}
                        </label>
                      </div>
                    )}
                  </div>
                </div>
              </button>
              </>
              )}
            </div>
          )}

          {confirmation && (
            <div className="text-center pt-4">
              <div className="w-20 h-20 rounded-full bg-[#25D366]/10 flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 size={48} className="text-[#25D366]" strokeWidth={2.5} />
              </div>
              <h3 className="text-[20px] font-bold text-black">Commande Confirmée !</h3>
              <p className="text-[13px] text-gray-500 mt-1">Votre commande a bien été enregistrée.</p>

              <div className="mt-6 bg-white rounded-2xl border border-gray-100 shadow-sm p-4 text-left text-[13.5px] space-y-2">
                <Row label="N° commande" value={`#${confirmation.orderNumber}`} />
                <Row label="Client" value={name} />
                <Row label="Téléphone" value={phoneDigits} />
                <Row label="Livraison" value={confirmation.locationLabel} />
                <Row label="Total articles" value={formatPrice(totalPrice)} />
                <Row label="Frais" value={formatPrice(confirmation.fee)} />
                <div className="border-t border-gray-100 pt-2">
                  <Row label="Total facture" value={formatPrice(confirmation.total)} bold />
                </div>
                <Row label="Option" value={confirmation.optionLabel} />
                <Row label="Statut" value="🟢 Confirmé" />
              </div>

              <button
                onClick={handleDownloadReceipt}
                className="mt-5 w-full h-12 rounded-full border border-gray-300 bg-white text-black font-medium text-[14px] flex items-center justify-center gap-2"
              >
                <Share2 size={16} /> Télécharger le reçu PDF
              </button>
            </div>
          )}
        </div>

        <div className="border-t border-gray-100 p-4 shrink-0 bg-white">
          {confirmation ? (
            <PrimaryButton onClick={handleFinish}>Retour à la boutique</PrimaryButton>
          ) : step === 1 ? (
            <PrimaryButton onClick={goNext} disabled={!canStep2}>Continuer →</PrimaryButton>
          ) : step === 2 ? (
            <PrimaryButton onClick={goNext} disabled={!canStep3}>Continuer →</PrimaryButton>
          ) : step === 3 ? (
            <PrimaryButton onClick={goNext} disabled={!canStep4}>Continuer →</PrimaryButton>
          ) : (
            <PrimaryButton onClick={handleConfirm} disabled={!canConfirm} loading={submitting}>
              {isInterior ? "Confirmer votre commande ✓" : "Confirmer ✓"}
            </PrimaryButton>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default CheckoutDrawer;
