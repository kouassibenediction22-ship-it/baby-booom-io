# Plan d'implémentation

Demande large touchant plusieurs zones. Je propose ce découpage avant de coder.

## 1. Page produit (mobile / tablette / desktop)

- **Desktop — chevron "voir plus" sur les variantes** : ajouter un bouton chevron à la fin de la grille de variantes quand il y a plus d'éléments visibles que la rangée affichée. Au clic, déplie la suite.
- **Supprimer les étiquettes ("Vente flash", etc.)** dans la zone entre titre et description (sur les 3 formats).
- **Supprimer le bouton "Acheter"** : un seul CTA principal renommé **"Commander"** (ancien "Ajouter au panier"). Conserver le même comportement (ouvre le panier / checkout).
- **Compteur d'articles** : afficher un badge "X commandes" / "X articles" sur le bouton Commander.

## 2. Bottom nav (mobile)

Ordre des onglets : **Accueil · Explorer · [Total panier] · Commander · Profil**.

- Nouvel onglet entre "Explorer" et "Commander" qui affiche dynamiquement le **total en FCFA** des articles du panier (lecture `useCart().totalPrice`).
- Onglet "Commander" : nouveau libellé + badge nombre d'articles.

## 3. Bandeau "Livraison" au-dessus du bottom nav (page produit)

Mini-carte rouge style fichier 2 (encart `-2000 CFA` / code promo) :

- Si le produit a le tag **livraison_gratuite** → titre **"Livraison gratuite"** + sous-titre **"Abidjan, Bassam, Bingerville"**.
- Sinon → **"Livraison à vos frais"** + sous-titre court.
- Encart dismissible (croix), positionné au-dessus du bottom nav uniquement sur la page produit.

## 4. Logique panier — livraison gratuite

- Au moment où l'utilisateur choisit sa zone (`CartDeliveryZoneSelector`) :
  - Si **tous** les produits du panier ont le tag livraison_gratuite **ET** zone ∈ { Abidjan, Grand-Bassam, Bingerville } → frais de livraison = 0 + message vert "Livraison gratuite appliquée".
  - Sinon → frais normaux.
- Indicateur visuel clair dans le drawer panier.

## 5. Étiquette "Livraison gratuite" sur les cartes produit

- Badge jaune (fond) / texte noir, même forme que le badge rouge fichier 3.
- Position : **sous le prix** sur la carte produit.
- Icône camion de livraison à gauche du texte.
- Affiché uniquement pour les produits taggés livraison_gratuite dans le tableau de bord admin (réutilise le système de tags existant `product_tags`).

## Détails techniques

- **Fichiers touchés** :
  - `src/pages/ProductPage.tsx` — chevron variantes, suppression badges, CTA unique "Commander", bandeau livraison
  - `src/components/BottomNav.tsx` — nouvel onglet total panier + renommage Commander + badge count
  - `src/components/ProductCard.tsx` — badge jaune livraison gratuite avec icône camion
  - `src/components/CartDeliveryZoneSelector.tsx` + `src/utils/deliveryFees.ts` — logique gratuité conditionnelle
  - `src/components/CartDrawer.tsx` / `CheckoutDrawer.tsx` — affichage "Livraison gratuite appliquée"
- **Données** : utilise le tag existant (slug `livraison-gratuite` ou similaire) déjà géré via `AdminProductTags`. Vérifier le nom exact du tag avant de hardcoder.
- **Zones gratuites** : constante partagée `FREE_DELIVERY_ZONES = ["abidjan", "grand-bassam", "bingerville"]` (normalisation casse/accents).

## Questions avant de coder

1. **Tag livraison gratuite** : faut-il créer un nouveau tag dédié (slug `livraison-gratuite`) ou réutiliser un tag existant que vous avez déjà créé dans l'admin ? Si existant, quel est son nom exact ?
2. **Onglet "total panier"** dans le bottom nav : doit-il être cliquable (ouvre le panier) ou purement informatif ?
3. **Encart livraison sur page produit** : doit-il être dismissible (croix comme dans le fichier 2) ou toujours visible ?

Je commence dès que vous validez ces 3 points.