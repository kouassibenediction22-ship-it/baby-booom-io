import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import SEO from "@/components/SEO";
import { ArrowLeft, Search, CheckCircle2, Clock, XCircle, Calendar, CreditCard, Package } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import BottomNav from "@/components/BottomNav";
import DesktopLayout from "@/components/DesktopLayout";
import { formatPrice } from "@/hooks/useProducts";
import { useGoBack } from "@/hooks/useGoBack";
import { toast } from "sonner";

type Reservation = {
  id: string;
  reservation_number: string;
  status: string;
  customer_name: string | null;
  customer_phone: string | null;
  fulfillment: string;
  pickup_date: string;
  product_price: number;
  deposit_amount: number;
  remaining_amount: number;
  amount_paid: number;
  paid_at: string | null;
  payment_method: string | null;
  total_quantity: number | null;
  cart_items: Array<{ name?: string; quantity?: number; price?: number; image?: string }> | null;
  created_at: string;
};

const STATUS_CONFIG: Record<string, { label: string; color: string; bgColor: string }> = {
  pending: { label: "En attente", color: "text-orange-700", bgColor: "bg-orange-100" },
  confirmed: { label: "Confirmée", color: "text-emerald-700", bgColor: "bg-emerald-100" },
  fulfilled: { label: "Récupérée", color: "text-blue-700", bgColor: "bg-blue-100" },
  cancelled: { label: "Annulée", color: "text-destructive", bgColor: "bg-red-100" },
};

const LS_KEY = "delivery_reservation_v1";

