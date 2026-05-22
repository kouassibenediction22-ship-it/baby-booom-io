import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

export default function AuthCallback() {
  const navigate = useNavigate();

  useEffect(() => {
    // Récupérer la session après redirection OAuth
    const handleCallback = async () => {
      try {
        const { data, error } = await supabase.auth.getSession();

        if (error) {
          console.error("Auth error:", error);
          navigate("/");
          return;
        }

        if (data.session) {
          console.log("Session établie:", data.session.user.email);
          // Rediriger vers le tableau de bord ou la page d'accueil
          navigate("/");
        } else {
          navigate("/");
        }
      } catch (error) {
        console.error("Callback error:", error);
        navigate("/");
      }
    };

    handleCallback();
  }, [navigate]);

  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh" }}>
      <div>Redirection en cours...</div>
    </div>
  );
}