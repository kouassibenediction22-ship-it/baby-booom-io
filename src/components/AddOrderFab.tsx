import { MessageSquarePlus } from "lucide-react";

interface AddOrderFabProps {
  onClick: () => void;
  ariaLabel?: string;
}

/**
 * FAB noir "Nouvelle commande manuelle" — design type bulle de message + (cf. réf utilisateur).
 * Positionné juste au-dessus du BottomNav (offset 78px) à droite.
 */
const AddOrderFab = ({ onClick, ariaLabel = "Créer une nouvelle commande manuelle" }: AddOrderFabProps) => {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className="fixed right-4 z-50 w-14 h-14 rounded-2xl flex items-center justify-center shadow-xl active:scale-95 transition-transform"
      style={{
        bottom: 78,
        backgroundColor: "#1F1F1F",
        boxShadow: "0 6px 16px rgba(0,0,0,0.28)",
      }}
    >
      <MessageSquarePlus size={24} className="text-white" strokeWidth={2} />
    </button>
  );
};

export default AddOrderFab;