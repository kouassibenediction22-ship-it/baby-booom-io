import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Loader2, ShieldCheck, Eye, EyeOff, MailCheck } from "lucide-react";

const ADMIN_EMAIL = "kouassibenediction22@gmail.com";

const friendlyError = (message: string) => {
  const msg = message.toLowerCase();
  if (msg.includes("email logins are disabled") || msg.includes("email signups are disabled") || msg.includes("email_provider_disabled")) {
    return "La connexion email est désactivée côté backend. Utilise Google avec l'email administrateur autorisé.";
  }
  if (msg.includes("invalid login credentials")) return "Email ou mot de passe incorrect.";
  if (msg.includes("email not confirmed")) return "Email non confirmé. Renvoie le lien puis confirme le compte.";
  if (msg.includes("already registered") || msg.includes("already exists")) return "Ce compte existe déjà. Essaie plutôt Connexion admin.";
  if (msg.includes("rate limit") || msg.includes("too many")) return "Trop de tentatives. Patiente quelques minutes.";
  return message;
};

const PasswordField = ({
  value,
  onChange,
  placeholder,
  autoComplete,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  autoComplete: string;
}) => {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input
        type={show ? "text" : "password"}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required
        autoComplete={autoComplete}
        className="pr-10"
      />
      <button
        type="button"
        onClick={() => setShow((current) => !current)}
        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground"
        aria-label={show ? "Masquer" : "Afficher"}
        tabIndex={-1}
      >
        {show ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );
};

const AdminSetup = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState(ADMIN_EMAIL);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState<"login" | "signup" | "resend" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const normalizedEmail = email.trim().toLowerCase();

  const claimAdminAndRedirect = async () => {
    const { data, error: claimError } = await (supabase as any).rpc("claim_admin_access");
    if (claimError || data !== true) {
      throw new Error("Cet email n'est pas autorisé à devenir administrateur.");
    }
    navigate("/admin", { replace: true });
  };

  const validate = () => {
    setError(null);
    setInfo(null);
    if (normalizedEmail !== ADMIN_EMAIL) {
      setError("Utilise l'email administrateur autorisé.");
      return false;
    }
    if (password.length < 8) {
      setError("Le mot de passe doit contenir au moins 8 caractères.");
      return false;
    }
    if (password !== confirm) {
      setError("Les mots de passe ne correspondent pas.");
      return false;
    }
    return true;
  };

  const handleLogin = async () => {
    if (!validate()) return;
    setSubmitting("login");
    const { error: signError } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });
    if (signError) {
      setSubmitting(null);
      setError(friendlyError(signError.message));
      return;
    }
    try {
      await claimAdminAndRedirect();
    } catch (err) {
      setSubmitting(null);
      setError((err as Error).message);
    }
  };

  const handleSignup = async () => {
    if (!validate()) return;
    setSubmitting("signup");
    const { data, error: signupError } = await supabase.auth.signUp({
      email: normalizedEmail,
      password,
      options: {
        data: { full_name: "Administrateur BabyBooom" },
        emailRedirectTo: `${window.location.origin}/admin/setup`,
      },
    });
    if (signupError) {
      setSubmitting(null);
      setError(friendlyError(signupError.message));
      return;
    }
    if (!data.session) {
      setSubmitting(null);
      setInfo("Inscription lancée. Confirme l'email reçu, puis reviens ici et clique sur Connexion admin.");
      return;
    }
    try {
      await claimAdminAndRedirect();
    } catch (err) {
      setSubmitting(null);
      setError((err as Error).message);
    }
  };

  const handleResend = async () => {
    if (normalizedEmail !== ADMIN_EMAIL) {
      setError("Utilise l'email administrateur autorisé.");
      return;
    }
    setSubmitting("resend");
    setError(null);
    setInfo(null);
    const { error: resendError } = await supabase.auth.resend({
      type: "signup",
      email: normalizedEmail,
      options: { emailRedirectTo: `${window.location.origin}/admin/setup` },
    });
    setSubmitting(null);
    if (resendError) {
      setError(friendlyError(resendError.message));
      return;
    }
    setInfo("Lien de confirmation renvoyé. Ouvre l'email, puis reviens ici pour te connecter.");
  };

  const handleGoogleLogin = async () => {
    setSubmitting("login");
    setError(null);
    setInfo(null);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: `${window.location.origin}/admin/login`,
    });
    setSubmitting(null);
    if (result.error) setError(friendlyError(result.error.message));
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <Card className="w-full max-w-md p-6 rounded-2xl shadow-lg">
        <div className="flex items-center gap-2 mb-4">
          <div className="p-2 rounded-full bg-primary/10">
            <ShieldCheck size={20} className="text-primary" />
          </div>
          <div>
            <h1 className="font-bold text-[18px] text-foreground">Accès administrateur</h1>
            <p className="text-xs text-muted-foreground">Réinscription ou connexion sans Edge Function.</p>
          </div>
        </div>

        <p className="text-xs text-muted-foreground mb-3">
          Utilise l'email administrateur autorisé, choisis un mot de passe, puis clique sur
          <b> Réinscription admin</b> ou <b>Connexion admin</b>.
        </p>

        <form onSubmit={(event) => event.preventDefault()} className="space-y-3">
          <Input
            type="email"
            placeholder="Email administrateur"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            autoComplete="email"
          />
          <PasswordField
            value={password}
            onChange={setPassword}
            placeholder="Mot de passe (min. 8)"
            autoComplete="new-password"
          />
          <PasswordField
            value={confirm}
            onChange={setConfirm}
            placeholder="Confirmer le mot de passe"
            autoComplete="new-password"
          />

          {error && <div className="text-sm text-destructive bg-destructive/10 border border-destructive/20 p-2 rounded">{error}</div>}
          {info && <div className="text-sm text-primary bg-primary/10 border border-primary/20 p-2 rounded">{info}</div>}

          <Button type="button" onClick={handleSignup} disabled={!!submitting} className="w-full">
            {submitting === "signup" ? <Loader2 className="animate-spin mr-2" size={16} /> : null}
            Réinscription admin
          </Button>
          <Button type="button" variant="outline" onClick={handleLogin} disabled={!!submitting} className="w-full">
            {submitting === "login" ? <Loader2 className="animate-spin mr-2" size={16} /> : null}
            Connexion admin
          </Button>
          <Button type="button" variant="secondary" onClick={handleGoogleLogin} disabled={!!submitting} className="w-full">
            {submitting === "login" ? <Loader2 className="animate-spin mr-2" size={16} /> : null}
            Connexion Google admin
          </Button>
          <Button type="button" variant="ghost" onClick={handleResend} disabled={!!submitting || !email} className="w-full">
            {submitting === "resend" ? <Loader2 className="animate-spin mr-2" size={16} /> : <MailCheck size={16} className="mr-2" />}
            Renvoyer le lien de confirmation
          </Button>
        </form>

        <button
          type="button"
          onClick={() => navigate("/admin/login")}
          className="mt-4 w-full text-center text-xs text-muted-foreground hover:text-foreground"
        >
          ← Retour à la connexion
        </button>
      </Card>
    </div>
  );
};

export default AdminSetup;