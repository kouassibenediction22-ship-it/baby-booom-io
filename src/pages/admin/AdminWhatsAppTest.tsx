import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Loader2, CheckCircle2, XCircle, Send, Activity, MessageSquare } from "lucide-react";

type Result = { ok: boolean; data: any } | null;

const AdminWhatsAppTest = () => {
  // Numéro WhatsApp officiel de la boutique (reçoit les messages clients)
  const SHOP_NUMBER = "2250777645389";
  // Numéro de test Meta (expéditeur — configuré côté Meta via IDENTIFIANT_TELEPHONE_WHATSAPP)
  const META_TEST_NUMBER = "22505033330412";
  // Génère un numéro client fictif (préfixe ivoirien 0707 + 6 chiffres aléatoires)
  const generateFakeCustomer = () =>
    `22507${Math.floor(1000000 + Math.random() * 9000000)}`.slice(0, 13);

  const [phone, setPhone] = useState(SHOP_NUMBER);
  const [fromPhone, setFromPhone] = useState(generateFakeCustomer());
  const [message, setMessage] = useState("Bonjour 👶 ceci est un test depuis BabyBooom Admin.");
  const [incomingText, setIncomingText] = useState("Bonjour, c'est combien la poussette ?");
  const [diag, setDiag] = useState<Result>(null);
  const [sendRes, setSendRes] = useState<Result>(null);
  const [simRes, setSimRes] = useState<Result>(null);
  const [loading, setLoading] = useState<string | null>(null);

  const call = async (action: string, payload: Record<string, unknown> = {}) => {
    setLoading(action);
    try {
      const { data, error } = await supabase.functions.invoke("whatsapp-test", {
        body: { action, ...payload },
      });
      if (error) return { ok: false, data: { error: error.message } };
      return { ok: !data?.error && data?.ok !== false, data };
    } catch (e: any) {
      return { ok: false, data: { error: String(e) } };
    } finally {
      setLoading(null);
    }
  };

  const renderResult = (r: Result) => {
    if (!r) return null;
    return (
      <div className={`mt-3 p-3 rounded-lg text-sm ${r.ok ? "bg-green-50 border border-green-200" : "bg-red-50 border border-red-200"}`}>
        <div className={`flex items-center gap-2 font-semibold mb-2 ${r.ok ? "text-green-700" : "text-red-700"}`}>
          {r.ok ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
          {r.ok ? "Succès" : "Échec"}
        </div>
        <pre className="text-xs overflow-x-auto whitespace-pre-wrap break-all text-gray-700">
          {JSON.stringify(r.data, null, 2)}
        </pre>
      </div>
    );
  };

  return (
    <div className="space-y-6 py-2">
      <p className="text-sm text-gray-600">
        Outil de test du webhook WhatsApp Business. Vérifie que les secrets, l'URL de rappel Meta et l'agent IA fonctionnent correctement.
      </p>

      {/* Légende des numéros */}
      <Card className="p-4 rounded-2xl bg-amber-50 border-amber-200">
        <h3 className="font-bold text-[15px] mb-2 text-amber-900">📞 Quels numéros utiliser ?</h3>
        <ul className="text-sm text-amber-900 space-y-1.5">
          <li>
            <b>Expéditeur (De)</b> — fixé côté Meta : <code>+225 05 03 33 04 12</code> (numéro de test Meta, ID <code>{META_TEST_NUMBER}</code>). Tu n'as pas à le saisir, il vient du secret <code>IDENTIFIANT_TELEPHONE_WHATSAPP</code>.
          </li>
          <li>
            <b>Destinataire (À)</b> pour « Envoyer un message test » : ton numéro WhatsApp boutique <code>+225 05 86 12 16 82</code> → à saisir au format <code>{SHOP_NUMBER}</code>. ⚠️ En mode Development, ce numéro doit être ajouté comme « destinataire autorisé » dans Meta.
          </li>
          <li>
            <b>Expéditeur fictif</b> pour « Simuler un message entrant » : n'importe quel numéro client fictif (ex: <code>2250707070707</code>). Cela simule un client qui écrit à la boutique, sans passer par WhatsApp.
          </li>
        </ul>
      </Card>

      {/* 1) Diagnostic */}
      <Card className="p-4 rounded-2xl">
        <div className="flex items-center gap-2 mb-3">
          <Activity size={20} className="text-[#4a7fa5]" />
          <h2 className="font-bold text-[17px]">1. Diagnostic du webhook</h2>
        </div>
        <p className="text-sm text-gray-600 mb-3">
          Vérifie les secrets, l'URL de rappel et la réponse au challenge Meta.
        </p>
        <Button
          onClick={async () => setDiag(await call("diagnostics"))}
          disabled={loading === "diagnostics"}
          className="bg-[#4a7fa5] hover:bg-[#3a6a8f] text-white"
        >
          {loading === "diagnostics" ? <Loader2 className="animate-spin mr-2" size={16} /> : <Activity size={16} className="mr-2" />}
          Lancer le diagnostic
        </Button>
        {renderResult(diag)}
      </Card>

      {/* 2) Send test message */}
      <Card className="p-4 rounded-2xl">
        <div className="flex items-center gap-2 mb-3">
          <Send size={20} className="text-[#4a7fa5]" />
          <h2 className="font-bold text-[17px]">2. Envoyer un message test</h2>
        </div>
        <p className="text-sm text-gray-600 mb-3">
          Envoie un message <b>depuis</b> le numéro de test Meta (<code>+225 05 03 33 04 12</code>) <b>vers</b> ton numéro boutique (<code>+225 05 86 12 16 82</code> = <code>{SHOP_NUMBER}</code>). Format international sans <code>+</code> ni espaces.
        </p>
        <div className="space-y-2">
          <Input
            placeholder={`Numéro destinataire (ex: ${SHOP_NUMBER})`}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <Textarea
            placeholder="Message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={3}
          />
          <Button
            onClick={async () => setSendRes(await call("send", { to: phone, message }))}
            disabled={loading === "send" || !phone}
            className="bg-[#4a7fa5] hover:bg-[#3a6a8f] text-white"
          >
            {loading === "send" ? <Loader2 className="animate-spin mr-2" size={16} /> : <Send size={16} className="mr-2" />}
            Envoyer
          </Button>
        </div>
        {renderResult(sendRes)}
      </Card>

      {/* 3) Simulate incoming */}
      <Card className="p-4 rounded-2xl">
        <div className="flex items-center gap-2 mb-3">
          <MessageSquare size={20} className="text-[#4a7fa5]" />
          <h2 className="font-bold text-[17px]">3. Simuler un message entrant</h2>
        </div>
        <p className="text-sm text-gray-600 mb-3">
          Simule un client qui envoie un message à la boutique. Un <b>numéro client fictif</b> est généré automatiquement (jamais le numéro boutique). Tu peux en générer un nouveau si besoin.
        </p>
        <div className="space-y-2">
          <div className="flex gap-2">
            <Input
              readOnly
              value={fromPhone}
              className="bg-gray-50 font-mono"
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => setFromPhone(generateFakeCustomer())}
            >
              Régénérer
            </Button>
          </div>
          {fromPhone === SHOP_NUMBER && (
            <p className="text-xs text-red-600">⚠️ Numéro boutique détecté, régénération automatique…</p>
          )}
          <Textarea
            placeholder="Texte du message client"
            value={incomingText}
            onChange={(e) => setIncomingText(e.target.value)}
            rows={2}
          />
          <Button
            onClick={async () => {
              const safeFrom = fromPhone === SHOP_NUMBER ? generateFakeCustomer() : fromPhone;
              if (safeFrom !== fromPhone) setFromPhone(safeFrom);
              setSimRes(await call("simulate_incoming", { from: safeFrom, text: incomingText }));
            }}
            disabled={loading === "simulate_incoming" || !fromPhone}
            className="bg-[#4a7fa5] hover:bg-[#3a6a8f] text-white"
          >
            {loading === "simulate_incoming" ? <Loader2 className="animate-spin mr-2" size={16} /> : <MessageSquare size={16} className="mr-2" />}
            Simuler
          </Button>
        </div>
        {renderResult(simRes)}
      </Card>
    </div>
  );
};

export default AdminWhatsAppTest;