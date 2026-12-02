/**
 * Table de routage bilingue — source unique de vérité pour toutes les URL.
 * Le sélecteur de langue, le sitemap, les hreflang et la navigation lisent cette table.
 */
import universes from '../data/universes.json';
import products from '../data/products.json';
import stores from '../data/stores.json';
import news from '../data/news.json';

export type Lang = 'fr' | 'de';
export const LANGS: Lang[] = ['fr', 'de'];

export const STATIC: Record<string, Record<Lang, string>> = {
  home: { fr: '/', de: '/de/' },
  universes: { fr: '/univers/', de: '/de/branchen/' },
  products: { fr: '/produits/', de: '/de/produkte/' },
  colorlab: { fr: '/color-lab/', de: '/de/color-lab/' },
  fabrication: { fr: '/fabrication/', de: '/de/produktion/' },
  services: { fr: '/services/', de: '/de/dienstleistungen/' },
  stores: { fr: '/magasins/', de: '/de/filialen/' },
  news: { fr: '/actualites/', de: '/de/aktuelles/' },
  careers: { fr: '/recrutement/', de: '/de/karriere/' },
  contact: { fr: '/contact/', de: '/de/kontakt/' },
  legal: { fr: '/mentions-legales/', de: '/de/impressum/' },
  privacy: { fr: '/confidentialite/', de: '/de/datenschutz/' },
};

export function url(key: string, lang: Lang, param?: string): string {
  if (STATIC[key]) return STATIC[key][lang];
  const base = (k: string) => STATIC[k][lang];
  switch (key) {
    case 'universe': {
      const u = universes.universes.find((x) => x.id === param);
      if (!u) throw new Error(`Univers inconnu : ${param}`);
      return `${base('universes')}${u.slug[lang]}/`;
    }
    case 'product': {
      if (!products.products.find((x) => x.slug === param)) throw new Error(`Produit inconnu : ${param}`);
      return `${base('products')}${param}/`;
    }
    case 'store': {
      if (!stores.stores.find((x) => x.id === param)) throw new Error(`Magasin inconnu : ${param}`);
      return `${base('stores')}${param}/`;
    }
    case 'article': {
      const a = news.articles.find((x) => x.id === param);
      if (!a) throw new Error(`Article inconnu : ${param}`);
      return `${base('news')}${a.slug[lang]}/`;
    }
  }
  throw new Error(`Route inconnue : ${key}`);
}

export interface RouteEntry { key: string; param?: string; view: string; paths: Record<Lang, string> }

/** Toutes les pages générées (hors 404). */
export function allRoutes(): RouteEntry[] {
  const r: RouteEntry[] = [];
  const add = (key: string, view: string, param?: string) =>
    r.push({ key, view, param, paths: { fr: url(key, 'fr', param), de: url(key, 'de', param) } });
  for (const k of Object.keys(STATIC)) add(k, k);
  universes.universes.forEach((u) => add('universe', 'universe', u.id));
  products.products.forEach((p) => add('product', 'product', p.slug));
  stores.stores.forEach((s) => add('store', 'store', s.id));
  news.articles.forEach((a) => add('article', 'article', a.id));
  return r;
}

export function alternates(key: string, param?: string): Record<Lang, string> {
  return { fr: url(key, 'fr', param), de: url(key, 'de', param) };
}
