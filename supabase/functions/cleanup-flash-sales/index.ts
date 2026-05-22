import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  // Authenticate: require CLEANUP_SECRET as Bearer token
  const authHeader = req.headers.get("Authorization");
  const secret = Deno.env.get("CLEANUP_SECRET");
  if (!secret || authHeader !== `Bearer ${secret}`) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  // Find products with expired flash sales
  const { data: expired, error: fetchErr } = await supabase
    .from("products")
    .select("id, tags, name")
    .contains("tags", ["vente_flash"])
    .not("flash_sale_ends_at", "is", null)
    .lt("flash_sale_ends_at", new Date().toISOString());

  if (fetchErr) {
    return new Response(JSON.stringify({ error: fetchErr.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  let cleaned = 0;
  for (const product of expired || []) {
    const newTags = (product.tags || []).filter((t: string) => t !== "vente_flash");
    const { error } = await supabase
      .from("products")
      .update({
        tags: newTags,
        flash_sale_price: null,
        flash_sale_ends_at: null,
      })
      .eq("id", product.id);

    if (!error) {
      cleaned++;
      await supabase.from("activity_logs").insert({
        action_type: "flash_sale_expired",
        entity_type: "product",
        entity_id: product.id,
        description: `Vente flash expirée pour "${product.name}"`,
      });
    }
  }

  return new Response(
    JSON.stringify({ cleaned, total_expired: expired?.length || 0 }),
    { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
});