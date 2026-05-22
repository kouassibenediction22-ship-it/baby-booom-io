import { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Loader2, Lock, MailCheck, AlertCircle } from "lucide-react";

type AdminRpcClient = typeof supabase & {
  rpc(fn: "claim_admin_access"): Promise<{ data: boolean | null; error: Error | null }>;
};

const adminRpc = supabase as unknown as AdminRpcClient;

const friendlyError = (msg: string): string => {
  const m = msg.toLowerCase();
  if (m.includes("email logins are disabled") || m.includes("email_provider_disabled")) {
    return "La connexion email est désactivée côté backend. Utilise le bouton Google avec l'email administrateur, ou réactive Email/password dans Cloud > Users > Auth Settings.";
  }
  if (m.includes("invalid login credentials") || m.includes("invalid_credentials")) {
    return "Email ou mot de passe incorrect. Si tu as oublié ton mot de passe, clique sur « Mot de passe oublié ? ».";
  }
  if (m.includes("email not confirmed") || m.includes("email_not_confirmed")) {
    return "EMAIL_NOT_CONFIRMED";
  }
  if (m.includes("user not found") || m.includes("no user")) {
    return "Aucun compte trouvé avec cet email.";
  }
  if (m.includes("rate limit") || m.includes("too many")) {
    return "Trop de tentatives. Patiente quelques minutes avant de réessayer.";
  }
  if (m.includes("network") || m.includes("failed to fetch")) {
    return "Connexion réseau impossible. Vérifie ta connexion internet.";
  }
  return msg;
};

