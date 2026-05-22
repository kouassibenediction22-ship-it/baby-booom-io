import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const WHATSAPP_TOKEN = Deno.env.get("JETON_WHATSAPP")!;
const WHATSAPP_PHONE_ID = Deno.env.get("IDENTIFIANT_TELEPHONE_WHATSAPP")!;
const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY")!;
const VERIFY_TOKEN = Deno.env.get("VERIFY_TOKEN")!;
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

function formatPrice(n: number) {
  return new Intl.NumberFormat("fr-FR").format(n) + " FCFA";
}

function extractKeywords(text: string): string[] {
  const stop = new Set(["le","la","les","un","une","des","de","du","et","ou","a","à","au","aux","je","tu","il","elle","on","nous","vous","ils","est","es","sont","pour","avec","sans","sur","dans","par","ce","cette","ces","mon","ma","mes","ton","ta","tes","son","sa","ses","quel","quelle","quels","quelles","combien","prix","coute","coûte","dispo","disponible","avez","y","a-t-il","bonjour","salut","svp","stp","merci"]);
  return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"")
    .split(/[^a-z0-9]+/).filter(w => w.length >= 3 && !stop.has(w));
}

async function searchProducts(text: string) {
  const keywords = extractKeywords(text);
  if (keywords.length === 0) return [];
  const orFilter = keywords.map(k => `name.ilike.%${k}%,description.ilike.%${k}%,brand_name.ilike.%${k}%`).join(",");
  const { data, error } = await supabase
    .from("products")
    .select("name,price,sale_price,flash_sale_price,stock,brand_name,unit")
    .eq("is_active", true)
    .or(orFilter)
    .order("stock", { ascending: false })
    .limit(8);
  if (error) { console.error("Erreur recherche produits:", error); return []; }
  return data ?? [];
}

function buildCatalogContext(products: any[]): string {
  if (!products.length) return "Aucun produit correspondant trouvé dans le catalogue pour cette demande.";
  return products.map(p => {
    const finalPrice = p.flash_sale_price ?? p.sale_price ?? p.price;
    const dispo = p.stock > 0 ? `En stock (${p.stock} ${p.unit ?? "pièce"})` : "Rupture";
    const brand = p.brand_name ? ` [${p.brand_name}]` : "";
    return `• ${p.name}${brand} — ${formatPrice(finalPrice)} — ${dispo}`;
  }).join("\n");
}

async function fetchWhatsAppMediaAsDataUrl(mediaId: string): Promise<string | null> {
  try {
    const metaResp = await fetch(`https://graph.facebook.com/v18.0/${mediaId}`, {
      headers: { "Authorization": `Bearer ${WHATSAPP_TOKEN}` },
    });
    if (!metaResp.ok) { console.error("Erreur méta média:", metaResp.status, await metaResp.text()); return null; }
    const meta = await metaResp.json();
    const fileResp = await fetch(meta.url, { headers: { "Authorization": `Bearer ${WHATSAPP_TOKEN}` } });
    if (!fileResp.ok) { console.error("Erreur téléchargement média:", fileResp.status); return null; }
    const buf = new Uint8Array(await fileResp.arrayBuffer());
    let bin = ""; for (let i = 0; i < buf.length; i++) bin += String.fromCharCode(buf[i]);
    const base64 = btoa(bin);
    const mime = meta.mime_type || "image/jpeg";
    return `data:${mime};base64,${base64}`;
  } catch (e) { console.error("Erreur fetch média WhatsApp:", e); return null; }
}

async function describeProductFromImage(dataUrl: string, userCaption: string): Promise<string> {
  const visionResp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Authorization": `Bearer ${LOVABLE_API_KEY}` },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash",
      messages: [
        { role: "system", content: "Tu identifies des produits bébé sur des photos. Réponds en 5-10 mots-clés français séparés par des espaces, décrivant le type de produit, la marque visible, la couleur et toute caractéristique distinctive (ex: 'poussette yoyo babyzen noire pliable'). Aucune phrase, juste les mots-clés." },
        { role: "user", content: [
          { type: "text", text: userCaption ? `Légende du client: ${userCaption}` : "Identifie ce produit." },
          { type: "image_url", image_url: { url: dataUrl } },
        ] },
      ],
    }),
  });
  const data = await visionResp.json();
  if (!visionResp.ok) { console.error("Erreur vision:", visionResp.status, JSON.stringify(data)); return userCaption; }
  return data?.choices?.[0]?.message?.content?.trim() || userCaption;
}

