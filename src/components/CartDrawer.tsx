import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Minus, Plus, Trash2, X, ShoppingCart, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useCart } from "@/context/CartContext";
import { formatPrice } from "@/hooks/useProducts";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import VariantBadges from "@/components/VariantBadges";
import DeliveryOptionsSheet from "@/components/DeliveryOptionsSheet";

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
}

const CartDrawer = ({ open, onClose }: CartDrawerProps) => {
  const navigate = useNavigate();
  const { items, updateQuantity, removeFromCart, totalPrice } = useCart();
  const [deliveryOpen, setDeliveryOpen] = useState(false);
  const [opening, setOpening] = useState(false);

  return (
    <>
    <Sheet open={open} onOpenChange={(v) => !v && onClose()}>
      <SheetContent side="right" className="w-[420px] p-0 flex flex-col">
        <SheetHeader className="px-5 py-4 border-b border-border">
          <SheetTitle className="flex items-center gap-2 text-foreground">
            <ShoppingCart size={20} />
            Mon Panier ({items.length})
          </SheetTitle>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
          {items.length === 0 ? (
            <div className="text-center py-16">
              <ShoppingCart size={32} className="mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground text-sm">Le panier est vide</p>
              <button
                onClick={() => { onClose(); navigate("/"); }}
                className="mt-4 bg-primary text-primary-foreground rounded-full px-6 py-2 text-sm font-semibold"
              >
                Découvrir nos produits
              </button>
            </div>
          ) : (
            items.map((item) => {
              const isBundle = !!item.bundle;
              const displayPrice = isBundle ? item.bundle!.price : item.product.price;
              const cover = isBundle
                ? item.bundle!.cover_image || item.bundle!.sub_items[0]?.product_image || ""
                : item.variant?.image_url || (item.product as any).images?.[0] || (item.product as any).image || "";
              return (
                <div
                  key={`${item.product.id}-${item.variant?.variant_id || ''}-${item.bundle?.id || ''}`}
                  className="bg-card rounded-xl p-3 shadow-card"
                >
                  <div className="flex gap-3">
                    <img
                      src={cover}
                      alt={isBundle ? item.bundle!.name : item.product.name}
                      className="w-16 h-16 rounded-lg object-cover shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-semibold text-foreground line-clamp-2">
                        {isBundle ? `🎁 ${item.bundle!.name}` : item.product.name}
                      </h3>
                      {!isBundle && <VariantBadges variant={item.variant} className="mt-1" />}
                      <p className="text-primary-dark font-bold text-sm tabular-nums mt-1">{formatPrice(displayPrice)}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <button
                          onClick={() => updateQuantity(item.product.id, item.quantity - 1, item.variant?.variant_id, item.bundle?.id)}
                          className="bg-secondary rounded-full w-6 h-6 flex items-center justify-center"
                        >
                          <Minus size={12} />
                        </button>
                        <span className="text-sm font-bold tabular-nums w-6 text-center">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.product.id, item.quantity + 1, item.variant?.variant_id, item.bundle?.id)}
                          className="bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center"
                        >
                          <Plus size={12} />
                        </button>
                        <button onClick={() => removeFromCart(item.product.id, item.variant?.variant_id, item.bundle?.id)} className="ml-auto text-destructive">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                  {isBundle && item.bundle!.sub_items.length > 0 && (
                    <ul className="mt-2 pt-2 border-t border-border space-y-1">
                      {item.bundle!.sub_items.map((s, i) => (
                        <li key={i} className="flex items-center gap-2 text-xs text-muted-foreground">
                          {s.product_image && (
                            <img src={s.product_image} alt="" className="w-6 h-6 rounded object-cover shrink-0" />
                          )}
                          <span className="flex-1 truncate">
                            {s.product_name}
                            {s.variant_label ? ` (${s.variant_label})` : ""}
                          </span>
                          <span className="tabular-nums">×{s.quantity}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-border p-5 space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Sous-total</span>
              <span className="font-bold tabular-nums">{formatPrice(totalPrice)}</span>
            </div>
            <button
              disabled={opening}
              onClick={() => {
                if (opening) return;
                setOpening(true);
                toast.loading("Ouverture des options de livraison…", { id: "open-delivery" });
                onClose();
                setTimeout(() => {
                  setDeliveryOpen(true);
                  toast.dismiss("open-delivery");
                  setOpening(false);
                }, 250);
              }}
              className="w-full rounded-full py-3 font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-70"
              style={{ backgroundColor: "#FFD700", color: "#333" }}
            >
              {opening && <Loader2 size={16} className="animate-spin" />}
              {opening ? "Chargement…" : "Passer commande"}
            </button>
          </div>
        )}
      </SheetContent>
    </Sheet>
    <DeliveryOptionsSheet
      open={deliveryOpen}
      onClose={() => setDeliveryOpen(false)}
      hideKeys={["recuperation"]}
    />
    </>
  );
};

export default CartDrawer;
