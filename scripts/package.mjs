/**
 * Prépare la livraison : copie dist/ → ../fillistorf-production/ et crée ../fillistorf-production.zip.
 *   npm run build:production && npm run package
 */
import { cp, rm, stat } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
const root = resolve(import.meta.dirname, '..');
const dist = resolve(root, 'dist');
const out = resolve(root, '..', 'fillistorf-production');
const zip = resolve(root, '..', 'fillistorf-production.zip');
await stat(resolve(dist, 'index.html'));
await rm(out, { recursive: true, force: true });
await cp(dist, out, { recursive: true });
await rm(zip, { force: true });
// zip (Info-ZIP) avec fichiers cachés (.htaccess) ; le contenu de dist/ est à la racine de l'archive
execFileSync('zip', ['-r', '-q', '-X', zip, '.'], { cwd: out, stdio: 'inherit' });
console.log('Livraison prête :', out, '\n', zip);
