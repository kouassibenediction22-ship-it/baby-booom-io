import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Loader2, KeyRound } from "lucide-react";

const friendlyError = (msg: string): string => {
  const m = msg.toLowerCase();
  if (m.includes("same") && m.includes("password")) {
    return "Le nouveau mot de passe doit être différent de l'ancien.";
  }
  if (m.includes("weak") || m.includes("password should")) {
    return "Mot de passe trop faible. Utilise au moins 8 caractères avec lettres et chiffres.";
  }
  if (m.includes("expired") || m.includes("invalid") || m.includes("token")) {
    return "Lien expiré ou invalide. Demande un nouveau lien depuis la page de connexion.";
  }
  if (m.includes("session")) {
    return "Session expirée. Demande un nouveau lien de réinitialisation.";
  }
  return msg;
};

const AdminResetPassword = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [ready, setReady] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    // Detect Supabase error fragments in URL hash (e.g. expired token)
    const hash = window.location.hash || "";
    if (hash.includes("error=")) {
      const params = new URLSearchParams(hash.replace(/^#/, ""));
      const errCode = params.get("error_code") || params.get("error");
      const errDesc = params.get("error_description")?.replace(/\+/g, " ");
      if (errCode === "otp_expired" || errDesc?.toLowerCase().includes("expired")) {
        setLinkError("Ce lien de réinitialisation a expiré (validité 1 heure). Demande un nouveau lien depuis la page de connexion.");
      } else if (errDesc) {
        setLinkError(friendlyError(decodeURIComponent(errDesc)));
      } else {
        setLinkError("Lien invalide. Demande un nouveau lien depuis la page de connexion.");
      }
      setChecking(false);
      return;
    }

    // Supabase processes the recovery hash automatically and emits an event
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || (session && event === "SIGNED_IN")) {
        setReady(true);
        setChecking(false);
      }
    });
    // Also check current session in case event already fired
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) setReady(true);
      // Give a short window for the event to fire if hash is being processed
      setTimeout(() => setChecking(false), 1500);
    });
    return () => subscription.unsubscribe();
  }, [location]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("Le mot de passe doit contenir au moins 8 caractères");
      return;
    }
    if (password !== confirm) {
      setError("Les mots de passe ne correspondent pas");
      return;
    }
    setSubmitting(true);
    const { error: upErr } = await supabase.auth.updateUser({ password });
    setSubmitting(false);
    if (upErr) {
      setError(friendlyError(upErr.message));
      return;
    }
    setSuccess(true);
    setTimeout(() => navigate("/admin/login", { replace: true }), 1800);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F5F0E8] px-4">
      <Card className="w-full max-w-md p-6 rounded-2xl shadow-lg">
        <div className="flex items-center gap-2 mb-4">
          <div className="p-2 rounded-full bg-[#4a7fa5]/10">
            <KeyRound size={20} className="text-[#4a7fa5]" />
          </div>
          <div>
            <h1 className="font-bold text-[18px] text-gray-900">Nouveau mot de passe</h1>
            <p className="text-xs text-gray-500">Définis un nouveau mot de passe administrateur</p>
          </div>
        </div>

        {checking && !success && (
          <div className="mb-3 p-3 rounded-lg bg-gray-50 border border-gray-200 text-sm text-gray-600 flex items-center gap-2">
            <Loader2 className="animate-spin" size={14} /> Vérification du lien…
          </div>
        )}

        {!checking && linkError && !success && (
          <div className="mb-3 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
            {linkError}
            <button
              onClick={() => navigate("/admin/login")}
              className="block mt-2 text-[#4a7fa5] hover:underline font-medium"
            >
              → Demander un nouveau lien
            </button>
          </div>
        )}

        {!checking && !ready && !linkError && !success && (
          <div className="mb-3 p-3 rounded-lg bg-yellow-50 border border-yellow-200 text-sm text-yellow-800">
            Lien de réinitialisation invalide ou expiré. Demande un nouveau lien depuis la page de connexion.
          </div>
        )}

        {success ? (
          <div className="p-3 rounded-lg bg-green-50 border border-green-200 text-sm text-green-800">
            ✅ Mot de passe mis à jour. Redirection vers la connexion...
          </div>
        ) : !linkError ? (
          <form onSubmit={handleSubmit} className="space-y-3">
            <Input
              type="password"
              placeholder="Nouveau mot de passe (min. 8 caractères)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="new-password"
              disabled={!ready}
            />
            <Input
              type="password"
              placeholder="Confirmer le mot de passe"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
              autoComplete="new-password"
              disabled={!ready}
            />
            {error && (
              <div className="text-sm text-red-600 bg-red-50 border border-red-200 p-2 rounded">
                {error}
              </div>
            )}
            <Button
              type="submit"
              disabled={submitting || !ready || !password || !confirm}
              className="w-full bg-[#4a7fa5] hover:bg-[#3a6a8f] text-white"
            >
              {submitting ? <Loader2 className="animate-spin mr-2" size={16} /> : null}
              Mettre à jour
            </Button>
          </form>
        ) : null}

        <button
          onClick={() => navigate("/admin/login")}
          className="mt-4 w-full text-center text-xs text-gray-500 hover:text-gray-700"
        >
          ← Retour à la connexion
        </button>
      </Card>
    </div>
  );
};

export default AdminResetPassword;