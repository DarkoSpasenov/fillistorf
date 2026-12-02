import { buildIndex } from '../lib/searchIndex';
export const GET = () => new Response(JSON.stringify(buildIndex('fr')), { headers: { 'Content-Type': 'application/json' } });
