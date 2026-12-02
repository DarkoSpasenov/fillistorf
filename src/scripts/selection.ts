/**
 * Sélection de produits et de teintes — stockée localement (localStorage) dans le navigateur.
 * Aucune donnée n'est envoyée tant que le visiteur ne soumet pas le formulaire de contact.
 */
export interface SelItem { type: 'product' | 'color'; id: string; label: string; meta?: string }
const KEY = 'fillistorf:selection:v1';

export function getSelection(): SelItem[] {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; }
}
export function setSelection(items: SelItem[]) {
  try { localStorage.setItem(KEY, JSON.stringify(items.slice(0, 40))); } catch { /* stockage indisponible */ }
  document.dispatchEvent(new CustomEvent('selection:change', { detail: items }));
}
export function hasItem(type: string, id: string) { return getSelection().some((i) => i.type === type && i.id === id); }
export function toggleItem(item: SelItem): boolean {
  const s = getSelection();
  const idx = s.findIndex((i) => i.type === item.type && i.id === item.id);
  if (idx >= 0) { s.splice(idx, 1); setSelection(s); return false; }
  s.push(item); setSelection(s); return true;
}
export function removeItem(type: string, id: string) { setSelection(getSelection().filter((i) => !(i.type === type && i.id === id))); }
