import type { SelectedVariant } from "@/context/CartContext";

interface Props {
  variant?: SelectedVariant;
  size?: "sm" | "md";
  className?: string;
}

/**
 * Affichage unifié des badges de variante (couleur + taille + sexe).
 * Utilisé dans le panier (drawer + page), la sélection de réservation,
 * et les fiches Livraison / Expédition.
 */
const VariantBadges = ({ variant, size = "sm", className }: Props) => {
  if (!variant) return null;
  if (!variant.color && !variant.size && !variant.gender) return null;

  const textCls = size === "md" ? "text-[12.5px]" : "text-[11.5px]";
  const padCls = size === "md" ? "px-2.5 py-0.5" : "px-2 py-0.5";
  const dotCls = size === "md" ? "w-3 h-3" : "w-2.5 h-2.5";

  return (
    <div className={`flex items-center gap-1.5 flex-wrap ${className ?? ""}`}>
      {variant.color && (
        <span
          className={`inline-flex items-center gap-1 ${textCls} text-gray-600 bg-gray-100 rounded-full ${padCls}`}
        >
          <span className="text-gray-500">Couleur :</span>
          {variant.color_hex && (
            <span
              className={`${dotCls} rounded-full border border-gray-300`}
              style={{ backgroundColor: variant.color_hex }}
            />
          )}
          {variant.color}
        </span>
      )}
      {variant.size && (
        <span
          className={`${textCls} text-gray-600 bg-gray-100 rounded-full ${padCls}`}
        >
          Taille : {variant.size}
        </span>
      )}
      {variant.gender && (
        <span
          className={`${textCls} text-gray-600 bg-gray-100 rounded-full ${padCls}`}
        >
          Sexe : {variant.gender}
        </span>
      )}
    </div>
  );
};

export default VariantBadges;