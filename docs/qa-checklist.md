# Checklist QA — Régressions à surveiller

À exécuter avant chaque release (mobile, tablette, desktop).
Les cas marqués 🔒 sont aussi couverts par des tests automatisés.

## 1. Variantes produit (page produit)

🔒 Couvert par `src/lib/variant-display.test.ts`.

- [ ] Ouvrir un produit **avec variantes uniquement par image** → la grille de photos s'affiche.
- [ ] Ouvrir un produit **avec variantes par couleur ET image** → la grille de photos s'affiche (régression historique).
- [ ] Ouvrir un produit **avec une seule variante / une seule photo** → la photo s'affiche quand même (régression historique).
- [ ] Ouvrir un produit **avec variantes par taille/âge** → les sous-variantes apparaissent sous la photo sélectionnée.
- [ ] Vérifier sur **mobile (≤640px)**, **tablette (768–1024px)** et **desktop (≥1280px)** — la grille doit apparaître sur les trois.
- [ ] Produit **sans variantes** → aucune grille, aucun message d'erreur en console.

## 2. Onglet « Mon compte » mobile (BottomNav)

- [ ] Tap sur l'onglet **Mon compte** → le sheet s'ouvre depuis le bas, scrim transparent, BottomNav reste visible.
- [ ] Utilisateur **déconnecté** : le menu propose « Se connecter » et « Créer un compte ».
- [ ] Bouton **Se connecter** → formulaire inline (téléphone/email + mot de passe) → la connexion fonctionne.
- [ ] Bouton **Créer un compte** → formulaire inline (nom + téléphone + mot de passe) → l'inscription fonctionne et connecte l'utilisateur.
- [ ] Utilisateur **connecté** : nom affiché, accès « Mes commandes », « Favoris », bouton **Se déconnecter** présent et fonctionnel.
- [ ] Après déconnexion, le sheet revient sur la vue « menu » avec les boutons login/signup.
- [ ] Le bouton **retour** dans le sheet (← chevron) revient à la vue précédente sans fermer le sheet.
- [ ] Tester sur **iOS Safari** (avec barre d'adresse rétractée/étendue) : le bouton « Continuer » reste accessible au-dessus de la BottomNav.
- [ ] Tester sur **Android Chrome** et **desktop ≤768px** (vue mobile forcée).

## 3. Onglet « Favoris » mobile

- [ ] L'icône « Favoris » de la BottomNav ouvre la page favoris (parité avec desktop).
- [ ] Les produits favoris sont listés ; le compteur en badge correspond.
- [ ] Retirer un favori met à jour la liste sans rechargement.

## 4. Bouton retour (Header)

- [ ] Sur la page **Trousseaux** (`/trousseaux`), la flèche retour fonctionne sur mobile.
- [ ] Depuis une page produit ouverte en deep-link (sans historique), la flèche ramène à l'accueil (fallback `useGoBack`).

---

## Commande de test

```bash
bunx vitest run
```

Si un test de `variant-display` échoue, **ne pas le contourner** — c'est précisément la régression visuelle des variantes qui est en train de réapparaître.