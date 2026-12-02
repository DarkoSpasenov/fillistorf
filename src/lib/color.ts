/** Utilitaires couleur côté compilation (contraste WCAG). */
export function luminance(hex: string): number {
  const n = parseInt(hex.replace('#', ''), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
  return .2126 * r + .7152 * g + .0722 * b;
}
export function contrast(a: string, b: string): number { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); }
/** Encre (noir carbone ou blanc) offrant le meilleur contraste sur un fond donné. */
export function inkOn(bg: string): string { return contrast(bg, '#FFFFFF') >= contrast(bg, '#171717') ? '#FFFFFF' : '#171717'; }
