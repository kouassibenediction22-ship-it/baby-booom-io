import { useState } from "react";
import { lovable } from "@/integrations/lovable/index";
import { toast } from "sonner";

interface Props {
  label?: string;
  className?: string;
}

export default function GoogleAuthButton({ label = "Continuer avec Google", className = "" }: Props) {
  const [busy, setBusy] = useState(false);
  const handleClick = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: window.location.origin,
      });
      if (result.error) {
        toast.error("Connexion Google impossible. Réessayez.");
        setBusy(false);
        return;
      }
      // si redirected -> le navigateur s'en va, sinon session définie
    } catch (e) {
      toast.error("Erreur Google. Réessayez.");
      setBusy(false);
    }
  };
  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy}
      className={`w-full inline-flex items-center justify-center gap-2 rounded-full bg-white border border-border text-foreground text-[15px] font-semibold py-3 hover:bg-muted/40 disabled:opacity-60 transition ${className}`}
    >
      <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
        <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.3 29.3 35.5 24 35.5c-6.4 0-11.5-5.1-11.5-11.5S17.6 12.5 24 12.5c2.9 0 5.6 1.1 7.6 2.9l5.7-5.7C33.7 6.4 29.1 4.5 24 4.5 13.2 4.5 4.5 13.2 4.5 24S13.2 43.5 24 43.5c10.7 0 19.5-7.8 19.5-19.5 0-1.2-.1-2.3-.4-3.5z"/>
        <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.6 16 18.9 12.5 24 12.5c2.9 0 5.6 1.1 7.6 2.9l5.7-5.7C33.7 6.4 29.1 4.5 24 4.5 16.3 4.5 9.7 8.9 6.3 14.7z"/>
        <path fill="#4CAF50" d="M24 43.5c5.1 0 9.7-1.9 13.2-5.1l-6.1-5c-2 1.4-4.5 2.2-7.1 2.2-5.2 0-9.7-3.3-11.3-7.9l-6.5 5C9.6 39 16.2 43.5 24 43.5z"/>
        <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.2-4.2 5.5l6.1 5c4.3-4 7.3-9.9 7.3-17 0-1.2-.1-2.3-.5-1z"/>
      </svg>
      {busy ? "Connexion…" : label}
    </button>
  );
}
