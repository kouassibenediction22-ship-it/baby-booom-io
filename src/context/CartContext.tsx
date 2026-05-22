import React, { createContext, useContext, useState, useCallback } from "react";
import { trackAddToCart } from "@/lib/meta-pixel";
import type { Product } from "@/data/products";

export interface SelectedVariant {
  variant_id: string;
  size?: string | null;
  age?: string | null;
  color?: string | null;
  color_hex?: string | null;
  gender?: string | null;
  price_override?: number | null;
  sale_price_override?: number | null;
  image_url?: string | null;
}

export interface CartItem {
  product: Product;
  quantity: number;
  variant?: SelectedVariant;
  /** Optional bundle metadata. When present, this cart item represents
   * a "trousseau" — a single line with several sub-products inside. */
  bundle?: {
    id: string;
    name: string;
    cover_image?: string | null;
    /** Bundle's selling price (per unit) — overrides product.price for totals. */
    price: number;
    original_price?: number | null;
    sub_items: Array<{
      product_id: string;
      product_name: string;
      product_image?: string | null;
      variant_id?: string | null;
      variant_label?: string | null;
      quantity: number;
    }>;
  };
}

// Unique key for a cart item (product + variant combo, or bundle)
const cartItemKey = (productId: string, variant?: SelectedVariant, bundleId?: string) => {
  if (bundleId) return `bundle__${bundleId}`;
  return variant?.variant_id ? `${productId}__${variant.variant_id}` : productId;
};

interface CartContextType {
  items: CartItem[];
  addToCart: (product: Product, variant?: SelectedVariant, bundle?: CartItem["bundle"]) => void;
  removeFromCart: (productId: string, variantId?: string, bundleId?: string) => void;
  updateQuantity: (productId: string, quantity: number, variantId?: string, bundleId?: string) => void;
  clearCart: () => void;
  totalItems: number;
  totalPrice: number;
  totalSavings: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const getItemPrice = (item: CartItem): number => {
  // Bundle: fixed price set by admin
  if (item.bundle) return item.bundle.price;
  // Variant sale price > variant price > product sale price > product price
  if (item.variant?.sale_price_override) return item.variant.sale_price_override;
  if (item.variant?.price_override) return item.variant.price_override;
  if (item.product.sale_price) return item.product.sale_price;
  return item.product.price;
};

const getItemOriginalPrice = (item: CartItem): number => {
  if (item.bundle?.original_price) return item.bundle.original_price;
  if (item.bundle) return item.bundle.price;
  if (item.variant?.price_override) return item.variant.price_override;
  if (item.product.original_price) return item.product.original_price;
  return item.product.price;
};

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>([]);

  const addToCart = useCallback((product: Product, variant?: SelectedVariant, bundle?: CartItem["bundle"]) => {
    // Specific, throwable error reasons so callers can surface a clear message.
    if (!product || !product.id) {
      throw new Error("Produit introuvable.");
    }
    // For a bundle, validate every sub-item is present.
    if (bundle) {
      if (!bundle.sub_items || bundle.sub_items.length === 0) {
        throw new Error("Le trousseau ne contient aucun article.");
      }
    } else if (!variant && product.has_variants !== true && typeof product.stock === "number" && product.stock <= 0) {
      throw new Error(`Stock insuffisant pour ${product.name}.`);
    } else if (variant && typeof (variant as any).stock_quantity === "number" && (variant as any).stock_quantity <= 0) {
      throw new Error(`Stock insuffisant pour ${product.name}.`);
    }
    const effectivePrice = bundle?.price ?? (variant?.sale_price_override || variant?.price_override || product.sale_price || product.price);
    trackAddToCart({
      id: product.id,
      name: bundle?.name ?? product.name,
      price: effectivePrice,
      quantity: 1,
    });
    setItems((prev) => {
      const key = cartItemKey(product.id, variant, bundle?.id);
      const existing = prev.find(
        (i) => cartItemKey(i.product.id, i.variant, i.bundle?.id) === key
      );
      if (existing) {
        return prev.map((i) =>
          cartItemKey(i.product.id, i.variant, i.bundle?.id) === key
            ? { ...i, quantity: i.quantity + 1 }
            : i
        );
      }
      return [...prev, { product, quantity: 1, variant, bundle }];
    });
  }, []);

  const removeFromCart = useCallback((productId: string, variantId?: string, bundleId?: string) => {
    setItems((prev) =>
      prev.filter((i) => {
        const iKey = cartItemKey(i.product.id, i.variant, i.bundle?.id);
        const removeKey = bundleId
          ? `bundle__${bundleId}`
          : variantId
          ? `${productId}__${variantId}`
          : productId;
        return iKey !== removeKey;
      })
    );
  }, []);

  const updateQuantity = useCallback((productId: string, quantity: number, variantId?: string, bundleId?: string) => {
    if (quantity <= 0) {
      removeFromCart(productId, variantId, bundleId);
      return;
    }
    setItems((prev) =>
      prev.map((i) => {
        const iKey = cartItemKey(i.product.id, i.variant, i.bundle?.id);
        const targetKey = bundleId
          ? `bundle__${bundleId}`
          : variantId
          ? `${productId}__${variantId}`
          : productId;
        return iKey === targetKey ? { ...i, quantity } : i;
      })
    );
  }, [removeFromCart]);

  const clearCart = useCallback(() => setItems([]), []);

  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
  const totalPrice = items.reduce((sum, i) => sum + getItemPrice(i) * i.quantity, 0);
  const totalSavings = items.reduce((sum, i) => {
    const orig = getItemOriginalPrice(i);
    const sale = getItemPrice(i);
    return sum + (orig > sale ? (orig - sale) * i.quantity : 0);
  }, 0);

  return (
    <CartContext.Provider
      value={{ items, addToCart, removeFromCart, updateQuantity, clearCart, totalItems, totalPrice, totalSavings }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) {
    // During HMR / hot-reload the provider tree can momentarily unmount.
    // Return a no-op fallback so the app doesn't crash with a blank screen.
    return {
      items: [] as CartItem[],
      addToCart: () => {},
      removeFromCart: () => {},
      updateQuantity: () => {},
      clearCart: () => {},
      totalItems: 0,
      totalPrice: 0,
      totalSavings: 0,
    } as CartContextType;
  }
  return ctx;
};

export { getItemPrice, getItemOriginalPrice };
