import { buildIndex } from '../lib/searchIndex';
export const GET = () => new Response(JSON.stringify(buildIndex('de')), { headers: { 'Content-Type': 'application/json' } });
