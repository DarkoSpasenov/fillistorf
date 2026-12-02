# PHOTO-BRIEF — Tournage et prises de vue Relief

Objectif : remplacer chaque visuel matière généré (marqué « Visuel matière graphique ») et chaque emplacement
« Photographie authentique à intégrer » par des images réelles, sans mise en scène trompeuse.
Règles : personnes photographiées uniquement avec accord écrit ; aucun visage de client ; pas de retouche
qui modifie une teinte produit ; fichiers livrés en RAW + JPEG sRGB pleine définition.

## Formats de livraison

| Usage | Ratio | Définition minimale | Emplacement dans le code |
|---|---|---|---|
| Hero accueil (fallback du WebGL) | 16:9 | 3200 × 1800 | `Home.astro` (section hero) |
| Bandeaux univers | 16:9 et 4:5 | 2400 × 1350 / 1600 × 2000 | `universes.json > texture` |
| Étapes de fabrication 01–06 | 16:9 | 2400 × 1350 | `Fabrication.astro` |
| Film de fabrication (boucle muette) | 21:9 et 9:16 | 4K, 12–20 s, sans son | `Fabrication.astro` (`fab-video`) |
| Fiches magasins | 16:10 | 2400 × 1500, 4 à 6 images par magasin | `Store.astro` (galerie) |
| Emballages produits | 4:5, fond neutre | 2000 × 2500, détouré | `products.json > image` |
| Métiers (recrutement) | 1:1 | 1600 × 1600 | `Careers.astro` |
| Actualités | 21:8 | 2400 × 900 | `news.json > texture` |

## Liste de plans

### Fabrique de Tentlingen
1. Matières premières : sacs de charges minérales, liants (gros plans, lumière rasante).
2. Pigments : poudres en coupelles, macro.
3. Formulation : laboratoire, pesée, carnet de recettes (sans données confidentielles lisibles).
4. Mélange : disperseur en action, vortex de peinture (vitesse 1/1000 et pose lente).
5. Conditionnement : remplissage des seaux FILLACRYL / FILLAQUA, étiquettes lisibles.
6. Logistique : palettes, préparation de commandes.
7. Atelier d'encadrement, coin Outlet.

### Magasins (Fribourg, Bulle, Payerne, Lausanne, Tentlingen)
- Façade avec enseigne et entrée (lumière du matin), comptoir, machine à teinter, spectrophotomètre,
  rayonnages par univers, conseiller en situation (avec accord), parking/accès.

### Univers
- Bâtiment : chantier de façade, application au rouleau d'une teinte FILLACRYL.
- Carrosserie : cabine de peinture partenaire, pistolet, voiture sans logo visible.
- Industrie : pièce métallique laquée, structure.
- Bois : application d'huile-cire Rosner sur chêne.
- Beaux-arts : rayon Royal Talens de Fribourg, tubes, pinceaux.
- Sport : traçage d'un terrain avec FILLSPORT (machine, ligne fraîche), sans logo de club ni de stade identifiable sans accord.

## Après la séance
Déposer les fichiers dans `public/media/photos/<section>/`, puis remplacer le composant `Texture` par une
balise `<picture>` (AVIF + WebP + JPEG, voir `scripts/generate-textures.mjs` pour l'encodage) et retirer la mention
« visuel graphique ». Mettre à jour `MEDIA-LICENSES.md`.
