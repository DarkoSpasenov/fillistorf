# MAINTENANCE — Faire vivre le site

Le site est statique : chaque modification de contenu se fait dans un fichier de données, puis on recompile
(`npm run build:production`) et on republie le dossier `dist/`. Aucune base de données, aucune mise à jour de plugin.

## Où modifier quoi

| Contenu | Fichier |
|---|---|
| Coordonnées, horaires, fermetures exceptionnelles, marques par magasin | `src/data/stores.json` |
| Interlocuteurs | `src/data/team.json` (`publish: false` pour masquer) |
| Produits | `src/data/products.json` (ne jamais ajouter prix, stocks, rendements non validés) |
| Marques distribuées | `src/data/brands.json` |
| Services | `src/data/services.json` |
| Univers | `src/data/universes.json` |
| Actualités | `src/data/news.json` (date ISO `AAAA-MM-JJ`, texte FR et DE) |
| Textes d'interface et des pages | `src/data/translations/fr.json` et `de.json` (mêmes clés) |
| Palette du Color Lab | `src/data/palette.json` |
| Redirections | `public/.htaccess` |
| Destinataires des formulaires, SMTP | `fillistorf-config/config.php` sur le serveur (hors du dossier public) |

### Fermeture exceptionnelle
```json
"closures": [{ "from": "2027-08-02", "to": "2027-08-07", "label": { "fr": "Vacances d'été", "de": "Sommerferien" } }]
```
Les fermetures passées disparaissent automatiquement à la compilation suivante.

### Offre d'emploi
Les offres ne sont pas encore modélisées : ajouter un tableau `jobs` dans `fr.json`/`de.json > careers` et
l'afficher dans `src/views/Careers.astro` à la place du message « Aucune offre ». Ne publier qu'une offre validée.

## Commandes

| Commande | Effet |
|---|---|
| `npm install` | Installe les dépendances (Node 20+) |
| `npm run dev` | Serveur de développement `http://localhost:4321` |
| `npm run build` | Compilation de démonstration (noindex, formulaires selon config) |
| `npm run build:production` | Compilation indexable pour www.fillistorf.ch |
| `npm run preview` | Sert `dist/` localement |
| `npm test` | Tests automatisés (serveur de prévisualisation requis) |
| `npm run package` | Copie `dist/` vers `../fillistorf-production/` et crée le ZIP |
| `npm run textures` / `npm run icons` | Régénère visuels matières / icônes |
| `npm run media:import -- --rights-confirmed` | Importe les photos officielles d'emballages |

## Entretien courant
- Une fois par mois : lire `fillistorf-data/logs/forms-AAAA-MM.log` (statuts d'envoi, sans données personnelles).
- Supprimer les candidatures traitées dans `fillistorf-data/applications/`.
- Une fois par an : `npm outdated`, mettre à jour Astro et Three.js, recompiler et relancer `npm test`.
- Les fichiers de limitation de débit (`fillistorf-data/ratelimit/`) se purgent seuls.
