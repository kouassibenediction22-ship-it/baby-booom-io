import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { Upload, Check, Loader2, MessageCircle, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { usePaymentConfig, buildPayLink, DEFAULT_PAYMENT_CONFIG } from "@/lib/payment-config";

const WHATSAPP_NUMBER = "2250777645389";

const PAYMENT_METHODS = [
  { id: "wave", label: "Wave", color: "#1DA1F2" },
  { id: "orange", label: "Orange Money", color: "#FF6600" },
  { id: "mtn", label: "MTN Money", color: "#FFCC00" },
  { id: "moov", label: "Moov Money", color: "#0066CC" },
];

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  defaultOrderNumber?: string;
}

export default function PaymentProofModal({ open, onOpenChange, defaultOrderNumber }: Props) {
  const { data: cfg } = usePaymentConfig();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [orderNumber, setOrderNumber] = useState(defaultOrderNumber || "");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("wave");
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<{ id: string; status: string } | null>(null);

  const reset = () => {
    setName(""); setPhone(""); setOrderNumber(defaultOrderNumber || "");
    setAmount(""); setMethod("wave"); setFile(null); setDone(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !file) {
      toast.error("Nom, téléphone et capture sont obligatoires");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Capture trop lourde (max 5 Mo)");
      return;
    }
    setSubmitting(true);
    try {
      const ext = file.name.split(".").pop() || "jpg";
      const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("payment-proofs")
        .upload(path, file, { contentType: file.type, upsert: false });
      if (upErr) throw upErr;

      const { data: insertData, error: insErr } = await supabase
        .from("payment_proofs")
        .insert({
          order_number: orderNumber.trim() || null,
          customer_name: name.trim(),
          customer_phone: phone.trim(),
          payment_method: method,
          amount: amount ? Number(amount.replace(/\D/g, "")) : null,
          screenshot_url: path,
          status: "received",
        })
        .select("id, status")
        .single();
      if (insErr) throw insErr;

      setDone({ id: insertData.id, status: insertData.status });

      // WhatsApp auto message
      const methodLabel = PAYMENT_METHODS.find((m) => m.id === method)?.label || method;
      const lines = [
        "Bonjour Baby Booom 👋",
        "Je viens d'envoyer ma preuve de paiement Mobile Money :",
        `• Nom : ${name}`,
        `• Téléphone : ${phone}`,
        orderNumber ? `• Commande N° : ${orderNumber}` : null,
        `• Méthode : ${methodLabel}`,
        amount ? `• Montant : ${amount} FCFA` : null,
        `• Référence : ${insertData.id.slice(0, 8).toUpperCase()}`,
        "",
        "Merci de bien vouloir confirmer la réception 🙏",
      ].filter(Boolean).join("\n");
      const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines)}`;
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (err: any) {
      console.error(err);
      toast.error(err?.message || "Échec de l'envoi");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) reset(); }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-[17px]">Envoyer une preuve de paiement</DialogTitle>
          <DialogDescription className="text-[13px]">
            Téléversez la capture du paiement Mobile Money. Nous recevons une notification immédiate.
          </DialogDescription>
        </DialogHeader>

        {done ? (
          <div className="py-3 space-y-3 text-center">
            <div className="mx-auto w-14 h-14 rounded-full bg-[#16a34a]/10 flex items-center justify-center">
              <Check className="text-[#16a34a]" size={28} />
            </div>
            <div>
              <p className="text-[15px] font-semibold text-foreground">Preuve reçue ✅</p>
              <p className="text-[12.5px] text-muted-foreground mt-1">
                Référence : <span className="font-mono font-semibold">{done.id.slice(0, 8).toUpperCase()}</span>
              </p>
              <p className="text-[12.5px] text-muted-foreground mt-1">
                Statut : <span className="font-semibold text-[#4a7fa5]">Reçu — en attente de validation</span>
              </p>
            </div>
            <a
              href={`https://wa.me/${WHATSAPP_NUMBER}`}
              target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 w-full rounded-full bg-[#25D366] text-white py-2.5 text-[14px] font-semibold"
            >
              <MessageCircle size={16} /> Confirmer sur WhatsApp
            </a>
            <button
              type="button"
              onClick={() => { onOpenChange(false); reset(); }}
              className="text-[12.5px] text-muted-foreground underline"
            >
              Fermer
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <Input placeholder="Nom complet *" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} required />
            <Input placeholder="Téléphone *" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20} required />
            <Input placeholder="N° de commande (optionnel)" value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} maxLength={50} />
            <Input placeholder="Montant payé en FCFA (optionnel)" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} maxLength={10} />

            <div>
              <p className="text-[12.5px] font-semibold mb-1.5">Méthode de paiement</p>
              <div className="grid grid-cols-2 gap-1.5">
                {PAYMENT_METHODS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMethod(m.id)}
                    className={`rounded-lg border px-2 py-2 text-[12px] font-semibold transition ${
                      method === m.id
                        ? "border-[#4a7fa5] bg-[#4a7fa5]/10 text-[#4a7fa5]"
                        : "border-border bg-white text-foreground/70"
                    }`}
                  >
                    <span className="inline-block w-2 h-2 rounded-full mr-1 align-middle" style={{ background: m.color }} />
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {(() => {
              const link = buildPayLink(method, amount, cfg || DEFAULT_PAYMENT_CONFIG);
              if (!link) return null;
              const label = PAYMENT_METHODS.find((m) => m.id === method)?.label || "";
              const target = method === "wave" ? "_blank" : "_self";
              return (
                <a
                  href={link.url}
                  target={target}
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 w-full rounded-lg bg-[#16a34a] text-white py-2.5 text-[13px] font-bold"
                >
                  <Smartphone size={16} />
                  {method === "wave"
                    ? `Payer ${amount ? amount + " FCFA " : ""}avec Wave`
                    : `Composer le code ${label}`}
                </a>
              );
            })()}
            <p className="text-[11px] text-muted-foreground text-center -mt-1">
              {method === "wave"
                ? "Wave ouvrira l'app avec le montant pré-rempli, puis revenez ici pour envoyer la capture."
                : "Le code USSD se compose automatiquement sur mobile. Validez le paiement, puis envoyez la capture ci-dessous."}
            </p>

            <label className="flex items-center justify-center gap-2 w-full rounded-lg border-2 border-dashed border-[#4a7fa5]/40 bg-[#4a7fa5]/5 px-3 py-3 cursor-pointer text-[13px] text-[#4a7fa5] font-semibold">
              <Upload size={16} />
              {file ? file.name.slice(0, 30) : "Capture d'écran du paiement *"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-[#FFD700] text-foreground py-2.5 text-[14px] font-bold disabled:opacity-60 inline-flex items-center justify-center gap-2"
            >
              {submitting && <Loader2 className="animate-spin" size={16} />}
              {submitting ? "Envoi en cours…" : "Envoyer la preuve"}
            </button>
            <p className="text-[11.5px] text-muted-foreground text-center">
              WhatsApp s'ouvrira automatiquement après l'envoi.
            </p>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}