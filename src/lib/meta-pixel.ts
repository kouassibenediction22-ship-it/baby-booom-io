/**
 * Meta Pixel event helpers.
 * fbq is loaded globally via the script in index.html.
 */

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
  }
}

const fbq = (...args: unknown[]) => {
  if (typeof window !== "undefined" && window.fbq) {
    window.fbq(...args);
  }
};

/** Fired when a user views a product page */
export const trackViewContent = (product: {
  id: string;
  name: string;
  price: number;
  category?: string;
}) => {
  fbq("track", "ViewContent", {
    content_ids: [product.id],
    content_name: product.name,
    content_type: "product",
    value: product.price,
    currency: "XOF",
    content_category: product.category || "",
  });
};

/** Fired when a user adds an item to cart */
export const trackAddToCart = (product: {
  id: string;
  name: string;
  price: number;
  quantity?: number;
}) => {
  fbq("track", "AddToCart", {
    content_ids: [product.id],
    content_name: product.name,
    content_type: "product",
    value: product.price * (product.quantity || 1),
    currency: "XOF",
    num_items: product.quantity || 1,
  });
};

/** Fired when a user starts checkout */
export const trackInitiateCheckout = (params: {
  value: number;
  numItems: number;
  contentIds: string[];
}) => {
  fbq("track", "InitiateCheckout", {
    content_ids: params.contentIds,
    content_type: "product",
    value: params.value,
    currency: "XOF",
    num_items: params.numItems,
  });
};

/** Fired when an order is placed */
export const trackPurchase = (params: {
  value: number;
  contentIds: string[];
  numItems: number;
  orderId?: string;
}) => {
  fbq("track", "Purchase", {
    content_ids: params.contentIds,
    content_type: "product",
    value: params.value,
    currency: "XOF",
    num_items: params.numItems,
    order_id: params.orderId,
  });
};

/** Fired when a user searches for products */
export const trackSearch = (searchString: string) => {
  fbq("track", "Search", {
    search_string: searchString,
    content_type: "product",
  });
};

/** Fired when a user completes registration */
export const trackCompleteRegistration = () => {
  fbq("track", "CompleteRegistration", {
    status: true,
  });
};

/** Fired when a user clicks the WhatsApp contact button */
export const trackContact = () => {
  fbq("track", "Contact");
};

/** Fired when a user engages with the birth list */
export const trackLead = (contentName?: string) => {
  fbq("track", "Lead", {
    content_name: contentName || "Liste de naissance",
    content_category: "birth_list",
  });
};
