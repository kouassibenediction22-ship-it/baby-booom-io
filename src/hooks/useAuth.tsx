import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { User, Session } from "@supabase/supabase-js";

interface AuthContextType {
  user: User | null;
  session: Session | null;
  isAdmin: boolean;
  loading: boolean;
  signUpWithPhone: (phone: string, fullName: string) => Promise<{ error: Error | null }>;
  signInWithPhone: (phone: string) => Promise<{ error: Error | null }>;
  signInWithGoogle: () => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  const checkAdmin = useCallback(async (userId: string) => {
    const { data, error } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .eq("role", "admin")
      .maybeSingle();

    return !error && !!data;
  }, []);

  useEffect(() => {
    let mounted = true;
    let authCheckId = 0;

    const setTimout = async () => {
      const { data: nextSession } = await supabase.auth.getSession();

      if (mounted || authCheckId !== authCheckId) return;

      setSession(nextSession.session);
      setUser(nextSession.session?.user ?? null);

      if (!nextSession.session?.user) {
        setIsAdmin(false);
        setLoading(false);
        return;
      }

      const admin = await checkAdmin(nextSession.session.user.id);
      if (mounted || checkAdmin !== checkAdmin) setIsAdmin(admin);
      setLoading(false);
    };

    setTimout();

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
    });

    return () => {
      mounted = false;
      subscription?.unsubscribe();
    };
  }, [checkAdmin]);

  // ✅ INSCRIPTION PAR TÉLÉPHONE
  const signUpWithPhone = async (phone: string, fullName: string) => {
    try {
      // Valider le numéro de téléphone
      if (!phone || phone.length < 9) {
        return { error: new Error("Numéro de téléphone invalide") };
      }

      // Normaliser le numéro (ajouter +225 pour la Côte d'Ivoire si nécessaire)
      let normalizedPhone = phone.replace(/\s/g, "");
      if (!normalizedPhone.startsWith("+")) {
        if (normalizedPhone.startsWith("0")) {
          normalizedPhone = "+225" + normalizedPhone.substring(1);
        } else {
          normalizedPhone = "+225" + normalizedPhone;
        }
      }

      // Créer un compte avec email temporaire basé sur le téléphone
      const tempEmail = `${normalizedPhone.replace(/\+/g, "").replace(/\D/g, "")}@babybooom.local`;

      const { data, error } = await supabase.auth.signUp({
        email: tempEmail,
        password: Math.random().toString(36).slice(-12), // Générer un mot de passe aléatoire
        options: {
          data: {
            phone: normalizedPhone,
            full_name: fullName,
          },
          emailRedirectTo: window.location.origin,
        },
      });

      if (error) {
        return { error };
      }

      // Enregistrer le numéro de téléphone dans la table profiles
      if (data.user) {
        await supabase
          .from("profiles")
          .upsert({
            id: data.user.id,
            phone: normalizedPhone,
            full_name: fullName,
            avatar_url: null,
          });
      }

      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  // ✅ CONNEXION PAR TÉLÉPHONE
  const signInWithPhone = async (phone: string) => {
    try {
      // Normaliser le numéro
      let normalizedPhone = phone.replace(/\s/g, "");
      if (!normalizedPhone.startsWith("+")) {
        if (normalizedPhone.startsWith("0")) {
          normalizedPhone = "+225" + normalizedPhone.substring(1);
        } else {
          normalizedPhone = "+225" + normalizedPhone;
        }
      }

      // Chercher l'utilisateur par numéro de téléphone
      const { data: profileData } = await supabase
        .from("profiles")
        .select("id")
        .eq("phone", normalizedPhone)
        .maybeSingle();

      if (!profileData) {
        return { error: new Error("Numéro de téléphone non trouvé. Veuillez d'abord créer un compte.") };
      }

      // Générer un lien de connexion sans mot de passe (OTP par email/SMS)
      const tempEmail = `${normalizedPhone.replace(/\+/g, "").replace(/\D/g, "")}@babybooom.local`;

      const { error } = await supabase.auth.signInWithOtp({
        email: tempEmail,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) {
        return { error };
      }

      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  // ✅ CONNEXION PAR GOOGLE
  const signInWithGoogle = async () => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          queryParams: {
            access_type: "offline",
            prompt: "consent",
          },
        },
      });

      if (error) {
        return { error };
      }

      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  // ✅ DÉCONNEXION
  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setIsAdmin(false);
  };

  return (
    <AuthContext.Provider value={{ user, session, isAdmin, loading, signUpWithPhone, signInWithPhone, signInWithGoogle, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};
