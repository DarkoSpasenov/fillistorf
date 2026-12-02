/**
 * Mise en forme des horaires à partir de stores.json.
 * Aucune logique « ouvert maintenant » : les dates de bascule été/hiver et les jours fériés
 * ne sont pas publiés (voir CLIENT-VALIDATION.md). Si 'seasonDates' est renseigné plus tard,
 * un statut pourra être calculé ici.
 */
import type { Lang } from './routes';
import { t } from './i18n';

export interface HourRow { season: string; days: number[]; slots: string[][] }

function dayRange(days: number[], lang: Lang): string {
  const names = t(lang).common.days;
  if (days.length === 1) return names[days[0]];
  const contiguous = days.every((d, i) => i === 0 || d === days[i - 1] + 1);
  if (contiguous) return lang === 'fr' ? `${names[days[0]]} – ${names[days[days.length - 1]]}`.replace(/^./, (c) => c.toUpperCase()) : `${names[days[0]]} – ${names[days[days.length - 1]]}`;
  return days.map((d) => names[d]).join(', ');
}

export function slotsText(slots: string[][], lang: Lang): string {
  if (!slots.length) return t(lang).common.closed;
  return slots.map(([a, b]) => `${a}–${b}`).join(' / ');
}

/** Regroupe par saison : [{ season, rows: [{ label, text }] }] */
export function groupHours(hours: HourRow[], lang: Lang) {
  const c = t(lang).common;
  const seasons = Array.from(new Set(hours.map((h) => h.season)));
  const seasonal = seasons.includes('winter') || seasons.includes('summer');
  const order = seasonal ? ['winter', 'summer'] : ['all'];
  return order.map((s) => {
    const rows = hours.filter((h) => h.season === s || h.season === 'all')
      .sort((a, b) => a.days[0] - b.days[0])
      .map((h) => ({ label: dayRange(h.days, lang), text: slotsText(h.slots, lang) }));
    rows.push({ label: c.days[0], text: c.closed });
    return { season: s, title: s === 'winter' ? c.winter : s === 'summer' ? c.summer : c.allYear, rows };
  });
}

export function hoursSpec(hours: HourRow[]) {
  // Schema.org : uniquement les horaires valables toute l'année (pas de dates de saison connues).
  const map = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return hours.filter((h) => h.season === 'all' && h.slots.length).flatMap((h) =>
    h.slots.map(([opens, closes]) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: h.days.map((d) => map[d]), opens, closes })));
}
