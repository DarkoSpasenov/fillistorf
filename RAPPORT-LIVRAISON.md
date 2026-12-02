# Rapport de livraison — Fillistorf « La couleur. Sans limites. »

Relief · 2 décembre 2026 · version 1.0 (démonstration, non indexée)

## Livrables
| Élément | Contenu |
|---|---|
| `fillistorf-source/` | Code source Astro complet, données, scripts, tests, documentation (sans `node_modules/` ni `dist/`) |
| `fillistorf-production/` | Site compilé prêt pour Infomaniak (98 pages + 404, `.htaccess`, `api/` PHP), **noindex**, URL canoniques sur www.fillistorf.ch |
| `fillistorf-production.zip` | Même contenu, à décompresser à la racine du site |
| Documentation | README, DEPLOY-INFOMANIAK, MAINTENANCE, CLIENT-VALIDATION, CONTENT-SOURCES, PHOTO-BRIEF, MEDIA-LICENSES, TEST-REPORT |

## Fonctionnalités réalisées
- **Accueil** : 12 sections. Hero WebGL2 « peinture liquide » (titre et boutons affichés immédiatement, réaction au curseur,
  évolution au défilement, pause, repli statique, mouvement réduit), entreprise, 6 univers (mise en page alternée),
  démonstration Color Lab, produits, fabrication suisse, services, FILLSPORT (lignes tracées au défilement), carte des
  implantations, actualités, contact.
- **Navigation** : logo officiel, méga-menu éditorial, menu mobile plein écran, recherche instantanée (index local),
  sélection persistante, bascule FR/DE vers la page équivalente, en-tête qui se masque au défilement.
- **6 univers**, chacun avec son outil : mur/façade (lumière conservée), configurateur carrosserie 3D (rotation,
  couleur, 4 finitions, comparaison A|B), finitions métal, comparateur bois avant/après, atelier de pigments,
  terrain FILLSPORT ; interlocuteurs et documents par univers.
- **Color Lab** : nuancier illustratif, HEX, sélecteur libre, 5 surfaces, finitions, palette de 8 teintes sauvegardée
  localement, comparaison A/B, copie HEX/RGB/palette, extraction de couleurs d'une photo 100 % locale, envoi de la
  palette au formulaire ; avertissement obligatoire et mention « pas de RAL/NCS ».
- **Catalogue** : 18 produits (16 Fillistorf + Mipa CC9 + Rosner), recherche, filtres univers/fabricant/support/usage
  (dans l'URL), fiches produit avec données publiées uniquement, produits associés, demande d'information,
  marques distribuées par secteur (sans logos).
- **Fabrication**, **Services** (6), **Magasins** (carte schématique + liste + 5 fiches : horaires été/hiver,
  appel, itinéraires, contact, services, marques, interlocuteurs, fermetures), **Journal** (8 articles réécrits,
  dates d'origine, filtre), **Recrutement** (aucune offre non validée, métiers, candidature PDF),
  **Contact** intelligent (7 types, domaine, magasin, interlocuteur et produit pré-remplis, sélection jointe),
  mentions légales, confidentialité, 404 bilingue.
- **Back-end PHP** sans base de données : validation serveur, CSRF par origine, pot de miel, délai, limitation de débit,
  SMTP sécurisé, stockage des CV hors public, journal sans données personnelles, mode démonstration explicite.
- **SEO** : titres et descriptions uniques, canonical, hreflang, Open Graph, sitemap, robots, fil d'Ariane, données
  structurées Organization, Store/LocalBusiness, Product (sans prix ni note), NewsArticle, BreadcrumbList ;
  redirections 301 des 22 anciennes URL connues, 410 pour les adresses WordPress.

## Résultats mesurés (détails dans TEST-REPORT.md)
- 99 URL : statut 200, 0 erreur JavaScript, 0 lien interne cassé, 0 débordement horizontal sur 11 tailles d'écran.
- axe-core WCAG 2.2 AA sur 20 pages : 0 violation (hors un texte en contour non évaluable, vérifié visuellement).
- Laboratoire mobile (CPU 4×, réseau 9 Mbit/s) : LCP 0,64–0,99 s, CLS 0, clic → rendu ≤ 195 ms.
- Formulaires : 13 scénarios serveur vérifiés, dont envoi SMTP réel vers un serveur de test et échec SMTP.

## Configurations à fournir
1. `fillistorf-config/config.php` hors du dossier public (modèle : `config/config.sample.php`) : adresse d'envoi et mot de
   passe SMTP Infomaniak, destinataires par magasin, dossier de données, secret.
2. Version PHP ≥ 8.2, `upload_max_filesize` ≥ 8M.
3. Certificat Let's Encrypt.
4. Après validation : `npm run build:production` pour rendre le site indexable.

## Éléments manquants (dépendent de Fillistorf ou d'un tournage)
- Validation des 33 points de CLIENT-VALIDATION.md (dont 8 bloquants : raison sociale, IDE, code postal de Bulle,
  horaire de Fribourg, publication des interlocuteurs, FILLACRYL/FILLAQUA OPTIMA, dilution FILLSPORT CLASSIC,
  statut de l'offre d'emploi).
- Photographies réelles (PHOTO-BRIEF.md) et film de fabrication : emplacements prêts et étiquetés.
- Photos d'emballages officielles : script d'import prêt, en attente de l'accord sur les droits.
- Fiches techniques et FDS en PDF.
- Relecture juridique des mentions légales et de la déclaration de confidentialité ; relecture native des textes allemands.

## Limites connues
- Rendu des teintes : simulation sRGB indicative, non colorimétrique (affichée comme telle partout).
- Le véhicule 3D est générique et stylisé (aucun modèle de marque) ; sur les appareils sans WebGL, un aperçu 2D le remplace.
- La carte est schématique (aucun fond cartographique tiers, par choix de confidentialité).
- Aucun statut « ouvert maintenant » tant que les dates de saison et les jours fériés ne sont pas fournis.
- Les offres d'emploi ne sont pas encore modélisées (structure décrite dans MAINTENANCE.md).
- **L'ancien site fillistorf.ch présente des signes de compromission (spam injecté)** : la refonte ne corrige pas l'ancien
  hébergement ; un nettoyage ou une fermeture de l'ancien WordPress est nécessaire (README, section Sécurité).
- Rien n'a été publié, aucun domaine ni DNS n'a été modifié.
