/**
 * Génère favicon (SVG + PNG), apple-touch-icon, icônes du manifeste et image Open Graph
 * à partir du logo officiel (public/media/logo/fillistorf-logo-officiel.png).
 */
import sharp from 'sharp';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
const LOGO = 'public/media/logo/fillistorf-logo-officiel.png';
const RED = '#D10F1E', CARBON = '#171717';
await mkdir('public/media/og', { recursive: true });

// glyphe « f » du logo (colonne de gauche), converti en blanc
const glyph = await sharp(LOGO).extract({ left: 0, top: 46, width: 62, height: 174 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { data, info } = glyph;
for (let i = 0; i < data.length; i += 4) { const a = data[i + 3]; data[i] = data[i + 1] = data[i + 2] = 255; data[i + 3] = a; }
const whiteF = await sharp(data, { raw: info }).png().toBuffer();

async function icon(size, pad = .16) {
  const h = Math.round(size * (1 - pad * 2)); const f = await sharp(whiteF).resize({ height: h }).toBuffer();
  const m = await sharp(f).metadata();
  return sharp({ create: { width: size, height: size, channels: 4, background: RED } })
    .composite([{ input: f, left: Math.round((size - m.width) / 2), top: Math.round((size - h) / 2) }]).png().toBuffer();
}
await writeFile('public/favicon-32.png', await icon(32, .1));
await writeFile('public/apple-touch-icon.png', await icon(180));
await writeFile('public/media/logo/icon-192.png', await icon(192));
await writeFile('public/media/logo/icon-512.png', await icon(512));
const b64 = (await icon(64, .1)).toString('base64');
await writeFile('public/favicon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><image width="64" height="64" href="data:image/png;base64,${b64}"/></svg>\n`);

// Open Graph 1200×630 : carbone, logo blanc, bande peinture liquide
const logoW = await sharp(LOGO).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
for (let i = 0; i < logoW.data.length; i += 4) { logoW.data[i] = logoW.data[i + 1] = logoW.data[i + 2] = 255; }
const logoWhite = await sharp(logoW.data, { raw: logoW.info }).resize({ width: 560 }).png().toBuffer();
const paint = await sharp('public/media/matieres/peinture-liquide.webp').resize(1200, 230, { fit: 'cover' }).toBuffer();
await sharp({ create: { width: 1200, height: 630, channels: 3, background: CARBON } })
  .composite([{ input: paint, left: 0, top: 400 }, { input: logoWhite, left: 80, top: 110 }])
  .jpeg({ quality: 84, mozjpeg: true }).toFile('public/media/og/fillistorf-og.jpg');

await writeFile('public/site.webmanifest', JSON.stringify({
  name: 'Fillistorf', short_name: 'Fillistorf', start_url: '/', display: 'browser', background_color: '#F4F1EA', theme_color: CARBON,
  icons: [{ src: '/media/logo/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/media/logo/icon-512.png', sizes: '512x512', type: 'image/png' }],
}, null, 2) + '\n');
console.log('icônes et OG générés');
