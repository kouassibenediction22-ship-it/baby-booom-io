import { useNavigate, useLocation } from "react-router-dom";
import { useCallback } from "react";

export const useGoBack = () => {
  const navigate = useNavigate();
  const location = useLocation();

  return useCallback(() => {
    // If we're already on home, do nothing
    if (location.pathname === "/") return;
    
    // If there's browser history, go back
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      // Fallback to home
      navigate("/");
    }
  }, [navigate, location.pathname]);
};
