import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

/**
 * Thin blue (#3a6a8f) progress bar at the top of the viewport that animates
 * for ~600ms on every route change. Pure CSS animation, zero deps.
 * Respects prefers-reduced-motion via the underlying keyframes.
 */
const NavigationProgress = () => {
  const location = useLocation();
  const [key, setKey] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setKey((k) => k + 1);
    setVisible(true);
    const t = window.setTimeout(() => setVisible(false), 700);
    return () => window.clearTimeout(t);
  }, [location.pathname]);

  if (!visible) return null;
  return <div key={key} className="nav-progress-bar" aria-hidden="true" />;
};

export default NavigationProgress;