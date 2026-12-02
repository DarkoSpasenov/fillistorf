# CLIENT-VALIDATION — Points à confirmer par Fillistorf

Ce document liste toutes les informations que Relief n'a pas pu vérifier ou qui se contredisent sur l'ancien site
fillistorf.ch (consulté le 2 décembre 2026). Rien n'a été inventé : dans le doute, le site affiche la mention
« Information en cours de validation » ou n'affiche pas la valeur. Chaque ligne indique où corriger la donnée.

Légende — **Bloquant** : à régler avant la mise en ligne. **Important** : à régler rapidement. **Confort** : amélioration.

## 1. Identité et coordonnées

| # | Sujet | Constat | Choix provisoire | Fichier | Priorité |
|---|---|---|---|---|---|
| 1 | Raison sociale de Tentlingen | « Fillistorf Couleurs SA » (/tentlingen-fr/) et « Fillistorf Farben AG » (/contact/) | FR : Couleurs SA, DE : Farben AG (y compris sur les fiches magasins) | `src/data/company.json`, `stores.json` | Bloquant |
| 2 | Numéro IDE / registre du commerce | Non publié | « à compléter » dans les mentions légales | `src/views/Legal.astro` | Bloquant |
| 3 | Code postal de Bulle | 1630 (/bulle/) contre 1530 (/contact/, /de/kontakt/) | 1630 (Bulle est bien 1630) | `stores.json` | Bloquant |
| 4 | Horaire de Fribourg | Fermeture 17:30 (/contact/) ou 18:00 (/fribourg/) | 17:30 | `stores.json` | Bloquant |
| 5 | Nombre d'implantations | « 5 sites » contre « 4 filiales + fabrique » selon les pages | 1 fabrique + 4 magasins (dont Vercol Lausanne) | `company.json` | Important |
| 6 | Dates de bascule été/hiver | Non publiées | Pas de statut « ouvert maintenant » ; note « communiquées en magasin » | `stores.json > seasonDates` | Important |
| 7 | Jours fériés et fermetures | Une fermeture Bulle du 3 au 8 août 2026 est périmée | Aucune fermeture affichée | `stores.json > closures` | Important |
| 8 | Coordonnées GPS | Approximatives (carte schématique uniquement) | Itinéraires calculés depuis l'adresse postale | `stores.json > geo` | Confort |
| 9 | Liens erronés de l'ancien site | Bouton Lausanne pointant vers /payerne/ ; liens tel/mailto cassés sur /contact/, /de/kontakt/, /bulle/ | Corrigés dans le nouveau site | — | Info |

## 2. Interlocuteurs

| # | Sujet | Constat | Choix provisoire | Priorité |
|---|---|---|---|---|
| 10 | Publication des noms, téléphones mobiles et e-mails | Repris de fillistorf.ch | Publiés (initiales, sans photo) ; accord individuel à confirmer | Bloquant |
| 11 | Intitulés de poste | « Responsable commercial » (FR) / « Geschäftsführer Filiale » (DE) | Conservés tels quels par langue | Important |
| 12 | Andreia Lacour | Fonction inconnue | Non publiée (`publish: false`) | Important |
| 13 | Interlocuteur Lausanne | Aucun nom publié | Spécialistes transversaux seulement | Confort |

Fichier : `src/data/team.json`.

## 3. Produits

| # | Produit | Constat | Traitement | Priorité |
|---|---|---|---|---|
| 14 | FILLACRYL OPTIMA | Titre « FILLACRYL OPTIMA », texte « FILLAQUA OPTIMA » (FR et DE) | Nom du titre + mention de validation | Bloquant |
| 15 | FILLPLEX | Coquille « FILLFPLEX » dans le texte source | Corrigé en FILLPLEX, à confirmer | Important |
| 16 | FILLSPORT CLASSIC | Dilution 1:2–1:4 (FR) contre 1:1–1:4 (DE) ; couleur verte mentionnée uniquement en DE | Dilution non affichée ; 5 couleurs communes | Bloquant |
| 17 | FILLSPORT LINE V-08 | « env. 3 litres par terrain » : formulations FR/DE différentes | Consommation non affichée | Important |
| 18 | FILLACRYL SATINÉ | « également à l'extérieur » (FR) contre « eingeschränkt im Aussenbereich » (DE) | Usage extérieur non affiché | Important |
| 19 | FILLPLAST (DE) | « Rauhfaserputz / Spritzputz » à harmoniser | Nom FR conservé | Confort |
| 20 | FILLACRYL BLANC ROMANDIE | Texte source : « FILLACRYL intérieur Romandie » | Nom du titre | Confort |
| 21 | Mipa 2K-HS-Vernis CC9 | Article source non consultable | Descriptif minimal | Important |
| 22 | Fiches techniques / FDS | Aucune publiée en ligne | « Disponibles sur demande en magasin » ; champ `tds` prêt | Important |
| 23 | Photos d'emballages | Non importées (droits et accès) | Spécimen typographique sans faux emballage ; script `npm run media:import` | Important |
| 24 | Super League | FR : « Super League » ; DE : « oberste Fussball-Liga » | Formulation attribuée à l'entreprise, sans logo de club | Important |

Fichier : `src/data/products.json`, `company.json`.

## 4. Services, marques, magasins

| # | Sujet | Constat | Traitement | Priorité |
|---|---|---|---|---|
| 25 | Services par magasin | Non précisés sur l'ancien site | Liste supposée + note « vérifiez la disponibilité » | Important |
| 26 | Conditions de livraison (CHF 800.–) et déplacement des conseillers | Publiées sans détail | Reprises avec « conditions à confirmer » | Important |
| 27 | Marques à Tentlingen | Non listées | Aucune marque affichée sur la fiche Tentlingen | Confort |
| 28 | Erfurt (Lausanne uniquement), Röfix (Payerne) | Mentions isolées | Reprises par magasin | Confort |
| 29 | Logos de marques | Droits non confirmés | Présentation typographique, aucun logo | Info |

## 5. Actualités et recrutement

| # | Sujet | Constat | Traitement | Priorité |
|---|---|---|---|---|
| 30 | Article label seisler.swiss | Daté 23.07.2024, modifié 26.02.2025, label de février 2025 | Date 26.02.2025 + note | Important |
| 31 | Articles Mipa CC9 et FILLSPORT CLASSIC | Non consultables : dates inconnues | « Date à confirmer » | Important |
| 32 | « Action Vignettes » et annonce d'emploi | Pas de texte exploitable | Non reproduits (redirections 301) | Info |
| 33 | Offre « assistant/e du responsable » (FR) / « stellvertretende/n Filialleiter/in » (DE) | Intitulés divergents, validité inconnue | Aucune offre publiée | Bloquant si l'offre est active |

## 6. Textes à valider juridiquement

- Mentions légales (`src/views/Legal.astro`) et déclaration de confidentialité (`src/views/Privacy.astro`) : projets rédigés d'après le fonctionnement réel du site (LPD), à faire relire.
- Durée de conservation des candidatures : à fixer par Fillistorf.
- Narration « La couleur en six étapes » : proposition éditoriale signalée comme telle, à valider.

## 7. Décisions artistiques prises par Relief (pour information)

- Rouge d'interface `#D10F1E` (contraste 5,5:1 sur blanc) ; le logo conserve son rouge d'origine `#FF0000`.
- Typographies Archivo (variable, OFL) et IBM Plex Mono (OFL), auto-hébergées.
- Visuels de matières générés et signalés comme tels, en attendant les photographies Relief.
- Carte schématique sans service tiers (aucun cookie), itinéraires vers Google Maps / Apple Plans sur clic.
