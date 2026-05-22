import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";

/**
 * Dissuasion anti-capture/copie pour les utilisateurs NON connectés.
 * Désactive : menu contextuel, sélection de texte, drag d'images, copie clavier.
 * Note : il est techniquement impossible de bloquer 100 % les captures d'écran
 * côté web — ceci décourage simplement les utilisateurs occasionnels.
 */
const GuestContentProtection = () => {
  const { user } = useAuth();
  const isGuest = !user;

  useEffect(() => {
    if (!isGuest) return;

    const block = (e: Event) => {
      const target = e.target as HTMLElement | null;
      // Laisse passer les champs de saisie
      if (target?.closest("input, textarea, [contenteditable='true']")) return;
      e.preventDefault();
    };

    const blockKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, [contenteditable='true']")) return;
      const k = e.key.toLowerCase();
      // Ctrl/Cmd + C / X / S / U / P / A
      if ((e.ctrlKey || e.metaKey) && ["c", "x", "s", "u", "p", "a"].includes(k)) {
        e.preventDefault();
      }
    };

    document.addEventListener("contextmenu", block);
    document.addEventListener("copy", block);
    document.addEventListener("cut", block);
    document.addEventListener("dragstart", block);
    document.addEventListener("selectstart", block);
    document.addEventListener("keydown", blockKey);

    // Style anti-sélection global pour les invités
    const styleId = "bb-guest-protection-style";
    let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = styleId;
      styleEl.textContent = `
        body.bb-guest * {
          -webkit-user-select: none !important;
          -moz-user-select: none !important;
          user-select: none !important;
          -webkit-touch-callout: none !important;
        }
        body.bb-guest input,
        body.bb-guest textarea,
        body.bb-guest [contenteditable="true"] {
          -webkit-user-select: text !important;
          -moz-user-select: text !important;
          user-select: text !important;
        }
        body.bb-guest img { -webkit-user-drag: none !important; pointer-events: auto; }
      `;
      document.head.appendChild(styleEl);
    }
    document.body.classList.add("bb-guest");

    return () => {
      document.removeEventListener("contextmenu", block);
      document.removeEventListener("copy", block);
      document.removeEventListener("cut", block);
      document.removeEventListener("dragstart", block);
      document.removeEventListener("selectstart", block);
      document.removeEventListener("keydown", blockKey);
      document.body.classList.remove("bb-guest");
    };
  }, [isGuest]);

  return null;
};

export default GuestContentProtection;