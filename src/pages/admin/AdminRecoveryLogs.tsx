import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2, ShieldAlert, ShieldCheck, RefreshCw } from "lucide-react";

type LogRow = {
  id: string;
  email: string;
  action: string;
  success: boolean;
  error_message: string | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
};

const PAGE_SIZE = 20;

const formatDate = (iso: string) =>
  new Date(iso).toLocaleString("fr-FR", {
    day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });

const AdminRecoveryLogs = () => {
  const [emailFilter, setEmailFilter] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "success" | "fail">("all");
  const [page, setPage] = useState(0);
  const [rows, setRows] = useState<LogRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchLogs = async () => {
    setLoading(true);
    setError(null);
    let q = supabase
      .from("admin_recovery_logs")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false });

    if (emailFilter.trim()) q = q.ilike("email", `%${emailFilter.trim()}%`);
    if (from) q = q.gte("created_at", new Date(from).toISOString());
    if (to) {
      const end = new Date(to);
      end.setHours(23, 59, 59, 999);
      q = q.lte("created_at", end.toISOString());
    }
    if (statusFilter === "success") q = q.eq("success", true);
    if (statusFilter === "fail") q = q.eq("success", false);

    q = q.range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);

    const { data, count, error: e } = await q;
    setLoading(false);
    if (e) {
      setError(e.message);
      return;
    }
    setRows((data || []) as LogRow[]);
    setTotal(count || 0);
  };

  useEffect(() => {
    fetchLogs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / PAGE_SIZE)), [total]);

  const applyFilters = () => {
    setPage(0);
    fetchLogs();
  };

  const resetFilters = () => {
    setEmailFilter("");
    setFrom("");
    setTo("");
    setStatusFilter("all");
    setPage(0);
    setTimeout(fetchLogs, 0);
  };

  return (
    <div className="space-y-4">
      <p className="text-[15px] text-gray-700">
        Historique des tentatives de récupération du mot de passe administrateur.
      </p>

      {/* Filters */}
      <div className="bg-white rounded-2xl shadow-sm p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="text-xs font-medium text-gray-600 mb-1 block">Email</label>
            <Input
              placeholder="contient…"
              value={emailFilter}
              onChange={(e) => setEmailFilter(e.target.value)}
            />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-600 mb-1 block">Du</label>
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-600 mb-1 block">Au</label>
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-600 mb-1 block">Statut</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="all">Tous</option>
              <option value="success">Succès</option>
              <option value="fail">Échecs</option>
            </select>
          </div>
        </div>
        <div className="flex gap-2">
          <Button onClick={applyFilters} className="bg-[#4a7fa5] hover:bg-[#3a6a8f] text-white">
            Filtrer
          </Button>
          <Button onClick={resetFilters} variant="outline">Réinitialiser</Button>
          <Button onClick={fetchLogs} variant="ghost" className="ml-auto">
            <RefreshCw size={16} className="mr-1" /> Actualiser
          </Button>
        </div>
      </div>

      {error && (
        <div className="text-sm text-red-700 bg-red-50 border border-red-200 p-3 rounded-lg">{error}</div>
      )}

      {/* List */}
      <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 flex items-center justify-center text-gray-500">
            <Loader2 className="animate-spin mr-2" size={18} /> Chargement…
          </div>
        ) : rows.length === 0 ? (
          <div className="p-8 text-center text-gray-500 text-sm">Aucune entrée trouvée.</div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {rows.map((r) => (
              <li key={r.id} className="p-4 flex gap-3 items-start">
                <div className={`p-2 rounded-full shrink-0 ${r.success ? "bg-green-50" : "bg-red-50"}`}>
                  {r.success ? (
                    <ShieldCheck size={18} className="text-green-600" />
                  ) : (
                    <ShieldAlert size={18} className="text-red-600" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-[15px] text-gray-900 break-all">{r.email}</span>
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded-full ${
                        r.success
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {r.success ? "Succès" : "Échec"}
                    </span>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                      {r.action}
                    </span>
                  </div>
                  <div className="text-xs text-gray-500 mt-1">{formatDate(r.created_at)}</div>
                  {r.error_message && (
                    <div className="text-xs text-red-600 mt-1">⚠ {r.error_message}</div>
                  )}
                  <div className="text-[11px] text-gray-400 mt-1 break-all">
                    IP : {r.ip_address || "—"}
                    {r.user_agent ? ` · ${r.user_agent.slice(0, 80)}${r.user_agent.length > 80 ? "…" : ""}` : ""}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between text-sm">
        <span className="text-gray-600">
          {total} entrée{total > 1 ? "s" : ""} · Page {page + 1} / {totalPages}
        </span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page === 0 || loading}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
          >
            ← Précédent
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages - 1 || loading}
            onClick={() => setPage((p) => p + 1)}
          >
            Suivant →
          </Button>
        </div>
      </div>
    </div>
  );
};

export default AdminRecoveryLogs;