const ReservationTrackingPage = () => {
  const goBack = useGoBack();
  const [params] = useSearchParams();
  const [reservationId, setReservationId] = useState(params.get("id") ?? "");
  const [token, setToken] = useState(params.get("token") ?? "");
  const [reservation, setReservation] = useState<Reservation | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Confirm payment form
  const [showPayForm, setShowPayForm] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [paymentMethod, setPaymentMethod] = useState("orange_money");
  const [submitting, setSubmitting] = useState(false);

  // Pre-fill from localStorage if present
  useEffect(() => {
    if (reservationId && token) return;
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (!reservationId && saved?.id) setReservationId(saved.id);
      if (!token && saved?.lookup_token) setToken(saved.lookup_token);
    } catch {}
  }, []); // eslint-disable-line

  const handleSearch = async () => {
    if (!reservationId.trim() || !token.trim()) {
      setError("Veuillez saisir l'ID et le token de réservation.");
      return;
    }
    setLoading(true);
    setError("");
    setReservation(null);
    setShowPayForm(false);

    const { data, error: err } = await supabase
      .rpc("get_guest_reservation", {
        p_reservation_id: reservationId.trim(),
        p_lookup_token: token.trim(),
      });

    setLoading(false);
    if (err || !data || (Array.isArray(data) && data.length === 0)) {
      // Fallback: authenticated user fetching own reservation
      const { data: ownData } = await supabase
        .from("reservations")
        .select("*")
        .eq("id", reservationId.trim())
        .eq("lookup_token", token.trim())
        .maybeSingle();
      if (!ownData) {
        setError("Aucune réservation trouvée. Vérifiez l'ID et le token.");
        return;
      }
      setReservation(ownData as unknown as Reservation);
      return;
    }

    const row = Array.isArray(data) ? data[0] : data;
    setReservation(row as unknown as Reservation);
  };

  const remaining = reservation
    ? Math.max(reservation.product_price - (reservation.amount_paid ?? 0), 0)
    : 0;

  const handleConfirmPayment = async () => {
    if (!reservation) return;
    const amt = parseInt(paymentAmount, 10);
    if (!amt || amt <= 0) {
      toast.error("Montant invalide");
      return;
    }
    if (amt > remaining + (reservation.deposit_amount > 0 ? reservation.product_price : 0)) {
      toast.error("Montant supérieur au solde dû");
      return;
    }
    setSubmitting(true);
    const { data, error: err } = await supabase.rpc("confirm_reservation_payment", {
      p_reservation_id: reservation.id,
      p_lookup_token: token.trim(),
      p_amount_paid: amt,
      p_payment_method: paymentMethod,
      p_paid_at: new Date(paymentDate).toISOString(),
    });
    setSubmitting(false);
    if (err) {
      toast.error(err.message || "Erreur lors de la confirmation");
      return;
    }
    toast.success("Paiement enregistré, réservation confirmée ✅");
    setReservation(data as unknown as Reservation);
    setShowPayForm(false);
    setPaymentAmount("");
  };

  const statusCfg = reservation ? STATUS_CONFIG[reservation.status] || STATUS_CONFIG.pending : null;

  return (
    <DesktopLayout>
      <SEO
        title="Suivre ma réservation"
        description="Retrouvez votre réservation Baby Booom à l'aide de votre identifiant et de votre token."
        path="/suivi-reservation"
      />
      <div className="min-h-screen pb-20 lg:pb-0 bg-[#F5F0E8] lg:bg-background">
        <div className="fixed top-0 left-0 right-0 z-50 bg-primary-dark px-4 py-3 flex items-center gap-3 lg:hidden">
          <button onClick={() => goBack()} className="text-primary-foreground" aria-label="Retour">
            <ArrowLeft size={22} />
          </button>
          <h1 className="text-primary-foreground font-bold text-lg">Suivre ma réservation</h1>
        </div>

        <main className="pt-[60px] md:pt-16 lg:pt-8 px-2 lg:px-4 space-y-3 lg:max-w-[900px] lg:mx-auto">
          {/* Search */}
          <div
            className="bg-white rounded-xl p-5 space-y-3"
            style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07)" }}
          >
            <div className="flex items-center gap-2">
              <Package size={20} className="text-primary" />
              <h2 className="font-bold text-foreground">Rechercher ma réservation</h2>
            </div>
            <p className="text-xs text-muted-foreground">
              Saisissez l'ID et le token reçus lors de votre réservation.
            </p>
            <div className="space-y-2">
              <input
                type="text"
                placeholder="ID de réservation (UUID)"
                value={reservationId}
                onChange={(e) => setReservationId(e.target.value)}
                className="w-full px-4 py-3 bg-secondary rounded-xl border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <input
                type="text"
                placeholder="Token de sécurité (UUID)"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="w-full px-4 py-3 bg-secondary rounded-xl border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <button
                onClick={handleSearch}
                disabled={loading}
                className="w-full px-4 py-3 bg-primary text-primary-foreground rounded-xl font-bold text-sm transition-all hover:bg-[#FFD700] hover:text-[#333] flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Search size={18} /> {loading ? "Recherche…" : "Rechercher"}
              </button>
            </div>
            {error && <p className="text-xs text-destructive font-medium">{error}</p>}
          </div>

          {reservation && statusCfg && (
            <>
              {/* Status card */}
              <div className="bg-card rounded-2xl p-5 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground">Réservation</p>
                    <p className="font-bold text-foreground">{reservation.reservation_number}</p>
                  </div>
                  <div
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold ${statusCfg.color} ${statusCfg.bgColor}`}
                  >
                    {reservation.status === "confirmed" || reservation.status === "fulfilled" ? (
                      <CheckCircle2 size={14} />
                    ) : reservation.status === "cancelled" ? (
                      <XCircle size={14} />
                    ) : (
                      <Clock size={14} />
                    )}
                    {statusCfg.label}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <p className="text-muted-foreground">Client</p>
                    <p className="font-semibold text-foreground">{reservation.customer_name || "—"}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Téléphone</p>
                    <p className="font-semibold text-foreground">{reservation.customer_phone || "—"}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Type</p>
                    <p className="font-semibold text-foreground">
                      {reservation.fulfillment === "delivery" ? "Livraison" : "Récupération"}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Date prévue</p>
                    <p className="font-semibold text-foreground">
                      {new Date(reservation.pickup_date).toLocaleDateString("fr-FR")}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-border space-y-1.5 text-sm">
                  <div className="flex justify-between text-muted-foreground">
                    <span>Prix total</span>
                    <span>{formatPrice(reservation.product_price)}</span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>Acompte prévu</span>
                    <span>{formatPrice(reservation.deposit_amount)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>Déjà payé</span>
                    <span>{formatPrice(reservation.amount_paid ?? 0)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-foreground border-t border-border pt-1.5">
                    <span>Solde restant</span>
                    <span>{formatPrice(remaining)}</span>
                  </div>
                  {reservation.paid_at && (
                    <p className="text-[11px] text-muted-foreground pt-1">
                      Dernier paiement : {new Date(reservation.paid_at).toLocaleDateString("fr-FR")}
                      {reservation.payment_method ? ` · ${reservation.payment_method}` : ""}
                    </p>
                  )}
                </div>
              </div>

              {/* Items */}
              {Array.isArray(reservation.cart_items) && reservation.cart_items.length > 0 && (
                <div className="bg-card rounded-2xl p-5 shadow-sm space-y-3">
                  <h3 className="font-bold text-sm text-foreground">Produits réservés</h3>
                  {reservation.cart_items.map((item, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-3 py-2 border-b border-border last:border-0"
                    >
                      {item.image ? (
                        <img src={item.image} alt="" className="w-10 h-10 rounded-lg object-cover" />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center">
                          <Package size={16} className="text-muted-foreground" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">
                          {item.name || "Produit"}
                        </p>
                        <p className="text-xs text-muted-foreground">x{item.quantity ?? 1}</p>
                      </div>
                      {typeof item.price === "number" && (
                        <p className="text-sm font-bold text-foreground">
                          {formatPrice((item.price ?? 0) * (item.quantity ?? 1))}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Payment confirmation flow */}
              {reservation.status !== "cancelled" && reservation.status !== "fulfilled" && (
                <div className="bg-card rounded-2xl p-5 shadow-sm space-y-3">
                  <div className="flex items-center gap-2">
                    <CreditCard size={18} className="text-primary" />
                    <h3 className="font-bold text-sm text-foreground">Confirmer le paiement de l'acompte</h3>
                  </div>

                  {!showPayForm ? (
                    <button
                      onClick={() => {
                        setPaymentAmount(String(Math.max(reservation.deposit_amount - (reservation.amount_paid ?? 0), 0) || reservation.deposit_amount));
                        setShowPayForm(true);
                      }}
                      className="w-full px-4 py-3 bg-emerald-600 text-white rounded-xl font-bold text-sm hover:bg-emerald-700 transition-colors"
                    >
                      J'ai payé l'acompte
                    </button>
                  ) : (
                    <div className="space-y-3">
                      <div>
                        <label className="text-xs font-medium text-muted-foreground">Montant payé (FCFA)</label>
                        <input
                          type="number"
                          inputMode="numeric"
                          value={paymentAmount}
                          onChange={(e) => setPaymentAmount(e.target.value)}
                          className="w-full mt-1 px-4 py-3 bg-secondary rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                          <Calendar size={12} /> Date du paiement
                        </label>
                        <input
                          type="date"
                          value={paymentDate}
                          max={new Date().toISOString().slice(0, 10)}
                          onChange={(e) => setPaymentDate(e.target.value)}
                          className="w-full mt-1 px-4 py-3 bg-secondary rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-muted-foreground">Méthode de paiement</label>
                        <select
                          value={paymentMethod}
                          onChange={(e) => setPaymentMethod(e.target.value)}
                          className="w-full mt-1 px-4 py-3 bg-secondary rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                        >
                          <option value="orange_money">Orange Money</option>
                          <option value="wave">Wave</option>
                          <option value="mtn_money">MTN Money</option>
                          <option value="cash">Espèces</option>
                        </select>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setShowPayForm(false)}
                          className="flex-1 px-4 py-3 bg-secondary text-foreground rounded-xl font-bold text-sm"
                          disabled={submitting}
                        >
                          Annuler
                        </button>
                        <button
                          onClick={handleConfirmPayment}
                          disabled={submitting}
                          className="flex-1 px-4 py-3 bg-emerald-600 text-white rounded-xl font-bold text-sm hover:bg-emerald-700 disabled:opacity-50"
                        >
                          {submitting ? "Envoi…" : "Confirmer"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </main>

        <BottomNav />
      </div>
    </DesktopLayout>
  );
};

export default ReservationTrackingPage;
