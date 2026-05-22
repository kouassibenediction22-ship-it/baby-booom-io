import { useEffect, useState } from "react";
import { RotateCcw, ShieldCheck, AlertCircle, Send, Clock, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import InfoPageLayout, { InfoSection } from "./InfoPageLayout";
import { supabase } from "@/integrations/supabase/client";

const WHATSAPP_NUMBER = "2250777645389";

const REASONS = [
  "Produit défectueux ou cassé",
  "Mauvais article reçu",
  "Article manquant",
  "Non conforme à la description",
  "Autre",
];

const STATUS_LABELS: Record<string, string> = {
  received: "Reçue",
  confirmed: "Confirmée",
  preparing: "En préparation",
  delivering: "En livraison",
  delivered: "Livrée",
  cancelled: "Annulée",
  postponed: "Reportée",
  reserved_partial: "Réservée (acompte)",
  reserved_paid: "Réservée (payée)",
};

// Phone: digits, spaces, dashes, dots, parentheses; optional leading +.
// Must contain between 8 and 15 actual digits (E.164-compatible range).
const phoneRegex = /^\+?[\d\s().-]{8,20}$/;
const digitsOnly = (s: string) => s.replace(/\D/g, "");

const refundSchema = z.object({
  orderNumber: z
    .string()
    .trim()
    .min(3, "Le numéro de commande est trop court")
    .max(40, "Le numéro de commande est trop long")
    .regex(/^[A-Za-z0-9\-_/]+$/, "Caractères invalides dans le numéro"),
  name: z
    .string()
    .trim()
    .min(2, "Nom trop court")
    .max(80, "Nom trop long (80 caractères max)"),
  phone: z
    .string()
    .trim()
    .regex(phoneRegex, "Format de téléphone invalide")
    .refine((v) => {
      const d = digitsOnly(v).length;
      return d >= 8 && d <= 15;
    }, "Le téléphone doit contenir entre 8 et 15 chiffres"),
  reason: z.enum(REASONS as [string, ...string[]]),
  details: z
    .string()
    .trim()
    .max(500, "Détails trop longs (500 caractères max)")
    .optional()
    .or(z.literal("")),
});

type RefundForm = z.infer<typeof refundSchema>;
type FieldErrors = Partial<Record<keyof RefundForm, string>>;

const RefundRequestForm = () => {
  const [orderNumber, setOrderNumber] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [reason, setReason] = useState<string>(REASONS[0]);
  const [details, setDetails] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [orderStatus, setOrderStatus] = useState<string | null>(null);
  const [orderTotal, setOrderTotal] = useState<number | null>(null);
  const [orderCreatedAt, setOrderCreatedAt] = useState<string | null>(null);
  const [autofilled, setAutofilled] = useState(false);

  // Pré-remplit le formulaire depuis les infos invité stockées en localStorage
  // (page "Mes infos" ou brouillon de checkout). Mode invité-only.
  useEffect(() => {
    try {
      const profileRaw = localStorage.getItem("guest_profile_v1");
      if (profileRaw) {
        const p = JSON.parse(profileRaw);
        if (p?.full_name) setName((prev) => prev || p.full_name);
        if (p?.phone) setPhone((prev) => prev || p.phone);
      }
      const checkoutRaw = localStorage.getItem("checkout_guest_v1");
      if (checkoutRaw) {
        const c = JSON.parse(checkoutRaw);
        if (c?.customer_name) setName((prev) => prev || c.customer_name);
        if (c?.customer_phone) setPhone((prev) => prev || c.customer_phone);
      }
    } catch {
      /* ignore */
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = refundSchema.safeParse({
      orderNumber,
      name,
      phone,
      reason,
      details,
    });

    if (!result.success) {
      const next: FieldErrors = {};
      result.error.issues.forEach((issue) => {
        const key = issue.path[0] as keyof RefundForm | undefined;
        if (key && !next[key]) next[key] = issue.message;
      });
      setErrors(next);
      toast.error("Corrigez les champs en surbrillance avant d'envoyer.");
      return;
    }

    setErrors({});
    const v = result.data;
    const statusLabel = orderStatus ? STATUS_LABELS[orderStatus] ?? orderStatus : null;
    const totalLabel =
      orderTotal != null ? `${orderTotal.toLocaleString("fr-FR")} FCFA` : null;
    const dateLabel = orderCreatedAt
      ? new Date(orderCreatedAt).toLocaleDateString("fr-FR")
      : null;
    const lines = [
      "Bonjour Baby Booom, je souhaite faire une demande de remboursement / retour.",
      "",
      `• Commande : ${v.orderNumber}`,
      ...(statusLabel ? [`• Statut actuel : ${statusLabel}`] : []),
      ...(dateLabel ? [`• Date : ${dateLabel}`] : []),
      ...(totalLabel ? [`• Total : ${totalLabel}`] : []),
      `• Nom : ${v.name}`,
      `• Téléphone : ${v.phone}`,
      `• Motif : ${v.reason}`,
      ...(v.details ? [`• Détails : ${v.details}`] : []),
      "",
      "Je joindrai des photos du produit et de l'emballage dans cette conversation.",
    ];
    const message = encodeURIComponent(lines.join("\n"));
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${message}`, "_blank");
    toast.success("Votre demande est prête à être envoyée sur WhatsApp.");
  };

  const baseInputCls =
    "w-full rounded-xl border border-[#cfcfcf] bg-white px-3 py-2.5 text-[14px] text-foreground placeholder:text-[#9ca3af] focus:outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4a7fa5] focus-visible:ring-offset-1 focus-visible:border-[#4a7fa5]";
  const inputCls = (field: keyof RefundForm) =>
    `${baseInputCls} ${errors[field] ? "border-[#c42525] focus-visible:ring-[#c42525] focus-visible:border-[#c42525]" : ""}`;
  const ErrorText = ({ field }: { field: keyof RefundForm }) =>
    errors[field] ? (
      <p className="mt-1 text-[12px] text-[#c42525] font-medium" role="alert">
        {errors[field]}
      </p>
    ) : null;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-3">
      {autofilled && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-[#cfe2f3] bg-[#eef5fb] px-3 py-2 text-[12.5px] text-[#1f3b56]"
        >
          <CheckCircle2 size={14} className="inline -mt-0.5 mr-1 text-[#4a7fa5]" />
          Nous avons pré-rempli votre dernière commande
          {orderStatus ? (
            <>
              {" "}— statut&nbsp;:{" "}
              <strong>{STATUS_LABELS[orderStatus] ?? orderStatus}</strong>
            </>
          ) : null}
          .
        </div>
      )}
      <div>
        <label htmlFor="ref-order" className="block text-[12px] font-semibold text-[#4a5568] mb-1">
          Numéro de commande *
        </label>
        <input
          id="ref-order"
          type="text"
          value={orderNumber}
          onChange={(e) => {
            setOrderNumber(e.target.value);
            if (errors.orderNumber) setErrors((p) => ({ ...p, orderNumber: undefined }));
          }}
          placeholder="Ex. CMD-2026-0421"
          maxLength={40}
          required
          autoComplete="off"
          aria-invalid={!!errors.orderNumber}
          aria-describedby={`ref-order-help${errors.orderNumber ? " ref-order-err" : ""}`}
          className={inputCls("orderNumber")}
        />
        <p id="ref-order-help" className="mt-1 text-[11.5px] text-[#6b7280]">
          Visible dans « Mes commandes » ou dans le SMS de confirmation.
        </p>
        <span id="ref-order-err"><ErrorText field="orderNumber" /></span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="ref-name" className="block text-[12px] font-semibold text-[#4a5568] mb-1">
            Nom *
          </label>
          <input
            id="ref-name"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (errors.name) setErrors((p) => ({ ...p, name: undefined }));
            }}
            placeholder="Votre nom complet"
            maxLength={80}
            required
            autoComplete="name"
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? "ref-name-err" : undefined}
            aria-required="true"
            className={inputCls("name")}
          />
          <span id="ref-name-err"><ErrorText field="name" /></span>
        </div>
        <div>
          <label htmlFor="ref-phone" className="block text-[12px] font-semibold text-[#4a5568] mb-1">
            Téléphone *
          </label>
          <input
            id="ref-phone"
            type="tel"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              if (errors.phone) setErrors((p) => ({ ...p, phone: undefined }));
            }}
            placeholder="+225 ..."
            maxLength={20}
            inputMode="tel"
            autoComplete="tel"
            required
            aria-invalid={!!errors.phone}
            aria-describedby={`ref-phone-help${errors.phone ? " ref-phone-err" : ""}`}
            aria-required="true"
            className={inputCls("phone")}
          />
          <p id="ref-phone-help" className="mt-1 text-[11.5px] text-[#6b7280]">
            Format international, 8 à 15 chiffres.
          </p>
          <span id="ref-phone-err"><ErrorText field="phone" /></span>
        </div>
      </div>
      <div>
        <label htmlFor="ref-reason" className="block text-[12px] font-semibold text-[#4a5568] mb-1">
          Motif
        </label>
        <select
          id="ref-reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className={inputCls("reason")}
        >
          {REASONS.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        <ErrorText field="reason" />
      </div>
      <div>
        <div className="flex items-baseline justify-between mb-1">
          <label htmlFor="ref-details" className="block text-[12px] font-semibold text-[#4a5568]">
            Détails (optionnel)
          </label>
          <span className="text-[11px] text-[#9ca3af]">{details.length}/500</span>
        </div>
        <textarea
          id="ref-details"
          rows={3}
          value={details}
          onChange={(e) => {
            setDetails(e.target.value);
            if (errors.details) setErrors((p) => ({ ...p, details: undefined }));
          }}
          placeholder="Décrivez brièvement le problème..."
          maxLength={500}
          aria-invalid={!!errors.details}
          aria-describedby={errors.details ? "ref-details-err" : undefined}
          className={`${inputCls("details")} resize-none`}
        />
        <span id="ref-details-err"><ErrorText field="details" /></span>
      </div>
      <button
        type="submit"
        className="w-full inline-flex items-center justify-center gap-2 bg-[#25D366] text-white font-bold py-3 rounded-xl text-[14px] hover:opacity-90 transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4a7fa5] focus-visible:ring-offset-2"
      >
        <Send size={16} />
        Envoyer ma demande sur WhatsApp
      </button>
      <p className="text-[11.5px] text-[#6b7280] text-center">
        Notre équipe vous répond sous 24h ouvrées.
      </p>
    </form>
  );
};

const RefundsReturnsPage = () => (
  <InfoPageLayout
    title="Remboursement & retours"
    seoDescription="Politique de remboursement et de retour des produits chez Baby Booom Wholesaler. Conditions, délais et procédure."
    path="/retours"
    icon={<RotateCcw size={28} className="text-primary" />}
    intro="Conditions de retour et de remboursement"
  >
    <InfoSection title="Délai de retour">
      <p className="flex items-start gap-2">
        <Clock size={16} className="text-primary mt-0.5 shrink-0" />
        Vous disposez de <strong>48 heures</strong> après réception pour signaler un produit défectueux, abîmé ou non conforme à votre commande.
      </p>
    </InfoSection>

    <InfoSection title="Produits éligibles au retour">
      <ul className="list-disc list-inside space-y-1">
        <li>Produits défectueux ou cassés à la livraison</li>
        <li>Erreur dans la commande (mauvais article envoyé)</li>
        <li>Produits avec emballage scellé non ouvert</li>
      </ul>
    </InfoSection>

    <InfoSection title="Produits non éligibles">
      <p className="flex items-start gap-2"><AlertCircle size={16} className="text-destructive mt-0.5 shrink-0" /> Pour des raisons d'hygiène, les couches, biberons, tétines, sous-vêtements et produits de soins ouverts ne peuvent pas être retournés.</p>
    </InfoSection>

    <InfoSection title="Procédure">
      <ol className="list-decimal list-inside space-y-1.5">
        <li>Contactez-nous via WhatsApp avec votre numéro de commande</li>
        <li>Envoyez une photo du produit et de l'emballage</li>
        <li>Notre équipe valide la demande sous 24h</li>
        <li>Nous organisons la récupération du produit</li>
        <li>Remboursement ou échange sous 3 à 5 jours ouvrés</li>
      </ol>
    </InfoSection>

    <InfoSection title="Mode de remboursement">
      <p className="flex items-start gap-2">
        <ShieldCheck size={16} className="text-primary mt-0.5 shrink-0" />
        Le remboursement s'effectue par le même moyen de paiement utilisé (Orange Money, Wave, MTN Money, espèces).
      </p>
    </InfoSection>

    <InfoSection title="Demander un remboursement">
      <p className="flex items-start gap-2 mb-3">
        <CheckCircle2 size={16} className="text-primary mt-0.5 shrink-0" />
        Remplissez ce formulaire pour préparer votre demande. Vous serez redirigé vers WhatsApp pour l'envoyer à notre équipe.
      </p>
      <RefundRequestForm />
    </InfoSection>
  </InfoPageLayout>
);

export default RefundsReturnsPage;