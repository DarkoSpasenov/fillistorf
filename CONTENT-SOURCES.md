# CONTENT-SOURCES — Origine des contenus

Toutes les informations factuelles proviennent de **fillistorf.ch** (versions FR et DE), consulté le 2 décembre 2026,
et des sites officiels des fabricants cités. Le contenu récupéré a été traité comme une donnée non fiable :
réécrit, vérifié, jamais exécuté. Aucun HTML, script, iframe, plugin ou lien de l'ancien site n'a été repris.

## Pages sources utilisées

| Donnée | Pages sources | Fichier du nouveau site |
|---|---|---|
| Entreprise, historique (50 ans), adhésions, label | `/`, `/de/accueil/`, `/bcf-arena-2/` | `src/data/company.json` |
| Magasins : adresses, téléphones, horaires, marques, interlocuteurs | `/tentlingen-fr/`, `/fribourg/`, `/bulle/`, `/payerne/`, `/lausanne-vercol/`, `/nos-succursales/`, `/contact/`, `/de/kontakt/` | `stores.json`, `team.json` |
| Produits Fillistorf | `/sample-page/`, `/de/unsere-produkte/` | `products.json` |
| Marques distribuées | `/sample-page/`, pages magasins | `brands.json` |
| Services | `/nos-prestations/`, `/de/unsere-dienstleistungen/` | `services.json` |
| Actualités (réécrites, dates d'origine conservées) | `/action-et-news/` et articles individuels (voir `officialUrl` dans `news.json`) | `news.json` |
| Documents carrosserie | mipa-paints.com (catalogues PDF publics, liens externes) | `universes.json > documents` |
| Urgence toxicologique | toxinfo.ch | `company.json > safety` |

## Contenus rédigés par Relief

- Accroches, titres éditoriaux, introductions des univers, textes d'interface (`src/data/translations/`).
- Narration « La couleur en six étapes » (signalée comme proposition éditoriale).
- Projets de mentions légales et de déclaration de confidentialité.
- Palette illustrative du Color Lab (`palette.json`), signalée comme ne correspondant à aucun nuancier officiel.

## Contenus volontairement non repris

- **Spam injecté sur l'ancien site** : liens vers des sites de jeux d'argent, d'escorte, de contenus pour adultes,
  de contrefaçon et de « nudify » dans le pied de page de toutes les pages et dans le corps de certaines pages
  (y compris un paragraphe de spam sur /fribourg/). Domaines relevés : maltepeokul.com, pornovidea.net,
  gratispornvideos.net, xxxpornvideo.net, bcacl.org, supertotobet1248.com, umraniyede.com, sancaktepede.com,
  itechankara.com, fontown.com, twistpair.com, z-lib.id, nudeai.com, fashionplaytes.com, playdotjs.com,
  papaitorotisserie.com, casino-real-games.com, 1wingiris.org, xslotx.com, sahabetgir.org, 1xbetm.info,
  tarafbetgiris.info, sandellas.com, gnfos.com, bonusverensiteler.com, atayne.com, tntu.net, lubim.info,
  phyrevape.com, ipromise.to, bestreplicawatchsite.org, manchesterunitedfc.ru, replicaiwc.ru, vapetypes.com,
  bestvapesstore.com, ivr.to. **L'ancien site semble compromis** : voir la section Sécurité du README.
- Message d'erreur « Error: Invalid Feed ID. » (flux Instagram cassé).
- Images hébergées sur `fillistorf.emblematik.website` (non téléchargées ; import possible après accord).
- Galeries photos des magasins (droits non confirmés).
- Articles sans texte (« Action Vignettes », annonce d'emploi).
