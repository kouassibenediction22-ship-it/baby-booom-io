import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const WHATSAPP_TOKEN = Deno.env.get("JETON_WHATSAPP")!;
const WHATSAPP_PHONE_ID = Deno.env.get("IDENTIFIANT_TELEPHONE_WHATSAPP")!;
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const VERIFY_TOKEN = Deno.env.get("VERIFY_TOKEN")!;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function requireAdmin(req: Request): Promise<{ ok: true; userId: string } | { ok: false; resp: Response }> {
  const auth = req.headers.get("Authorization");
  if (!auth) return { ok: false, resp: json({ error: "Non authentifié" }, 401) };
  const token = auth.replace("Bearer ", "");
  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (error || !user) return { ok: false, resp: json({ error: "Token invalide" }, 401) };
  const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", user.id).eq("role", "admin").maybeSingle();
  if (!roles) return { ok: false, resp: json({ error: "Accès admin requis" }, 403) };
  return { ok: true, userId: user.id };
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const guard = await requireAdmin(req);
    if (!guard.ok) return guard.resp;

    const body = await req.json().catch(() => ({}));
    const action = body.action as string;

    // 1) Diagnostic — vérifie les secrets et l'état du webhook
    if (action === "diagnostics") {
      const checks = {
        JETON_WHATSAPP: !!WHATSAPP_TOKEN,
        IDENTIFIANT_TELEPHONE_WHATSAPP: !!WHATSAPP_PHONE_ID,
        VERIFY_TOKEN: !!VERIFY_TOKEN,
        webhook_url: `${SUPABASE_URL}/functions/v1/whatsapp-agent`,
      };
      // Test webhook GET (challenge) à blanc
      let webhookCheck: Record<string, unknown> = { reachable: false };
      try {
        const challenge = "challenge_" + Date.now();
        const url = `${SUPABASE_URL}/functions/v1/whatsapp-agent?hub.mode=subscribe&hub.verify_token=${encodeURIComponent(VERIFY_TOKEN)}&hub.challenge=${challenge}`;
        const r = await fetch(url);
        const text = await r.text();
        webhookCheck = {
          reachable: true,
          status: r.status,
          challenge_ok: text === challenge,
          response_preview: text.slice(0, 200),
        };
      } catch (e) {
        webhookCheck = { reachable: false, error: String(e) };
      }
      return json({ ok: true, secrets: checks, webhook: webhookCheck });
    }

    // 2) Envoi message WhatsApp via Meta Cloud API
    if (action === "send") {
      const to = String(body.to || "").replace(/[^0-9]/g, "");
      const message = String(body.message || "Test depuis l'admin BabyBooom");
      if (!to) return json({ error: "Numéro destinataire requis (format international, ex: 2250777645389)" }, 400);

      const metaResp = await fetch(`https://graph.facebook.com/v18.0/${WHATSAPP_PHONE_ID}/messages`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${WHATSAPP_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to,
          type: "text",
          text: { body: message },
        }),
      });
      const data = await metaResp.json().catch(() => ({}));
      return json({
        ok: metaResp.ok,
        status: metaResp.status,
        meta_response: data,
      }, metaResp.ok ? 200 : 502);
    }

    // 3) Simule un message entrant comme si Meta appelait le webhook
    if (action === "simulate_incoming") {
      const from = String(body.from || "").replace(/[^0-9]/g, "");
      const text = String(body.text || "Bonjour, c'est combien la poussette ?");
      if (!from) return json({ error: "Numéro expéditeur requis" }, 400);

      const payload = {
        object: "whatsapp_business_account",
        entry: [{
          id: "TEST",
          changes: [{
            value: {
              messaging_product: "whatsapp",
              metadata: { display_phone_number: "test", phone_number_id: WHATSAPP_PHONE_ID, simulated: true },
              contacts: [{ profile: { name: "Test Admin" }, wa_id: from }],
              messages: [{
                from,
                id: "wamid.test_" + Date.now(),
                timestamp: String(Math.floor(Date.now() / 1000)),
                type: "text",
                text: { body: text },
              }],
            },
            field: "messages",
          }],
        }],
      };

      const r = await fetch(`${SUPABASE_URL}/functions/v1/whatsapp-agent`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const text2 = await r.text();
      return json({
        ok: r.ok,
        status: r.status,
        agent_response: text2.slice(0, 500),
        sent_payload: payload,
      });
    }

    return json({ error: "Action inconnue. Utilisez: diagnostics | send | simulate_incoming" }, 400);
  } catch (e) {
    console.error("whatsapp-test error:", e);
    return json({ error: String(e) }, 500);
  }
});