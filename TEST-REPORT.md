# TEST-REPORT — Recette technique

Date : 2 décembre 2026. Environnement : conteneur Linux, Chromium (Playwright) headless, `astro preview`
(serveur statique) et `php -S` (PHP 8.3) pour les formulaires. **Pas encore testé sur le serveur Infomaniak réel**
ni sur des appareils physiques : ces contrôles restent à faire (DEPLOY-INFOMANIAK.md, étape 12).

## 1. Recette automatisée — `tests/run-tests.mjs`
| Contrôle | Périmètre | Résultat |
|---|---|---|
| Statut HTTP 200 | 98 URL du sitemap + 404 | ✅ toutes |
| Erreurs JavaScript, erreurs console, requêtes en échec (≥ 400) | toutes les pages | ✅ aucune |
| Balises SEO : description, canonical, 3 hreflang (fr-CH, de-CH, x-default), un seul `h1`, `lang` | toutes les pages | ✅ |
| Images sans `alt`, liens vides | toutes les pages | ✅ aucun |
| Débordement horizontal | ~55 pages × 11 viewports : 320×640, 375×812, 390×844, 430×932, 768×1024, 1024×768, 1440×900, 1920×1080, 2560×1440, 844×390 (paysage), 1024×1366 | ✅ aucun (après correction, voir §5) |
| Liens internes | tous les liens `/…` trouvés | ✅ aucun lien cassé |
| Bascule de langue vers la page équivalente | `/magasins/bulle/` → `/de/filialen/bulle/` | ✅ |
| Recherche produits | « fillsport » | ✅ résultats |
| Filtres catalogue | `?u=sport` → 3 produits | ✅ |
| Sélection → formulaire de contact | ajout d'un produit puis affichage dans /contact/ | ✅ |
| Validation client du formulaire | envoi vide → champs en erreur | ✅ |
| Envoi du formulaire (PHP, mode démo) | message « envoi désactivé », jamais de faux succès | ✅ |

Rapport détaillé : `tests/report.json` (généré à chaque exécution).

## 2. Formulaires PHP (tests manuels avec curl et serveur SMTP de test)
| Cas | Attendu | Résultat |
|---|---|---|
| GET sur contact.php | 405 | ✅ |
| POST sans Origin/Referer, ou Origin étranger | 403, rien envoyé | ✅ |
| Champs manquants / e-mail invalide | 422 + liste des champs | ✅ |
| Pot de miel rempli | 400, rien envoyé | ✅ |
| Tentative d'injection d'en-tête (`Bcc:` dans l'e-mail) | rejetée (422) | ✅ |
| Configuration absente ou `enabled=false` | « démonstration : envoi désactivé » (JSON et page HTML sans JS, FR/DE) | ✅ |
| Envoi réel via SMTP (serveur de test local) | 200 `sent`, courriel au magasin choisi, `Reply-To` visiteur, confirmation au visiteur, UTF-8 correct | ✅ |
| 4e envoi avec limite 3 / 15 min | 429 `rate` | ✅ |
| Serveur SMTP injoignable | 502 `error`, aucun succès affiché | ✅ |
| Candidature sans fichier / faux PDF (texte renommé .pdf) | 422 `errFile` | ✅ |
| Candidature avec PDF valide | stocké hors public, nom aléatoire, permissions 0640, courriel RH | ✅ |
| Accès direct à `api/lib/bootstrap.php` | 404 (script) + `Require all denied` (.htaccess) | ✅ |
| Journal | statut et type uniquement, aucune donnée personnelle | ✅ |
Non testé : connexion TLS réelle à `mail.infomaniak.com` (identifiants requis) et directives `.htaccess` sur Apache Infomaniak.

## 3. Outils interactifs (Playwright, captures vérifiées)
- Hero WebGL2 : rendu vérifié par capture (desktop et mobile) ; réaction au curseur, pause hors écran et repli statique implémentés.
- Configurateur carrosserie (Three.js) : rotation, couleur, finitions brillant/mat/métallisé/nacré, comparaison A|B.
- Mur/façade : changement de teinte avec lumière conservée, finitions, comparaison.
- Métal, bois (avant/après), atelier de pigments, terrain FILLSPORT tracé au défilement.
- Color Lab : 5 surfaces, finitions, palette locale (8 teintes, localStorage), comparaison A/B sur chaque surface,
  copie HEX/RGB, extraction locale de 6 couleurs dominantes d'une photo (aucune requête réseau), transfert vers le contact.

## 4. Accessibilité — axe-core 4.10 (WCAG 2.0/2.1/2.2 A et AA), 20 pages représentatives FR/DE
- Après corrections : **0 violation** sauf 1 signalement sur l'accueil : le 3e mot du titre du hero est en
  contour blanc (3 px) sur fond sombre ; axe ne sait pas évaluer un texte à contour. Vérifié visuellement : lisible.
- Implémenté (contrôlé dans le code, pas encore par une recette clavier complète) : lien d'évitement, focus visible,
  recherche en `<dialog>`, piège de focus du menu mobile, `prefers-reduced-motion` (animations et WebGL figés).
- Non réalisé : parcours clavier systématique et test avec lecteurs d'écran (VoiceOver, NVDA) — recommandés avant mise en ligne.

## 5. Performances — mesures de laboratoire (`tests/perf.mjs`)
Émulation Pixel 7, CPU ralenti 4×, réseau 9 Mbit/s / 170 ms, serveur local (sans compression HTTP).

| Page | FCP | LCP | CLS | Clic → rendu | Poids chargé | Requêtes |
|---|---|---|---|---|---|---|
| Accueil | 992 ms | 992 ms | 0 | 195 ms | 398 ko | 16 |
| Univers carrosserie | 708 ms | 708 ms | 0 | 58 ms | 244 ko | 17 |
| Color Lab | 680 ms | 680 ms | 0 | 53 ms | 253 ko | 15 |
| Catalogue | 716 ms | 716 ms | 0 | 54 ms | 283 ko | 11 |
| Magasins | 636 ms | 636 ms | 0 | 53 ms | 255 ko | 10 |
| Kontakt (DE) | 640 ms | 640 ms | 0 | 72 ms | 247 ko | 12 |

- Three.js (≈ 516 ko non compressé, ≈ 130 ko gzip) n'est chargé que lorsque le configurateur approche de l'écran.
- HTML de l'accueil : 104 ko (15 ko gzip). Polices : 2 fichiers WOFF2 préchargés. Images AVIF/WebP, chargement différé.
- **Ces chiffres ne sont pas des Core Web Vitals** (données terrain). Les objectifs LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1
  sont respectés en laboratoire ; à confirmer avec PageSpeed Insights sur le serveur Infomaniak puis avec CrUX.

## 6. Corrections faites pendant la recette
- Débordements à 320–430 px (blocs à `aspect-ratio` + `min-height`, en-tête à 320 px, cartes interlocuteurs).
- Contrastes : sélecteur de langue, étapes de fabrication inactives, champs de saisie sur fond sombre, aides de formulaire.
- `nested-interactive` sur la carte schématique (rôle `img` contenant des liens → `group`).
- Raison sociale et libellé « Apple Karten » localisés sur les fiches magasins en allemand.

## 7. Reste à tester
Serveur Infomaniak (`.htaccess`, PHP, SMTP réel, HTTPS), appareils réels iOS/Android (Safari iOS, WebGL sur GPU
mobiles), lecteurs d'écran, PageSpeed Insights en ligne, relecture humaine des textes allemands par un locuteur natif.
