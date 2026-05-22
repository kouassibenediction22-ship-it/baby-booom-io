// src/lib/auth-routes.ts
// Ce fichier gère les routes d'authentification OAuth de Supabase

import { supabase } from "@/integrations/supabase/client";

export const handleGoogleSignIn = async () => {
  try {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        // ✅ Redirection CORRECTE après succès
        redirectTo: `${window.location.origin}/auth/callback`,
        queryParams: {
          access_type: "offline",
          prompt: "consent",
        },
      },
    });

    if (error) {
      console.error("Google sign-in error:", error);
      throw error;
    }
  } catch (error) {
    console.error("Sign-in failed:", error);
    throw error;
  }
};

export const handlePhoneSignUp = async (phone: string, fullName: string) => {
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

    const tempEmail = `${normalizedPhone.replace(/\+/g, "").replace(/\D/g, "")}@babybooom.local`;

    const { data, error } = await supabase.auth.signUp({
      email: tempEmail,
      password: Math.random().toString(36).slice(-12),
      options: {
        data: {
          phone: normalizedPhone,
          full_name: fullName,
        },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) {
      console.error("Sign-up error:", error);
      throw error;
    }

    // Enregistrer le profil
    if (data.user) {
      const { error: profileError } = await supabase
        .from("profiles")
        .upsert({
          id: data.user.id,
          phone: normalizedPhone,
          full_name: fullName,
          avatar_url: null,
        });

      if (profileError) {
        console.error("Profile creation error:", profileError);
      }
    }

    return { data, error: null };
  } catch (error) {
    return { data: null, error };
  }
};

export const handlePhoneSignIn = async (phone: string) => {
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

    const tempEmail = `${normalizedPhone.replace(/\+/g, "").replace(/\D/g, "")}@babybooom.local`;

    const { error } = await supabase.auth.signInWithOtp({
      email: tempEmail,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) {
      console.error("Phone sign-in error:", error);
      throw error;
    }

    return { error: null };
  } catch (error) {
    return { error };
  }
};