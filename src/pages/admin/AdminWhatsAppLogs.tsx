import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, RefreshCw, MessageSquare, ArrowDownLeft, ArrowUpRight, Search, Trash2 } from "lucide-react";

type LogRow = {
  id: string;
  phone: string;
  direction: "inbound" | "outbound";
  body: string;
  source: "real" | "simulated";
  meta: any;
  created_at: string;
};

const AdminWhatsAppLogs = () => {
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("");
  const [activePhone, setActivePhone] = useState<string | null>(null);

  const fetchLogs = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("whatsapp_conversation_logs" as any)
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500);
    setLogs((data as any) ?? []);
    setLoading(false);
  };

  useEffect(() => {
    fetchLogs();
    const channel = supabase
      .channel("wa-logs")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "whatsapp_conversation_logs" },
        () => fetchLogs()
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const conversations = useMemo(() => {
    const map = new Map<string, LogRow[]>();
    for (const l of logs) {
      if (!map.has(l.phone)) map.set(l.phone, []);
      map.get(l.phone)!.push(l);
    }
    const arr = Array.from(map.entries()).map(([phone, rows]) => ({
      phone,
      rows: rows.slice().reverse(),
      last: rows[0],
      count: rows.length,
    }));
    arr.sort((a, b) => +new Date(b.last.created_at) - +new Date(a.last.created_at));
    if (filter.trim()) {
      const f = filter.trim().toLowerCase();
      return arr.filter((c) => c.phone.includes(f) || c.rows.some((r) => r.body.toLowerCase().includes(f)));
    }
    return arr;
  }, [logs, filter]);

  const active = conversations.find((c) => c.phone === activePhone) ?? conversations[0];

  const clearAll = async () => {
    if (!confirm("Supprimer tous les logs de conversations WhatsApp ?")) return;
    await supabase.from("whatsapp_conversation_logs" as any).delete().not("id", "is", null);
    fetchLogs();
  };

  return (
    <div className="space-y-4 py-2">
      <Card className="p-4 rounded-2xl">
        <p className="text-sm text-gray-600">
          Liste des messages WhatsApp <b>réels</b> et <b>simulés</b> reçus par la boutique. Vérifie ici que l'IA répond bien au numéro client attendu.
        </p>
      </Card>

      <div className="flex gap-2 items-center">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="Filtrer par numéro ou texte…"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="pl-9"
          />
        </div>
        <Button variant="outline" onClick={fetchLogs} disabled={loading}>
          {loading ? <Loader2 className="animate-spin" size={16} /> : <RefreshCw size={16} />}
        </Button>
        <Button variant="outline" onClick={clearAll} className="text-red-600">
          <Trash2 size={16} />
        </Button>
      </div>

      <div className="grid md:grid-cols-[300px_1fr] gap-4">
        {/* Conversations list */}
        <Card className="rounded-2xl overflow-hidden max-h-[70vh] overflow-y-auto">
          {conversations.length === 0 && !loading && (
            <div className="p-6 text-center text-sm text-gray-500">
              <MessageSquare className="mx-auto mb-2" size={24} />
              Aucune conversation pour le moment.
            </div>
          )}
          {conversations.map((c) => {
            const isActive = active?.phone === c.phone;
            const simulated = c.rows.some((r) => r.source === "simulated");
            return (
              <button
                key={c.phone}
                onClick={() => setActivePhone(c.phone)}
                className={`w-full text-left px-4 py-3 border-b hover:bg-gray-50 ${isActive ? "bg-blue-50" : ""}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-sm font-semibold">+{c.phone}</span>
                  {simulated && (
                    <span className="text-[10px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">SIM</span>
                  )}
                </div>
                <p className="text-xs text-gray-600 truncate mt-1">{c.last.body}</p>
                <p className="text-[10px] text-gray-400 mt-0.5">
                  {c.count} msg · {new Date(c.last.created_at).toLocaleString("fr-FR")}
                </p>
              </button>
            );
          })}
        </Card>

        {/* Conversation detail */}
        <Card className="rounded-2xl p-4 max-h-[70vh] overflow-y-auto bg-[#ECE5DD]">
          {!active ? (
            <div className="text-center text-sm text-gray-500 py-12">Sélectionne une conversation</div>
          ) : (
            <div className="space-y-2">
              <div className="text-center text-xs text-gray-600 mb-3">
                Conversation avec <b>+{active.phone}</b>
              </div>
              {active.rows.map((m) => {
                const isInbound = m.direction === "inbound";
                return (
                  <div key={m.id} className={`flex ${isInbound ? "justify-start" : "justify-end"}`}>
                    <div
                      className={`max-w-[80%] rounded-2xl px-3 py-2 shadow-sm ${
                        isInbound ? "bg-white" : "bg-[#DCF8C6]"
                      }`}
                    >
                      <div className="flex items-center gap-1 text-[10px] text-gray-500 mb-1">
                        {isInbound ? <ArrowDownLeft size={10} /> : <ArrowUpRight size={10} />}
                        {isInbound ? "Client" : "IA Boutique"}
                        {m.source === "simulated" && (
                          <span className="bg-amber-100 text-amber-800 px-1.5 rounded">simulé</span>
                        )}
                      </div>
                      <p className="text-sm whitespace-pre-wrap">{m.body}</p>
                      <p className="text-[10px] text-gray-400 mt-1 text-right">
                        {new Date(m.created_at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default AdminWhatsAppLogs;