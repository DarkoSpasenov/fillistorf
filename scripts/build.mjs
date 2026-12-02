/**
 * Compilation : `npm run build` (démo, noindex) ou `npm run build:production` (indexable).
 * Fonctionne sous Windows, macOS et Linux (pas de variable d'environnement en ligne de commande).
 * Variables optionnelles : SITE_URL (défaut https://demo.fillistorf.ch).
 */
import { build } from 'astro';
import { existsSync, readFileSync } from 'node:fs';

const production = process.argv.includes('--production');
process.env.INDEXABLE = production ? 'true' : 'false';
if (production && !process.env.SITE_URL) process.env.SITE_URL = 'https://www.fillistorf.ch';

console.log(`\n▸ Fillistorf — compilation ${production ? 'PRODUCTION (indexable)' : 'DÉMONSTRATION (noindex)'}`);
console.log(`▸ SITE_URL = ${process.env.SITE_URL || 'https://demo.fillistorf.ch'}\n`);
await build({ root: process.cwd(), logLevel: 'warn' });

// Contrôles de sortie : fichiers indispensables à l'hébergement Apache
const must = ['dist/index.html', 'dist/de/index.html', 'dist/404.html', 'dist/.htaccess', 'dist/robots.txt', 'dist/sitemap.xml', 'dist/api/contact.php', 'dist/api/lib/bootstrap.php'];
const missing = must.filter((f) => !existsSync(f));
if (missing.length) { console.error('✗ Fichiers manquants :', missing); process.exit(1); }
const robots = readFileSync('dist/robots.txt', 'utf8');
console.log(`✓ dist/ prêt (${production ? 'indexable' : 'noindex'}) — robots.txt : ${robots.split('\n')[1] || robots.split('\n')[0]}`);