const AdminLogin = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAdmin, loading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<"login" | "forgot">("login");
  const [info, setInfo] = useState<string | null>(null);
  const [needsConfirm, setNeedsConfirm] = useState(false);
  const [resendingConfirm, setResendingConfirm] = useState(false);
  const [resendingReset, setResendingReset] = useState(false);
  const [claimingAdmin, setClaimingAdmin] = useState(false);
  const [claimDenied, setClaimDenied] = useState(false);
  const claimStartedRef = useRef(false);

  const redirectTo = (location.state as { from?: string } | null)?.from || "/admin";

  useEffect(() => {
    if (!loading && user && isAdmin) {
      navigate(redirectTo, { replace: true });
    }
  }, [loading, user, isAdmin, navigate, redirectTo]);

  useEffect(() => {
    if (loading || !user || isAdmin || claimStartedRef.current) return;
    claimStartedRef.current = true;
    const claimAdmin = async () => {
      setClaimingAdmin(true);
      setClaimDenied(false);
      const { data, error: claimError } = await adminRpc.rpc("claim_admin_access");
      if (claimError || data !== true) {
        setClaimingAdmin(false);
        setClaimDenied(true);
        setError("Cet email n'est pas dans la liste administrateur autorisée. Utilise exactement kouassibenediction22@gmail.com avec Google, ou la page de réinscription admin.");
        return;
      }
      window.location.replace(redirectTo);
    };
    claimAdmin();
  }, [loading, user, isAdmin, redirectTo]);

  const handleGoogleLogin = async () => {
    setError(null);
    setInfo(null);
    setSubmitting(true);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: `${window.location.origin}/admin/login`,
      extraParams: {
        prompt: "select_account",
        login_hint: email.trim() || "kouassibenediction22@gmail.com",
      },
    });
    setSubmitting(false);
    if (result.error) setError(friendlyError(result.error.message));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setNeedsConfirm(false);
    setSubmitting(true);
    const { error: signErr } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setSubmitting(false);
    if (signErr) {
      const friendly = friendlyError(signErr.message);
      if (friendly === "EMAIL_NOT_CONFIRMED") {
        setNeedsConfirm(true);
      } else {
        setError(friendly);
      }
      return;
    }
    // useAuth listener will update; redirect handled in effect once isAdmin resolves
  };

  const handleResendConfirm = async () => {
    if (!email) return;
    setResendingConfirm(true);
    setError(null);
    setInfo(null);
    const { error: resendErr } = await supabase.auth.resend({
      type: "signup",
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/admin/login` },
    });
    setResendingConfirm(false);
    if (resendErr) {
      const f = friendlyError(resendErr.message);
      setError(f === "EMAIL_NOT_CONFIRMED" ? "Email non confirmé." : f);
      return;
    }
    setInfo("Email de confirmation renvoyé. Vérifie ta boîte de réception (et le dossier spam).");
  };

  const handleResendReset = async () => {
    if (!email) return;
    setResendingReset(true);
    setError(null);
    const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/admin/reset-password`,
    });
    setResendingReset(false);
    if (resetErr) {
      const f = friendlyError(resetErr.message);
      setError(f === "EMAIL_NOT_CONFIRMED" ? "Email non confirmé." : f);
      return;
    }
    setInfo("Nouveau lien de réinitialisation envoyé. Le précédent n'est plus valide.");
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (!email) {
      setError("Saisis ton email administrateur");
      return;
    }
    setSubmitting(true);
    const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/admin/reset-password`,
    });
    setSubmitting(false);
    if (resetErr) {
      const f = friendlyError(resetErr.message);
      setError(f === "EMAIL_NOT_CONFIRMED" ? "Email non confirmé. Confirme d'abord ton compte." : f);
      return;
    }
    setInfo(
      "Si un compte existe avec cet email, un lien de réinitialisation vient d'être envoyé. Vérifie ta boîte de réception et le dossier spam (le lien expire après 1 heure)."
    );
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F5F0E8] px-4">
      <Card className="w-full max-w-md p-6 rounded-2xl shadow-lg">
        <div className="flex items-center gap-2 mb-4">
          <div className="p-2 rounded-full bg-[#4a7fa5]/10">
            <Lock size={20} className="text-[#4a7fa5]" />
          </div>
          <div>
            <h1 className="font-bold text-[18px] text-gray-900">
              {mode === "login" ? "Connexion Admin" : "Mot de passe oublié"}
            </h1>
            <p className="text-xs text-gray-500">
              {mode === "login"
                ? "Réservé aux administrateurs BabyBooom"
                : "Recevoir un lien de réinitialisation par email"}
            </p>
          </div>
        </div>

        {user && !isAdmin && !loading && claimingAdmin && !claimDenied && (
          <div className="mb-3 p-3 rounded-lg bg-accent-gold-light border border-accent-gold/30 text-sm text-accent-gold-foreground">
            <Loader2 className="inline animate-spin mr-2" size={14} />
            Vérification des droits administrateur pour <b>{user.email}</b>...
          </div>
        )}

        {user && !isAdmin && !loading && claimDenied && (
          <div className="mb-3 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-sm text-destructive">
            Connecté en tant que <b>{user.email}</b>, mais cet email n'est pas autorisé comme administrateur.
          </div>
        )}

        {needsConfirm && mode === "login" && (
          <div className="mb-3 p-3 rounded-lg bg-orange-50 border border-orange-200 text-sm text-orange-800 space-y-2">
            <div className="flex items-start gap-2">
              <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-semibold">Email non confirmé</p>
                <p className="text-xs mt-1">
                  Le compte <b>{email}</b> existe mais l'adresse email n'a pas encore été confirmée. Clique sur le lien de confirmation reçu par email, ou renvoie-le ci-dessous.
                </p>
              </div>
            </div>
            <Button
              type="button"
              onClick={handleResendConfirm}
              disabled={resendingConfirm}
              size="sm"
              className="w-full bg-orange-600 hover:bg-orange-700 text-white"
            >
              {resendingConfirm ? <Loader2 className="animate-spin mr-2" size={14} /> : <MailCheck size={14} className="mr-2" />}
              Renvoyer l'email de confirmation
            </Button>
          </div>
        )}

        {mode === "login" ? (
          <form onSubmit={handleSubmit} className="space-y-3">
            <Input
              type="email"
              placeholder="Email administrateur"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
            <Input
              type="password"
              placeholder="Mot de passe"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
            {error && (
              <div className="text-sm text-red-600 bg-red-50 border border-red-200 p-2 rounded">
                {error}
              </div>
            )}
            <Button
              type="submit"
              disabled={submitting || !email || !password}
              className="w-full bg-[#4a7fa5] hover:bg-[#3a6a8f] text-white"
            >
              {submitting ? <Loader2 className="animate-spin mr-2" size={16} /> : null}
              Se connecter
            </Button>
            <Button type="button" variant="outline" onClick={handleGoogleLogin} disabled={submitting} className="w-full">
              {submitting ? <Loader2 className="animate-spin mr-2" size={16} /> : null}
              Se connecter avec Google
            </Button>
            <button
              type="button"
              onClick={() => { setMode("forgot"); setError(null); setInfo(null); }}
              className="w-full text-center text-xs text-[#4a7fa5] hover:underline pt-1"
            >
              Mot de passe oublié ?
            </button>
            <button
              type="button"
              onClick={() => navigate("/admin/setup")}
              className="w-full text-center text-xs text-gray-500 hover:text-[#4a7fa5] hover:underline"
            >
              L'email ne fonctionne pas ? Réinscription admin
            </button>
          </form>
        ) : (
          <form onSubmit={handleForgot} className="space-y-3">
            <Input
              type="email"
              placeholder="Email administrateur"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
            {error && (
              <div className="text-sm text-red-600 bg-red-50 border border-red-200 p-2 rounded">
                {error}
              </div>
            )}
            {info && (
              <div className="text-sm text-green-700 bg-green-50 border border-green-200 p-2 rounded">
                {info}
              </div>
            )}
            <Button
              type="submit"
              disabled={submitting || !email}
              className="w-full bg-[#4a7fa5] hover:bg-[#3a6a8f] text-white"
            >
              {submitting ? <Loader2 className="animate-spin mr-2" size={16} /> : null}
              Envoyer le lien de réinitialisation
            </Button>
            {info && (
              <Button
                type="button"
                variant="outline"
                onClick={handleResendReset}
                disabled={resendingReset || !email}
                className="w-full"
              >
                {resendingReset ? <Loader2 className="animate-spin mr-2" size={16} /> : <MailCheck size={16} className="mr-2" />}
                Renvoyer le lien de réinitialisation
              </Button>
            )}
            <button
              type="button"
              onClick={() => { setMode("login"); setError(null); setInfo(null); }}
              className="w-full text-center text-xs text-[#4a7fa5] hover:underline pt-1"
            >
              ← Retour à la connexion
            </button>
          </form>
        )}

        <button
          onClick={() => navigate("/")}
          className="mt-4 w-full text-center text-xs text-gray-500 hover:text-gray-700"
        >
          ← Retour à la boutique
        </button>
      </Card>
    </div>
  );
};

export default AdminLogin;