Deno.serve(async (req) => {
  if (req.method === "GET") {
    const url = new URL(req.url);
    const mode = url.searchParams.get("hub.mode");
    const token = url.searchParams.get("hub.verify_token");
    const challenge = url.searchParams.get("hub.challenge");
    if (mode === "subscribe" && token === VERIFY_TOKEN) {
      return new Response(challenge, { status: 200 });
    }
    return new Response("Forbidden", { status: 403 });
  }

  if (req.method === "POST") {
    const body = await req.json();
    try {
      const message = body?.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
      if (!message) return new Response("OK", { status: 200 });
      const clientPhone = message.from;
      const isSimulated = body?.entry?.[0]?.changes?.[0]?.value?.metadata?.simulated === true;
      const logSource = isSimulated ? "simulated" : "real";

      let clientText = "";
      let searchQuery = "";

      if (message.type === "text") {
        clientText = message.text.body;
        searchQuery = clientText;
      } else if (message.type === "image") {
        const caption = message.image?.caption ?? "";
        const dataUrl = await fetchWhatsAppMediaAsDataUrl(message.image.id);
        if (!dataUrl) {
          await sendWhatsAppText(clientPhone, "Je n'ai pas pu lire la photo, peux-tu réessayer ?");
          return new Response("OK", { status: 200 });
        }
        const keywords = await describeProductFromImage(dataUrl, caption);
        console.log("Vision keywords:", keywords);
        searchQuery = keywords;
        clientText = caption ? `[Photo envoyée] ${caption}\n(Produit identifié: ${keywords})` : `[Photo envoyée] (Produit identifié: ${keywords})`;
      } else {
        return new Response("OK", { status: 200 });
      }

      const products = await searchProducts(searchQuery);
      const catalogContext = buildCatalogContext(products);

      await supabase.from("whatsapp_conversation_logs").insert({
        phone: clientPhone,
        direction: "inbound",
        body: clientText,
        source: logSource,
        meta: { type: message.type },
      });

      const systemPrompt = `Tu es l'assistante virtuelle de Baby Booom Wholesaler, une boutique de produits bébé à Koumassi Abidjan. Réponds toujours en français, sois concise et chaleureuse. Aide les clients avec les produits, prix en FCFA, livraison à Abidjan et commandes.

RÈGLES IMPORTANTES :
- Utilise UNIQUEMENT les informations du catalogue ci-dessous pour répondre sur les prix et la disponibilité.
- Ne jamais inventer un prix ou un stock. Si le produit n'est pas dans le catalogue, dis-le clairement et propose au client de préciser sa recherche ou de visiter babybooom.io.
- Mentionne toujours le prix en FCFA et indique si le produit est en stock ou en rupture.
- Pour passer commande, redirige vers https://babybooom.io ou propose qu'un agent humain rappelle.

CATALOGUE (résultats pour la demande du client) :
${catalogContext}`;

      const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${LOVABLE_API_KEY}`,
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: clientText },
          ],
        }),
      });

      const aiData = await aiResponse.json();
      if (!aiResponse.ok || !aiData?.choices?.[0]?.message?.content) {
        console.error("Réponse IA invalide:", aiResponse.status, JSON.stringify(aiData));
        return new Response("OK", { status: 200 });
      }
      const replyText = aiData.choices[0].message.content;

      await sendWhatsAppText(clientPhone, replyText);
      await supabase.from("whatsapp_conversation_logs").insert({
        phone: clientPhone,
        direction: "outbound",
        body: replyText,
        source: logSource,
        meta: { ai_model: "google/gemini-2.5-flash" },
      });
    } catch (err) {
      console.error("Erreur:", err);
    }
    return new Response("OK", { status: 200 });
  }

  return new Response("Method Not Allowed", { status: 405 });
});

async function sendWhatsAppText(to: string, body: string) {
  const waResp = await fetch(`https://graph.facebook.com/v18.0/${WHATSAPP_PHONE_ID}/messages`, {
    method: "POST",
    headers: { "Authorization": `Bearer ${WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", to, type: "text", text: { body } }),
  });
  if (!waResp.ok) console.error("Erreur envoi WhatsApp:", waResp.status, await waResp.text());
}