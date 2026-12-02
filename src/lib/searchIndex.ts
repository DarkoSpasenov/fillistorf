import { type Lang, url } from './routes';
import { L, t } from './i18n';
import products from '../data/products.json';
import brands from '../data/brands.json';
import universes from '../data/universes.json';
import stores from '../data/stores.json';
import services from '../data/services.json';
import news from '../data/news.json';

/** Index de recherche généré à la compilation (aucun service externe). */
export function buildIndex(lang: Lang) {
  const d = t(lang);
  const out: { k: string; t: string; s: string; u: string; w: string }[] = [];
  const kinds = lang === 'fr'
    ? { p: 'Produit', b: 'Marque', u: 'Univers', s: 'Magasin', v: 'Service', n: 'Actualité', g: 'Page' }
    : { p: 'Produkt', b: 'Marke', u: 'Branche', s: 'Filiale', v: 'Dienstleistung', n: 'Aktuelles', g: 'Seite' };
  for (const p of products.products) {
    const name = lang === 'fr' ? p.name : p.nameDe;
    out.push({ k: kinds.p, t: name, s: `${L(p.type, lang)} — ${L(p.summary, lang)}`, u: url('product', lang, p.slug), w: [p.name, p.nameDe, p.family, p.maker, ...(p.surfaces || []).map((x) => (d.surfaces as Record<string, string>)[x]), ...(L(p.properties, lang) || [])].join(' ') });
  }
  for (const [id, b] of Object.entries(brands.brands)) {
    const sectors = brands.sectors.filter((s) => s.brands.includes(id)).map((s) => L(s.label, lang)).join(', ');
    out.push({ k: kinds.b, t: b.name, s: sectors, u: `${url('products', lang)}#marques`, w: `${b.name} ${sectors}` });
  }
  for (const u of universes.universes) out.push({ k: kinds.u, t: L(u.name, lang)!, s: L(u.kicker, lang)!, u: url('universe', lang, u.id), w: (L(u.applications, lang) || []).join(' ') });
  for (const s of stores.stores) out.push({ k: kinds.s, t: s.name, s: `${s.street}, ${s.zip} ${s.city} — ${s.phoneDisplay}`, u: url('store', lang, s.id), w: `${s.city} ${s.canton} ${s.email}` });
  for (const v of services.services) out.push({ k: kinds.v, t: L(v.title, lang)!, s: L(v.short, lang)!, u: `${url('services', lang)}#${v.id}`, w: L(v.text, lang)! });
  for (const a of news.articles) out.push({ k: kinds.n, t: L(a.title, lang)!, s: L(a.excerpt, lang)!, u: url('article', lang, a.id), w: '' });
  for (const [key, label] of [['colorlab', d.nav.colorlab], ['fabrication', d.nav.fabrication], ['careers', d.nav.careers], ['contact', d.nav.contact]] as const)
    out.push({ k: kinds.g, t: label, s: '', u: url(key, lang), w: '' });
  return out;
}
