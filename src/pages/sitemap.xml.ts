import type { APIRoute } from 'astro';
import { allRoutes } from '../lib/routes';
/** Sitemap multilingue avec alternates hreflang. */
export const GET: APIRoute = ({ site }) => {
  const base = site!.toString().replace(/\/$/, '');
  const urls = allRoutes().flatMap((r) => (['fr', 'de'] as const).map((lang) => `  <url>\n    <loc>${base}${r.paths[lang]}</loc>\n` +
    `    <xhtml:link rel="alternate" hreflang="fr-CH" href="${base}${r.paths.fr}"/>\n` +
    `    <xhtml:link rel="alternate" hreflang="de-CH" href="${base}${r.paths.de}"/>\n` +
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${base}${r.paths.fr}"/>\n  </url>`));
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
