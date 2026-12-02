import fr from '../data/translations/fr.json';
import de from '../data/translations/de.json';
import type { Lang } from './routes';

export type Dict = typeof fr;
const dicts: Record<Lang, Dict> = { fr, de: de as Dict };
export const t = (lang: Lang): Dict => dicts[lang];

/** Sélectionne la valeur localisée d'un objet { fr, de }. */
export function L<T>(v: { fr: T; de: T } | undefined | null, lang: Lang): T | undefined {
  return v ? v[lang] : undefined;
}

export function formatDate(iso: string | null, lang: Lang): string | null {
  if (!iso) return null;
  const d = new Date(iso + 'T12:00:00Z');
  return d.toLocaleDateString(lang === 'fr' ? 'fr-CH' : 'de-CH', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Zurich' });
}
