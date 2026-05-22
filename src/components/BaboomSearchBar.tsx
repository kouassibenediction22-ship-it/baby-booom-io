import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { Search } from "lucide-react";

export interface BaboomSearchBarProps {
  value: string;
  onChange: (v: string) => void;
  /** Déclenché par Enter ou clic sur le bouton jaune. Reçoit la valeur trim. */
  onSubmit?: (q: string) => void;
  placeholder?: string;
  /** Donne le focus clavier dès l'ouverture (default: false). */
  autoFocus?: boolean;
  ariaLabel?: string;
  className?: string;
}

/**
 * Barre de recherche réutilisable avec EXACTEMENT le même style + comportement
 * que la barre du header de la page d'accueil :
 * - pilule blanche h-[42px] rounded-lg
 * - bouton jaune #FFD700 avec icône Search noire à droite
 * - typo Amazon Ember 16px
 * - Entrée déclenche onSubmit, blur du clavier mobile
 * - enterKeyHint="search" + inputMode="search"
 */
const BaboomSearchBar = forwardRef<HTMLInputElement, BaboomSearchBarProps>(
  (
    {
      value,
      onChange,
      onSubmit,
      placeholder = "Rechercher sur Baby Booom",
      autoFocus = false,
      ariaLabel,
      className = "",
    },
    ref,
  ) => {
    const inputRef = useRef<HTMLInputElement>(null);
    useImperativeHandle(ref, () => inputRef.current as HTMLInputElement, []);

    useEffect(() => {
      if (!autoFocus) return;
      const t = window.setTimeout(() => {
        inputRef.current?.focus({ preventScroll: true });
      }, 80);
      return () => window.clearTimeout(t);
    }, [autoFocus]);

    const submit = () => {
      const q = value.trim();
      if (q !== value) onChange(q);
      onSubmit?.(q);
      inputRef.current?.blur();
    };

    return (
      <div
        className={`relative flex items-center w-full bg-white rounded-lg h-[42px] ${className}`}
      >
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              submit();
            }
          }}
          placeholder={placeholder}
          aria-label={ariaLabel ?? placeholder}
          enterKeyHint="search"
          inputMode="search"
          className="flex-1 text-[16px] text-foreground placeholder:text-muted-foreground outline-none bg-transparent px-4 h-full min-w-0"
          style={{ fontFamily: "'Amazon Ember', Arial, sans-serif" }}
        />
        <button
          type="button"
          onClick={submit}
          className="h-full w-[48px] flex items-center justify-center shrink-0 rounded-r-lg"
          style={{ backgroundColor: "#FFD700" }}
          aria-label="Rechercher"
        >
          <Search size={22} className="text-black" strokeWidth={2.5} />
        </button>
      </div>
    );
  },
);
BaboomSearchBar.displayName = "BaboomSearchBar";

export default BaboomSearchBar;
