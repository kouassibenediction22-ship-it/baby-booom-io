import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    req.headers.get("cf-connecting-ip") ||
    req.headers.get("x-real-ip") ||
    null;
  const userAgent = req.headers.get("user-agent") || null;

  const adminLogger = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );
  const logAttempt = async (
    email: string,
    action: string,
    success: boolean,
    error_message: string | null
  ) => {
    try {
      await adminLogger.from("admin_recovery_logs").insert({
        email, action, success, error_message, ip_address: ip, user_agent: userAgent,
      });
    } catch (_) { /* swallow logging errors */ }
  };

  let attemptedEmail = "";
  try {
    const { email, secret, password } = await req.json();
    attemptedEmail = (email || "").toString();

    if (!email || !secret || !password) {
      await logAttempt(attemptedEmail, "admin_password_reset", false, "missing_fields");
      return new Response(JSON.stringify({ error: "email, secret et password sont requis" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (typeof password !== "string" || password.length < 8) {
      await logAttempt(attemptedEmail, "admin_password_reset", false, "weak_password");
      return new Response(JSON.stringify({ error: "Mot de passe trop court (min 8 caractères)" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const expected = Deno.env.get("ADMIN_RESET_SECRET") ?? Deno.env.get("CLEANUP_SECRET");
    if (!expected || secret !== expected) {
      await logAttempt(attemptedEmail, "admin_password_reset", false, "invalid_secret");
      return new Response(JSON.stringify({ error: "Code de sécurité invalide" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Find user by email via admin listUsers (paginate up to a few pages)
    let userId: string | null = null;
    for (let page = 1; page <= 10 && !userId; page++) {
      const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
      if (error) throw error;
      const u = data.users.find((u) => (u.email || "").toLowerCase() === email.toLowerCase().trim());
      if (u) userId = u.id;
      if (data.users.length < 200) break;
    }

    if (!userId) {
      await logAttempt(attemptedEmail, "admin_password_reset", false, "user_not_found");
      return new Response(JSON.stringify({ error: "Aucun compte trouvé avec cet email" }), {
        status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Verify the user has the 'admin' role
    const { data: roleRow, error: roleErr } = await admin
      .from("user_roles").select("role").eq("user_id", userId).eq("role", "admin").maybeSingle();
    if (roleErr) throw roleErr;
    if (!roleRow) {
      await logAttempt(attemptedEmail, "admin_password_reset", false, "not_admin");
      return new Response(JSON.stringify({ error: "Ce compte n'a pas les droits administrateur" }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Update password + auto-confirm email
    const { error: updErr } = await admin.auth.admin.updateUserById(userId, {
      password,
      email_confirm: true,
    });
    if (updErr) throw updErr;

    await logAttempt(attemptedEmail, "admin_password_reset", true, null);

    return new Response(JSON.stringify({ success: true }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    await logAttempt(attemptedEmail, "admin_password_reset", false, (e as Error).message?.slice(0, 500) || "server_error");
    return new Response(JSON.stringify({ error: (e as Error).message || "Erreur serveur" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});