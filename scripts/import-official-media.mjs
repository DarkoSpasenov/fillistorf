/**
 * Import des photographies officielles d'emballages (à lancer sur un poste ayant accès à fillistorf.ch,
 * UNIQUEMENT après confirmation écrite des droits d'utilisation — voir MEDIA-LICENSES.md).
 *
 *   node scripts/import-official-media.mjs --rights-confirmed
 *
 * Sécurité : domaines source limités à la liste ci-dessous, type MIME image vérifié, taille ≤ 8 Mo,
 * ré-encodage complet avec sharp (aucun octet d'origine n'est publié tel quel : métadonnées et
 * éventuels contenus parasites supprimés), aucun script ni HTML importé.
 */
import sharp from 'sharp';
import { readFile, writeFile, mkdir } from 'node:fs/promises';

const ALLOWED_HOSTS = ['fillistorf.ch', 'www.fillistorf.ch', 'fillistorf.emblematik.website'];
const MAX = 8 * 1024 * 1024;
if (!process.argv.includes('--rights-confirmed')) {
  console.error('Refusé : ajoutez --rights-confirmed une fois les droits des photographies confirmés par Fillistorf.');
  process.exit(1);
}
const file = new URL('../src/data/products.json', import.meta.url);
const data = JSON.parse(await readFile(file, 'utf8'));
await mkdir(new URL('../public/media/produits/', import.meta.url), { recursive: true });
let n = 0;
for (const p of data.products) {
  if (!p.officialImage) continue;
  const u = new URL(p.officialImage);
  if (u.protocol !== 'https:' || !ALLOWED_HOSTS.includes(u.hostname)) { console.warn('ignoré (domaine non autorisé) :', p.slug); continue; }
  try {
    const r = await fetch(u, { redirect: 'error' });
    const type = r.headers.get('content-type') || '';
    if (!r.ok || !/^image\/(jpeg|png|webp)$/.test(type.split(';')[0])) throw new Error(`réponse ${r.status} ${type}`);
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > MAX) throw new Error('fichier trop lourd');
    const base = `media/produits/${p.slug}`;
    const img = sharp(buf, { limitInputPixels: 40e6 }).rotate().resize({ width: 1200, height: 1500, fit: 'inside', withoutEnlargement: true });
    await img.clone().webp({ quality: 82 }).toFile(new URL(`../public/${base}.webp`, import.meta.url));
    await img.clone().avif({ quality: 55 }).toFile(new URL(`../public/${base}.avif`, import.meta.url));
    await img.clone().jpeg({ quality: 84, mozjpeg: true }).toFile(new URL(`../public/${base}.jpg`, import.meta.url));
    const meta = await sharp(new URL(`../public/${base}.jpg`, import.meta.url).pathname).metadata();
    p.image = { src: `/${base}`, width: meta.width, height: meta.height, source: p.officialImage, imported: new Date().toISOString().slice(0, 10) };
    n++; console.log('✓', p.slug);
  } catch (e) { console.warn('✗', p.slug, e.message); }
}
await writeFile(file, JSON.stringify(data, null, 2) + '\n');
console.log(`${n} image(s) importée(s). Relancer « npm run build ».`);
