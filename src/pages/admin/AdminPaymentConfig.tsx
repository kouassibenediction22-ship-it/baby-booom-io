import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, Save, RotateCcw, Smartphone } from "lucide-react";
import {
  fetchPaymentConfig,
  savePaymentConfig,
  buildPayLink,
  DEFAULT_PAYMENT_CONFIG,
  type PaymentConfig,
} from "@/lib/payment-config";

const FIELDS: Array<{
  key: keyof PaymentConfig;
  label: string;
  hint: string;
  placeholder: string;
  ussd?: boolean;
}> = [
   { key: "wave_number", label: "Numéro Wave (marchand)", hint: "Format international, ex : +2250102627407", placeholder: "+2250102627407" },
  { key: "orange_number", label: "Numéro Orange Money", hint: "Numéro local à 10 chiffres", placeholder: "0787496828" },
  { key: "mtn_number", label: "Numéro MTN Money", hint: "Numéro local à 10 chiffres", placeholder: "0777645389" },
  { key: "moov_number", label: "Numéro Moov Money", hint: "Numéro local à 10 chiffres", placeholder: "0102627407" },
  { key: "orange_ussd", label: "Code USSD Orange", hint: "Utilise {NUM} et {AMOUNT}", placeholder: "#144*82*{NUM}*{AMOUNT}#", ussd: true },
  { key: "mtn_ussd", label: "Code USSD MTN", hint: "Utilise {NUM} et {AMOUNT}", placeholder: "*133*1*1*{NUM}*{AMOUNT}#", ussd: true },
  { key: "moov_ussd", label: "Code USSD Moov", hint: "Utilise {NUM} et {AMOUNT}", placeholder: "*155*1*{NUM}*{AMOUNT}#", ussd: true },
];

export default function AdminPaymentConfig() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["mobile_payment_config"], queryFn: fetchPaymentConfig });
  const [form, setForm] = useState<PaymentConfig>(DEFAULT_PAYMENT_CONFIG);
  const [saving, setSaving] = useState(false);

  useEffect(() => { if (data) setForm(data); }, [data]);

  const update = (k: keyof PaymentConfig, v: string) => setForm((p) => ({ ...p, [k]: v }));

  const handleSave = async () => {
    setSaving(true);
    try {
      await savePaymentConfig(form);
      qc.invalidateQueries({ queryKey: ["mobile_payment_config"] });
      toast.success("Configuration enregistrée");
    } catch (e: any) {
      toast.error(e.message || "Erreur lors de l'enregistrement");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    if (confirm("Restaurer les valeurs par défaut ?")) setForm(DEFAULT_PAYMENT_CONFIG);
  };

  if (isLoading) {
    return <div className="flex justify-center py-10"><Loader2 className="animate-spin" /></div>;
  }

  // Aperçu : rendu de chaque lien avec un montant test fixe
  const previewAmount = "1000";

  return (
    <div className="p-3 max-w-2xl mx-auto space-y-3">
      <div className="rounded-2xl bg-white border border-border p-3">
        <p className="text-[14px] font-bold text-foreground">Numéros marchands & codes USSD</p>
        <p className="text-[12.5px] text-muted-foreground mt-1">
          Ces valeurs sont utilisées partout sur le site (formulaire client + écran de test).
          Pour les codes USSD, utilise <code className="bg-[#F5F0E8] px-1 rounded">{"{NUM}"}</code> pour le numéro et <code className="bg-[#F5F0E8] px-1 rounded">{"{AMOUNT}"}</code> pour le montant.
        </p>
      </div>

      <div className="space-y-2">
        {FIELDS.map((f) => (
          <div key={f.key} className="rounded-2xl bg-white border border-border p-3">
            <label className="block text-[13px] font-bold text-foreground">{f.label}</label>
            <input
              value={form[f.key]}
              onChange={(e) => update(f.key, e.target.value)}
              placeholder={f.placeholder}
              className="mt-1.5 w-full rounded-lg border border-border bg-white px-3 py-2 text-[14px] font-mono outline-none focus:border-[#4a7fa5]"
            />
            <p className="text-[11.5px] text-muted-foreground mt-1">{f.hint}</p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl bg-white border border-border p-3">
        <p className="text-[13px] font-bold text-foreground mb-2">Aperçu (montant test : 1 000 FCFA)</p>
        <div className="space-y-2">
          {(["wave", "orange", "mtn", "moov"] as const).map((m) => {
            const link = buildPayLink(m, previewAmount, form);
            if (!link) return null;
            return (
              <div key={m} className="rounded-lg bg-[#F5F0E8] border border-border px-3 py-2">
                <p className="text-[11px] uppercase font-semibold text-muted-foreground">{m}</p>
                <p className="text-[12.5px] font-mono break-all">{link.readable}</p>
                <a
                  href={link.url}
                  target={m === "wave" ? "_blank" : "_self"}
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex items-center gap-1 text-[12px] font-semibold text-[#16a34a]"
                >
                  <Smartphone size={12} /> Tester
                </a>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex gap-2 sticky bottom-3">
        <button
          onClick={handleReset}
          className="flex-1 rounded-full bg-white border border-border py-2.5 text-[13.5px] font-semibold text-foreground/70 inline-flex items-center justify-center gap-1.5"
        >
          <RotateCcw size={14} /> Défaut
        </button>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex-[2] rounded-full bg-[#4a7fa5] text-white py-2.5 text-[14px] font-bold disabled:opacity-60 inline-flex items-center justify-center gap-1.5"
        >
          {saving ? <Loader2 className="animate-spin" size={14} /> : <Save size={14} />}
          {saving ? "Enregistrement…" : "Enregistrer"}
        </button>
      </div>
    </div>
  );
}
