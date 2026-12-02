# DEPLOY-INFOMANIAK — Mise en ligne sur un hébergement Web Infomaniak

Le site de production est un dossier **statique** (HTML, CSS, JS, médias) plus deux scripts **PHP** pour les
formulaires. Aucun Node.js, aucune base de données ne sont nécessaires sur le serveur.

> **Règles** : ne modifier ni l'ancien site, ni le domaine officiel, ni les DNS sans l'accord écrit de Fillistorf.
> Toute première mise en ligne se fait sur un site de test, en mode démonstration (noindex, formulaires désactivés).

Les libellés du Manager Infomaniak évoluent ; les chemins ci-dessous correspondent à l'interface actuelle
(Manager → Hébergement Web). En cas de doute : https://www.infomaniak.com/fr/support/faq/admin2/hebergement-web

---

## 1. Installer le projet localement
Prérequis : Node.js 20 ou plus récent (https://nodejs.org), Git facultatif.
```bash
cd fillistorf-source
npm install
```

## 2. Lancer la version de développement
```bash
npm run dev          # http://localhost:4321 — rechargement automatique
```
Les formulaires PHP ne fonctionnent pas avec le serveur Astro. Pour les tester localement (PHP 8.1+ installé) :
```bash
npm run build && php -S 127.0.0.1:8090 -t dist    # http://127.0.0.1:8090/contact/
```
Sans configuration, ils répondent « version de démonstration : envoi désactivé ».

## 3. Compiler le site
```bash
npm run build                 # démonstration : noindex partout, robots.txt « Disallow: / »
npm run build:production      # production : indexable, SITE_URL = https://www.fillistorf.ch
SITE_URL=https://test.exemple.ch npm run build   # autre adresse (canonicals, sitemap, Open Graph)
```
Le script vérifie la présence des fichiers indispensables (`.htaccess`, `404.html`, `robots.txt`, `sitemap.xml`, `api/`).

## 4. Récupérer les fichiers de production
```bash
npm run package
```
Crée `../fillistorf-production/` (copie de `dist/`) et `../fillistorf-production.zip`. Le contenu du dossier
(et non le dossier lui-même) est à placer à la racine web du site. **Le fichier caché `.htaccess` doit être inclus.**

## 5. Configurer un site dans le Manager Infomaniak
1. Manager → **Hébergement Web** → choisir l'hébergement → **Sites** → **Ajouter un site**.
2. Choisir une adresse **de test** fournie ou autorisée (jamais www.fillistorf.ch avant validation).
3. Dossier racine proposé : `/sites/<nom-du-site>` (noter ce chemin).
4. Type : site « vide » / « HTML-PHP » (aucun CMS, ne pas installer WordPress).

## 6. Transférer les fichiers via SFTP
1. Manager → Hébergement Web → **FTP / SSH** : créer un compte (SFTP, port 22) limité au dossier du site.
2. Client SFTP (FileZilla, Cyberduck, Transmit) : hôte indiqué par le Manager, port 22.
3. Activer l'affichage des fichiers cachés, puis envoyer **le contenu** de `fillistorf-production/` dans `/sites/<nom-du-site>/`.
4. Vérifier que `/sites/<nom-du-site>/.htaccess` et `/sites/<nom-du-site>/api/lib/.htaccess` sont présents.

Variante : envoyer `fillistorf-production.zip` puis le décompresser avec le gestionnaire de fichiers du Manager.

## 7. Configurer le domaine ou le sous-domaine
**Uniquement avec l'autorisation de Fillistorf.** Manager → Sites → le site → **Domaines** → ajouter le domaine ou le
sous-domaine. Si le domaine est géré ailleurs, transmettre les enregistrements demandés au gestionnaire DNS.
Le jour de la bascule, remplacer l'ancien site en pointant `www.fillistorf.ch` vers ce nouveau dossier ;
conserver l'ancien dossier (désactivé, non public) le temps de la recette.

## 8. Activer et vérifier le HTTPS
1. Manager → le site → **Certificats SSL** → **Let's Encrypt** (gratuit) pour le domaine et `www`.
2. La redirection HTTP → HTTPS est déjà dans `.htaccess`.
3. Vérifier : `https://` sans alerte, `http://` redirige en 301, https://www.ssllabs.com/ssltest/ (note A attendue).
4. Une fois tout validé en HTTPS, décommenter la ligne `Strict-Transport-Security` dans `.htaccess`.

## 9. Configurer PHP
Manager → le site → **Gérer** → **Paramètres avancés** → **PHP** :
- version **8.2 ou plus récente** (testé avec PHP 8.3) ;
- extensions : `mbstring`, `openssl`, `fileinfo` (actives par défaut chez Infomaniak) ;
- `upload_max_filesize` et `post_max_size` ≥ **8M** (candidature PDF de 5 Mo) ;
- `display_errors = Off` en production.

## 10. Configurer les formulaires
1. Créer une adresse d'envoi (ex. `site@fillistorf.ch`) dans le **Service Mail** Infomaniak.
2. Créer, **hors du dossier public**, le dossier `/home/clients/<id>/fillistorf-config/` (le chemin complet de
   l'hébergement est visible dans FTP / SSH ou via le gestionnaire de fichiers).
3. Y copier `config/config.sample.php` sous le nom `config.php` et le compléter :
   `enabled => true`, `secret` (chaîne aléatoire), `smtp` (`mail.infomaniak.com`, port 465, `ssl`, identifiants de
   l'adresse d'envoi), `from_email`, `recipients` (adresses des magasins), `storage_dir`
   (`/home/clients/<id>/fillistorf-data`, créé automatiquement), `allowed_origins` (adresse du site).
4. Le script cherche la configuration dans `../../../fillistorf-config/` et `../../../../fillistorf-config/` depuis
   `api/lib/`, ou dans le chemin donné par la variable d'environnement `FILLISTORF_CONFIG`.
5. Tester (étape 12). Tant que `enabled` vaut `false` ou que le fichier est absent, le site affiche
   « Version de démonstration : l'envoi des formulaires est désactivé » : aucun faux succès n'est jamais affiché.

## 11. Protéger les identifiants
- `config.php` et `fillistorf-data/` hors du dossier public ; permissions `600` pour `config.php`, `700` pour `fillistorf-data/`.
- Aucun mot de passe dans le JavaScript, le dépôt Git ou les fichiers publiés (`config.php` est dans `.gitignore`).
- `api/lib/` est inaccessible depuis le web (`.htaccess` + contrôle dans le script) ; seuls `contact.php` et `apply.php` répondent.
- Mot de passe SMTP propre à l'adresse d'envoi ; le changer en cas de départ d'un prestataire.
- Accès SFTP nominatifs, mots de passe forts, double authentification activée sur le compte Infomaniak.

## 12. Vérifier le site après publication
- Pages : accueil FR et DE, un univers, Color Lab, catalogue, une fiche produit, magasins, une fiche magasin, contact.
- `https://<site>/une-page-inexistante` → page 404 du site ; `https://<site>/nos-succursales/` → 301 vers `/magasins/`.
- `https://<site>/api/lib/bootstrap.php` → 403/404 ; `https://<site>/.htaccess` → 403/404.
- En-têtes : https://securityheaders.com (CSP, X-Frame-Options, nosniff présents).
- Formulaire de contact puis candidature (PDF test) : réception dans la boîte du magasin choisi, ligne `sent` dans `fillistorf-data/logs/`.
- Performances : PageSpeed Insights (mobile et ordinateur) ; noter LCP, INP, CLS dans `TEST-REPORT.md`.
- Production seulement : `robots.txt` autorise l'indexation et la balise `noindex` a disparu ; soumettre `sitemap.xml` dans Google Search Console.
- Tests automatiques depuis un poste : `BASE=https://<site> npm test`.

## 13. Mettre à jour le site
1. Modifier les données (`src/data/…`, voir MAINTENANCE.md).
2. `npm run build:production && npm run package`.
3. Sauvegarder le dossier en ligne (étape 14), puis remplacer son contenu par le nouveau `fillistorf-production/`
   (supprimer d'abord l'ancien dossier `assets/` : ses fichiers ont des noms versionnés).
4. Refaire les contrôles rapides de l'étape 12.

## 14. Revenir à une version précédente
- Avant chaque mise à jour, archiver le ZIP livré : `fillistorf-production-AAAA-MM-JJ.zip` (garder les 5 derniers).
- Retour arrière : vider le dossier du site (la configuration et les données sont hors de ce dossier et ne sont pas touchées),
  décompresser l'archive précédente, vérifier `.htaccess`.
- Infomaniak conserve aussi des **sauvegardes automatiques** de l'hébergement : Manager → Hébergement Web →
  **Sauvegardes / Restauration** (restauration d'un dossier à une date donnée).
