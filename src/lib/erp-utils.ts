export const formatFCFA = (amount: number): string => {
  return `F CFA ${Math.round(amount).toLocaleString('fr-FR')}`;
};

export const EXPENSE_CATEGORIES = [
  { value: 'achat_stock', label: 'Achat stock' },
  { value: 'transport', label: 'Frais de livraison' },
  { value: 'marketing', label: 'Marketing & Pub' },
  { value: 'loyer', label: 'Loyer & Charges' },
  { value: 'salaires', label: 'Salaires' },
  { value: 'emballage', label: 'Emballage' },
  { value: 'communication', label: 'Communication' },
  { value: 'divers', label: 'Divers' },
];

export const PRODUCT_UNITS = [
  { value: 'pièce', label: 'Pièce' },
  { value: 'lot', label: 'Lot' },
  { value: 'carton', label: 'Carton' },
  { value: 'pack', label: 'Pack' },
  { value: 'kg', label: 'Kilogramme' },
];

export const ACTION_TYPE_LABELS: Record<string, string> = {
  order_created: '🛒 Nouvelle commande',
  order_delivered: '✅ Commande effectuée',
  order_status_changed: '🔄 Statut modifié',
  expense_added: '💸 Dépense ajoutée',
  expense_updated: '✏️ Dépense modifiée',
  expense_deleted: '🗑️ Dépense supprimée',
  product_updated: '📦 Produit modifié',
  stock_adjusted: '📊 Stock ajusté',
};
