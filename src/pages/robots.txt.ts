import type { APIRoute } from 'astro';
const indexable = import.meta.env.INDEXABLE === 'true' || process.env.INDEXABLE === 'true';
/** robots.txt : tout bloqué en démonstration ; ouvert uniquement en build de production validé. */
export const GET: APIRoute = ({ site }) => {
  const base = site!.toString().replace(/\/$/, '');
  const body = indexable
    ? `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${base}/sitemap.xml\n`
    : `# Version de démonstration — non indexée\nUser-agent: *\nDisallow: /\n`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
