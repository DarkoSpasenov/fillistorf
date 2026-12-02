# Fillistorf — site « La couleur. Sans limites. »

Site bilingue (FR/DE) de Fillistorf Couleurs SA / Fillistorf Farben AG, conçu et développé par Relief.
Concept : **THE SCIENCE OF COLOR**. Statique (Astro), déployable sur un hébergement mutualisé Infomaniak
(Apache + PHP), sans Node.js ni base de données en production.

## Démarrage rapide
```bash
npm install
npm run dev                  # développement
npm run build                # version de démonstration (noindex)
npm run build:production     # version indexable
npm run package              # → ../fillistorf-production/ et ../fillistorf-production.zip
```
Déploiement pas à pas : **DEPLOY-INFOMANIAK.md**.

### Aperçu sur GitHub Pages (démo, sans PHP)
Version de démonstration publiée sur https://darkospasenov.github.io/fillistorf/ (branche `gh-pages`, noindex,
formulaires désactivés avec message explicite). Pour la mettre à jour :
```bash
FORMS=off SITE_URL=https://darkospasenov.github.io/fillistorf node scripts/build.mjs
node scripts/pages-base.mjs /fillistorf      # préfixe les chemins, retire api/ et .htaccess
# puis publier le contenu de dist/ sur la branche gh-pages
```
La version de production reste destinée à Infomaniak (formulaires PHP). Mise à jour des contenus : **MAINTENANCE.md**.

## Documentation
| Fichier | Contenu |
|---|---|
| DEPLOY-INFOMANIAK.md | Installation, compilation, mise en ligne, HTTPS, PHP, formulaires, retour arrière |
| MAINTENANCE.md | Où modifier chaque contenu, commandes, entretien |
| CLIENT-VALIDATION.md | Informations contradictoires ou manquantes à confirmer par Fillistorf |
| CONTENT-SOURCES.md | Origine de chaque contenu, contenus volontairement exclus (spam) |
| PHOTO-BRIEF.md | Plan de prises de vue et formats attendus |
| MEDIA-LICENSES.md | Droits des médias, polices et bibliothèques |
| TEST-REPORT.md | Tests réalisés et résultats mesurés |
| RAPPORT-LIVRAISON.md | Synthèse de livraison |

## Structure
```
src/
  data/            company, stores, products, brands, services, team, universes, news, palette (JSON)
  data/translations/fr.json, de.json   tous les textes d'interface et de pages
  lib/             routes (URL FR/DE), i18n, horaires, couleur, index de recherche, itinéraires
  layouts/Base.astro    <head> SEO (canonical, hreflang, OG, JSON-LD), en-tête, pied de page, recherche
  components/      Header, Footer, Logo, Texture, StoreMap, HoursTable, FieldLines, SwatchPicker…
  components/tools/     CarConfigurator (Three.js), SurfaceTool (mur/façade/métal/bois), StudioTool
  scripts/         paint.ts (hero WebGL2), car.ts, surfaces.ts, field.ts, selection.ts, forms.ts, site.ts
  views/           une vue par type de page
  pages/[...path].astro  routeur statique unique (toutes les pages FR et DE)
public/
  .htaccess        HTTPS, redirections des anciennes URL, en-têtes de sécurité, cache, compression, MIME
  api/             contact.php, apply.php, lib/bootstrap.php (protégé)
  fonts/ media/ js/
config/config.sample.php   modèle de configuration des formulaires (à copier HORS du dossier public)
scripts/           build, textures, icônes, import des photos officielles, packaging
tests/             run-tests.mjs (recette automatisée), perf.mjs (mesures de laboratoire)
```

## Plan du site
FR : `/`, `/univers/` (+ `batiment`, `carrosserie`, `industrie`, `bois`, `beaux-arts`, `sport`), `/produits/` (+ 18 fiches),
`/color-lab/`, `/fabrication/`, `/services/`, `/magasins/` (+ `tentlingen`, `fribourg`, `bulle`, `payerne`, `lausanne`),
`/actualites/` (+ 8 articles), `/recrutement/`, `/contact/`, `/mentions-legales/`, `/confidentialite/`.
DE : `/de/`, `/de/branchen/` (`bau`, `carrosserie`, `industrie`, `holz`, `kunst`, `sport`), `/de/produkte/`, `/de/color-lab/`,
`/de/produktion/`, `/de/dienstleistungen/`, `/de/filialen/`, `/de/aktuelles/`, `/de/karriere/`, `/de/kontakt/`,
`/de/impressum/`, `/de/datenschutz/`. 98 pages + 404 bilingue.

## Principes tenus
- Aucune donnée inventée : pas de prix, stock, rendement, temps de séchage, certification, avis, statistique ni témoignage.
  Les informations douteuses sont signalées « en cours de validation » (voir CLIENT-VALIDATION.md).
- Aucun visuel trompeur : visuels matières générés et étiquetés, aucun faux emballage, aucune fausse photo de magasin ou d'équipe.
- Simulations de couleur toujours accompagnées de l'avertissement obligatoire.
- Accessibilité : contrastes AA, navigation clavier, focus visible, lien d'évitement, `prefers-reduced-motion`,
  WebGL désactivable (bouton pause) avec repli statique, formulaires avec erreurs annoncées.
- Aucun service tiers chargé automatiquement : pas de cookies, pas d'analytics, pas de carte externe, polices locales.

## Sécurité

### Ancien site
L'ancien site WordPress contient des **liens de spam injectés** (jeux d'argent, contenus pour adultes, contrefaçons)
dans le pied de page de toutes les pages et dans certaines pages (liste dans CONTENT-SOURCES.md). Cela indique une
**compromission probable** de l'installation actuelle. Le nouveau site n'en reprend rien, mais **sa mise en ligne ne
corrige pas l'ancien hébergement** : il faut faire analyser et nettoyer (ou fermer) l'ancien WordPress, changer
tous les mots de passe associés (FTP, base de données, comptes WordPress, e-mail) et, après bascule, demander la
suppression des URL de spam dans Google Search Console. Le `.htaccess` répond `410 Gone` aux anciennes adresses WordPress.

### Dépendances et domaines externes autorisés
| Domaine | Usage | Chargement |
|---|---|---|
| *(même domaine)* | HTML, CSS, JS, polices, médias, Three.js, formulaires | automatique |
| www.google.com/maps | Itinéraire | uniquement au clic |
| maps.apple.com | Itinéraire | uniquement au clic |
| www.instagram.com, www.facebook.com | Réseaux sociaux de Fillistorf | uniquement au clic |
| www.mipa-paints.com, www.master-products.com | Catalogues PDF et sites fabricants | uniquement au clic |
| www.toxinfo.ch | Urgence toxicologique | uniquement au clic |
| mail.infomaniak.com | SMTP authentifié (serveur → serveur) | côté PHP |

La politique CSP (`.htaccess`) n'autorise que le domaine du site pour les scripts, styles, images, polices et connexions.
Dépendances de compilation : Astro, Three.js, TypeScript, sharp, potrace (licences dans MEDIA-LICENSES.md) ; aucune n'est
exécutée sur le serveur.

### Formulaires
Validation serveur complète, contrôle Origin/Referer (CSRF), pot de miel, délai minimal, limitation de débit (5 envois /
15 min par IP anonymisée), en-têtes de courriel protégés, destinataires fixés côté serveur, fichiers PDF vérifiés par
signature et type réel puis stockés hors du dossier public sous un nom aléatoire, journalisation sans donnée personnelle.
Mode démonstration explicite : jamais de faux message de succès.
