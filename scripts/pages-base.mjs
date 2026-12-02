/**
 * Adapte un build à un hébergement en sous-dossier sans PHP (GitHub Pages : https://<compte>.github.io/<dépôt>/).
 *   FORMS=off SITE_URL=https://<compte>.github.io/<dépôt> node scripts/build.mjs
 *   node scripts/pages-base.mjs /<dépôt>          → réécrit dist/ en place
 * Préfixe les chemins absolus du site (/media, /assets, /produits/…) dans HTML, CSS, JS, JSON ;
 * supprime api/ (PHP) et les .htaccess (Apache) ; ajoute .nojekyll.
 */
import { readdir, readFile, writeFile, rm, stat } from 'node:fs/promises';
import { join, extname } from 'node:path';
const BASE = (process.argv[2] || '').replace(/\/$/, '');
if (!/^\/[\w.-]+$/.test(BASE)) { console.error('Usage : node scripts/pages-base.mjs /nom-du-depot'); process.exit(1); }
const DIST = 'dist';
const ROOTS = '(?:assets|media|fonts|js|api|search-|favicon|apple-touch|site\\.webmanifest|de/|univers|produits|color-lab|fabrication|services|magasins|actualites|recrutement|contact|mentions-legales|confidentialite|404)';
const walk = async (d) => (await Promise.all((await readdir(d, { withFileTypes: true })).map((e) => e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]))).flat();

const html = (s) => s
  .replace(/(\s(?:href|src|action|data-index|content|poster)=")\/(?!\/)/g, `$1${BASE}/`)
  .replace(/(\s(?:srcset)=")([^"]*)"/g, (_, a, v) => `${a}${v.replace(/(^|,\s*)\/(?!\/)/g, `$1${BASE}/`)}"`)
  .replace(/url\(\/(?!\/)/g, `url(${BASE}/`);
const css = (s) => s.replace(/url\((["']?)\/(?!\/)/g, `url($1${BASE}/`);
const js = (s) => s.replace(new RegExp(`(["'\`])\\/(?=${ROOTS})`, 'g'), `$1${BASE}/`)
  // aide de préchargement Vite : function(l){return"/"+l}
  .replace(/return"\/"\+/g, `return"${BASE}/"+`);
const json = (s) => s.replace(/"\/(?!\/)/g, `"${BASE}/`).replace(/"\/"/g, `"${BASE}/"`);

let n = 0;
for (const f of await walk(DIST)) {
  const ext = extname(f);
  const fx = { '.html': html, '.css': css, '.js': js, '.json': json, '.webmanifest': json, '.svg': null }[ext];
  if (!fx) continue;
  const s = await readFile(f, 'utf8'); const o = fx(s);
  if (o !== s) { await writeFile(f, o); n++; }
}
await rm(join(DIST, 'api'), { recursive: true, force: true });
for (const f of await walk(DIST)) if (f.endsWith('.htaccess')) await rm(f);
await writeFile(join(DIST, '.nojekyll'), '');
console.log(`✓ ${n} fichiers réécrits pour la base ${BASE} ; api/ et .htaccess retirés.`);
