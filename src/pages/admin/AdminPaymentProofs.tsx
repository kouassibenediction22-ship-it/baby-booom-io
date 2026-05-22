import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Check, X, Eye, Loader2, MessageCircle, Search, Smartphone, FlaskConical } from "lucide-react";
import { Link } from "react-router-dom";
import { usePaymentConfig, buildPayLink, DEFAULT_PAYMENT_CONFIG } from "@/lib/payment-config";

const TEST_METHODS = [
  { id: "wave", label: "Wave", color: "#1DA1F2" },
  { id: "orange", label: "Orange Money", color: "#FF6600" },
  { id: "mtn", label: "MTN Money", color: "#FFCC00" },
  { id: "moov", label: "Moov Money", color: "#0066CC" },
] as const;

type Status = "received" | "validated" | "rejected";
type Proof = {
  id: string;
  order_number: string | null;
  customer_name: string;
  customer_phone: string;
  payment_method: string;
  amount: number | null;
  screenshot_url: string;
  status: Status;
  admin_note: string | null;
  created_at: string;
};

const statusStyles: Record<Status, string> = {
  received: "bg-[#FFD700]/30 text-foreground",
  validated: "bg-[#16a34a]/15 text-[#16a34a]",
  rejected: "bg-red-100 text-red-700",
};

const statusLabel: Record<Status, string> = {
  received: "Reçu",
  validated: "Validé",
  rejected: "Rejeté",
};

export default function AdminPaymentProofs() {
  const qc = useQueryClient();
  const { data: payCfg } = usePaymentConfig();
  const [filter, setFilter] = useState<Status | "all">("all");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [testOpen, setTestOpen] = useState(false);
  const [testMethod, setTestMethod] = useState<string>("wave");
  const [testAmount, setTestAmount] = useState("1000");

  const { data, isLoading } = useQuery({
    queryKey: ["payment_proofs", filter, search],
    queryFn: async () => {
      let q = supabase.from("payment_proofs").select("*").order("created_at", { ascending: false });
      if (filter !== "all") q = q.eq("status", filter);
      const term = search.trim();
      if (term) {
        q = q.or(
          `order_number.ilike.%${term}%,customer_name.ilike.%${term}%,customer_phone.ilike.%${term}%`
        );
      }
      const { data, error } = await q;
      if (error) throw error;
      return (data || []) as Proof[];
    },
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status, note }: { id: string; status: Status; note?: string }) => {
      const payload: Record<string, unknown> = { status };
      if (note !== undefined) payload.admin_note = note;
      const { error } = await supabase.from("payment_proofs").update(payload).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Statut mis à jour");
      qc.invalidateQueries({ queryKey: ["payment_proofs"] });
      setRejectingId(null);
      setRejectReason("");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const openPreview = async (path: string) => {
    const { data, error } = await supabase.storage.from("payment-proofs").createSignedUrl(path, 600);
    if (error || !data) {
      toast.error("Impossible d'afficher la capture");
      return;
    }
    setPreviewUrl(data.signedUrl);
  };

  const sendWhatsApp = (p: Proof, msg: string) => {
    const phone = p.customer_phone.replace(/\D/g, "");
    const url = `https://wa.me/${phone.startsWith("225") ? phone : "225" + phone}?text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const filters: Array<{ id: Status | "all"; label: string }> = [
    { id: "all", label: "Tous" },
    { id: "received", label: "Reçus" },
    { id: "validated", label: "Validés" },
    { id: "rejected", label: "Rejetés" },
  ];

  return (
    <div className="p-3 max-w-4xl mx-auto">
      {/* === Test paiement === */}
      <div className="mb-3 rounded-2xl bg-white border border-border overflow-hidden">
        <button
          onClick={() => setTestOpen((v) => !v)}
          className="w-full flex items-center justify-between gap-2 px-3 py-2.5 text-left"
        >
          <span className="inline-flex items-center gap-2 text-[14px] font-bold text-[#4a7fa5]">
            <FlaskConical size={16} /> Tester paiement
          </span>
          <span className="text-[11.5px] text-muted-foreground">
            {testOpen ? "Masquer" : "Vérifier mes liens Wave / USSD"}
          </span>
        </button>
        {testOpen && (
          <div className="p-3 border-t border-border space-y-3">
            <Link
              to="/admin/payment-config"
              className="block text-[12px] text-[#4a7fa5] underline"
            >
              ⚙️ Modifier mes numéros et codes USSD
            </Link>
            <div>
              <p className="text-[12px] font-semibold mb-1.5">Méthode</p>
              <div className="grid grid-cols-2 gap-1.5">
                {TEST_METHODS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setTestMethod(m.id)}
                    className={`rounded-lg border px-2 py-2 text-[12px] font-semibold transition ${
                      testMethod === m.id
                        ? "border-[#4a7fa5] bg-[#4a7fa5]/10 text-[#4a7fa5]"
                        : "border-border bg-white text-foreground/70"
                    }`}
                  >
                    <span
                      className="inline-block w-2 h-2 rounded-full mr-1 align-middle"
                      style={{ background: m.color }}
                    />
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-[12px] font-semibold mb-1.5">Montant test (FCFA)</p>
              <input
                inputMode="numeric"
                value={testAmount}
                onChange={(e) => setTestAmount(e.target.value)}
                placeholder="ex: 1000"
                className="w-full rounded-lg border border-border bg-white px-3 py-2 text-[14px] outline-none focus:border-[#4a7fa5]"
              />
            </div>

            {(() => {
              const link = buildPayLink(testMethod, testAmount, payCfg || DEFAULT_PAYMENT_CONFIG);
              if (!link) return null;
              const isWave = testMethod === "wave";
              return (
                <div className="space-y-2">
                  <div className="rounded-lg bg-[#F5F0E8] border border-border px-3 py-2">
                    <p className="text-[11px] uppercase tracking-wide text-muted-foreground font-semibold">
                      {isWave ? "URL Wave générée" : "Code USSD généré"}
                    </p>
                    <p className="text-[12.5px] font-mono break-all text-foreground mt-0.5">
                      {link.readable}
                    </p>
                  </div>
                  <a
                    href={link.url}
                    target={isWave ? "_blank" : "_self"}
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 w-full rounded-lg bg-[#16a34a] text-white py-2.5 text-[13px] font-bold"
                  >
                    <Smartphone size={16} />
                    {isWave ? "Ouvrir le lien Wave" : "Composer le code USSD"}
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(link.readable);
                      toast.success("Copié dans le presse-papier");
                    }}
                    className="w-full rounded-lg border border-border bg-white py-2 text-[12.5px] font-semibold text-foreground/70"
                  >
                    Copier
                  </button>
                  <p className="text-[11px] text-muted-foreground text-center">
                    {isWave
                      ? "Sur mobile : l'app Wave s'ouvre avec le montant pré-rempli. Sur desktop : page web Wave."
                      : "Le code USSD ne fonctionne que sur un téléphone avec une SIM compatible. Sur desktop il s'affiche seulement."}
                  </p>
                </div>
              );
            })()}
          </div>
        )}
      </div>

      <div className="mb-3 relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher par N° commande, nom ou téléphone…"
          className="w-full rounded-full border border-border bg-white pl-9 pr-3 py-2 text-[13.5px] outline-none focus:border-[#4a7fa5]"
        />
      </div>

      <div className="flex flex-wrap gap-2 mb-3">
        {filters.map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`rounded-full px-3 py-1.5 text-[13px] font-semibold ${
              filter === f.id ? "bg-[#4a7fa5] text-white" : "bg-white border border-border text-foreground/70"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-8"><Loader2 className="animate-spin" /></div>
      ) : !data?.length ? (
        <p className="text-center text-muted-foreground text-[14px] py-8">Aucune preuve de paiement.</p>
      ) : (
        <div className="space-y-2">
          {data.map((p) => (
            <div key={p.id} className="rounded-2xl bg-white border border-border p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[15px] font-bold text-foreground">{p.customer_name}</p>
                  <p className="text-[13px] text-muted-foreground">{p.customer_phone}</p>
                  <p className="text-[12.5px] text-foreground/80 mt-1">
                    {p.payment_method.toUpperCase()}
                    {p.amount ? ` • ${p.amount.toLocaleString("fr-FR")} FCFA` : ""}
                    {p.order_number ? ` • Cmd ${p.order_number}` : ""}
                  </p>
                  <p className="text-[11.5px] text-muted-foreground mt-0.5">
                    Réf {p.id.slice(0, 8).toUpperCase()} • {new Date(p.created_at).toLocaleString("fr-FR")}
                  </p>
                  {p.admin_note && (
                    <p className="text-[11.5px] text-red-700 mt-1 italic">Note : {p.admin_note}</p>
                  )}
                </div>
                <span className={`text-[11.5px] font-bold px-2 py-1 rounded-full whitespace-nowrap ${statusStyles[p.status]}`}>
                  {statusLabel[p.status]}
                </span>
              </div>

              <div className="mt-2 flex flex-wrap gap-1.5">
                <button
                  onClick={() => openPreview(p.screenshot_url)}
                  className="inline-flex items-center gap-1 rounded-full bg-[#4a7fa5]/10 text-[#4a7fa5] px-2.5 py-1 text-[12px] font-semibold"
                >
                  <Eye size={13} /> Capture
                </button>
                {p.status !== "validated" && (
                  <button
                    onClick={() => {
                      updateStatus.mutate({ id: p.id, status: "validated", note: "" });
                      sendWhatsApp(p, `Bonjour ${p.customer_name}, votre paiement a été validé ✅. Merci ! — Baby Booom`);
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-[#16a34a]/10 text-[#16a34a] px-2.5 py-1 text-[12px] font-semibold"
                  >
                    <Check size={13} /> Confirmer
                  </button>
                )}
                {p.status !== "rejected" && (
                  <button
                    onClick={() => { setRejectingId(p.id); setRejectReason(""); }}
                    className="inline-flex items-center gap-1 rounded-full bg-red-100 text-red-700 px-2.5 py-1 text-[12px] font-semibold"
                  >
                    <X size={13} /> Refuser
                  </button>
                )}
                <button
                  onClick={() => sendWhatsApp(p, `Bonjour ${p.customer_name},`)}
                  className="inline-flex items-center gap-1 rounded-full bg-[#25D366]/10 text-[#16a34a] px-2.5 py-1 text-[12px] font-semibold"
                >
                  <MessageCircle size={13} /> WhatsApp
                </button>
              </div>

              {rejectingId === p.id && (
                <div className="mt-2 rounded-xl bg-red-50 border border-red-200 p-2.5 space-y-2">
                  <p className="text-[12px] font-semibold text-red-700">Motif du refus</p>
                  <textarea
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    rows={2}
                    placeholder="Ex : Capture illisible, montant incorrect…"
                    className="w-full rounded-lg border border-red-200 bg-white px-2 py-1.5 text-[13px] outline-none focus:border-red-400"
                  />
                  <div className="flex gap-1.5 justify-end">
                    <button
                      onClick={() => { setRejectingId(null); setRejectReason(""); }}
                      className="rounded-full bg-white border border-border px-3 py-1 text-[12px] font-semibold text-foreground/70"
                    >
                      Annuler
                    </button>
                    <button
                      onClick={() => {
                        const note = rejectReason.trim();
                        updateStatus.mutate({ id: p.id, status: "rejected", note: note || null as any });
                        sendWhatsApp(
                          p,
                          `Bonjour ${p.customer_name}, votre preuve de paiement n'a pas pu être validée ❌.${note ? `\nMotif : ${note}` : ""}\nMerci de nous recontacter. — Baby Booom`
                        );
                      }}
                      className="rounded-full bg-red-600 text-white px-3 py-1 text-[12px] font-semibold inline-flex items-center gap-1"
                    >
                      <X size={12} /> Confirmer le refus
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {previewUrl && (
        <div
          className="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center p-4"
          onClick={() => setPreviewUrl(null)}
        >
          <img src={previewUrl} alt="Preuve de paiement" className="max-w-full max-h-full rounded-lg" />
        </div>
      )}
    </div>
  );
}