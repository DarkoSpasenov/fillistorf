/**
 * Comportements globaux : header, mega-menu, navigation mobile, recherche, révélations,
 * sélection, copie. Aucune dépendance externe.
 */
import { getSelection, toggleItem, hasItem } from './selection';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Header : solide après le hero, masqué en descendant, visible en remontant */
const hdr = document.querySelector<HTMLElement>('[data-header]');
if (hdr) {
  let lastY = window.scrollY;
  let ticking = false;
  const solidAfter = () => (document.querySelector('[data-hero]') ? window.innerHeight * 0.6 : 10);
  const update = () => {
    const y = window.scrollY;
    hdr.classList.toggle('is-solid', y > solidAfter());
    const menuOpen = hdr.classList.contains('is-mega');
    hdr.classList.toggle('is-hidden', !menuOpen && y > 420 && y > lastY + 4);
    if (y < lastY - 4 || y < 420) hdr.classList.remove('is-hidden');
    lastY = y; ticking = false;
  };
  window.addEventListener('scroll', () => { if (!ticking) { requestAnimationFrame(update); ticking = true; } }, { passive: true });
  hdr.addEventListener('focusin', () => hdr.classList.remove('is-hidden'));
  update();
}

/* ---------- Mega-menu : ouverture au survol (desktop) et au clavier/clic */
const trigger = document.querySelector<HTMLAnchorElement>('[data-mega-trigger]');
const mega = document.querySelector<HTMLElement>('[data-mega]');
if (trigger && mega && hdr) {
  let closeTimer = 0;
  const open = () => { window.clearTimeout(closeTimer); mega.hidden = false; trigger.setAttribute('aria-expanded', 'true'); hdr.classList.add('is-mega'); };
  const close = () => { mega.hidden = true; trigger.setAttribute('aria-expanded', 'false'); hdr.classList.remove('is-mega'); };
  const later = () => { closeTimer = window.setTimeout(close, 220); };
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  trigger.addEventListener('mouseenter', () => fine.matches && open());
  trigger.addEventListener('mouseleave', () => fine.matches && later());
  mega.addEventListener('mouseenter', () => window.clearTimeout(closeTimer));
  mega.addEventListener('mouseleave', later);
  trigger.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === ' ') { e.preventDefault(); open(); mega.querySelector<HTMLElement>('a')?.focus(); }
  });
  mega.addEventListener('focusout', (e) => { if (!mega.contains(e.relatedTarget as Node) && e.relatedTarget !== trigger) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !mega.hidden) { close(); trigger.focus(); } });
}

/* ---------- Navigation mobile */
const mnav = document.querySelector<HTMLElement>('[data-mobile-nav]');
const burger = document.querySelector<HTMLButtonElement>('[data-menu-open]');
if (mnav && burger) {
  mnav.querySelectorAll<HTMLElement>('.mnav__list li').forEach((li, i) => li.style.setProperty('--i', String(i)));
  const openNav = () => {
    mnav.hidden = false; requestAnimationFrame(() => mnav.classList.add('is-open'));
    burger.setAttribute('aria-expanded', 'true'); document.body.style.overflow = 'hidden';
    mnav.querySelector<HTMLElement>('[data-menu-close]')?.focus();
  };
  const closeNav = () => {
    mnav.classList.remove('is-open'); mnav.hidden = true; burger.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = ''; burger.focus();
  };
  burger.addEventListener('click', openNav);
  mnav.querySelector('[data-menu-close]')?.addEventListener('click', closeNav);
  mnav.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeNav();
    if (e.key === 'Tab') { // piège à focus
      const f = Array.from(mnav.querySelectorAll<HTMLElement>('a,button')).filter((el) => el.offsetParent !== null);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });
  window.matchMedia('(min-width: 1180px)').addEventListener('change', (m) => { if (m.matches && !mnav.hidden) closeNav(); });
}

/* ---------- Recherche instantanée (index statique généré à la compilation) */
const dlg = document.querySelector<HTMLDialogElement>('[data-search-dialog]');
if (dlg) {
  const input = dlg.querySelector<HTMLInputElement>('[data-search-input]')!;
  const list = dlg.querySelector<HTMLUListElement>('[data-search-results]')!;
  const status = dlg.querySelector<HTMLElement>('[data-search-status]')!;
  let index: { k: string; t: string; s: string; u: string; w: string }[] | null = null;
  const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const load = async () => { if (!index) { try { index = await (await fetch(dlg.dataset.index!)).json(); } catch { index = []; } } };
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
  const render = () => {
    const q = norm(input.value.trim());
    if (!q || !index) { list.innerHTML = ''; status.textContent = ''; return; }
    const terms = q.split(/\s+/);
    const res = index.map((r) => {
      const hay = norm(`${r.t} ${r.s} ${r.w}`); const title = norm(r.t);
      if (!terms.every((t) => hay.includes(t))) return null;
      return { r, score: terms.reduce((a, t) => a + (title.startsWith(t) ? 6 : title.includes(t) ? 3 : 1), 0) };
    }).filter(Boolean).sort((a, b) => b!.score - a!.score).slice(0, 12) as { r: typeof index[0] }[];
    list.innerHTML = res.length
      ? res.map(({ r }) => `<li><a href="${esc(r.u)}"><span class="k">${esc(r.k)}</span><span class="t">${esc(r.t)}</span>${r.s ? `<span class="s">${esc(r.s)}</span>` : ''}</a></li>`).join('')
      : `<li class="empty">${esc(list.dataset.empty || '')}</li>`;
    status.textContent = `${res.length}`;
  };
  document.querySelectorAll('[data-search-open]').forEach((b) => b.addEventListener('click', async () => {
    const m = document.querySelector<HTMLElement>('[data-mobile-nav]');
    if (m && !m.hidden) { m.hidden = true; document.body.style.overflow = ''; }
    dlg.showModal(); input.focus(); await load(); render();
  }));
  dlg.querySelector('[data-search-close]')?.addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  input.addEventListener('input', render);
  document.addEventListener('keydown', (e) => {
    if ((e.key === '/' && !/input|textarea|select/i.test((e.target as HTMLElement).tagName)) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
      e.preventDefault(); (document.querySelector('[data-search-open]') as HTMLElement)?.click();
    }
  });
}

/* ---------- Révélations au défilement (variées par data-reveal, sans détournement du scroll) */
const revealEls = document.querySelectorAll<HTMLElement>('[data-reveal]');
if (reduced || !('IntersectionObserver' in window)) revealEls.forEach((el) => el.classList.add('is-in'));
else {
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { const el = e.target as HTMLElement; el.style.transitionDelay = `${el.dataset.delay || 0}ms`; el.classList.add('is-in'); io.unobserve(el); }
  }), { rootMargin: '0px 0px -6% 0px', threshold: 0 });
  revealEls.forEach((el) => io.observe(el));
}

/* ---------- Sélection (badge header + boutons d'ajout) */
const refreshSel = () => {
  const n = getSelection().length;
  document.querySelectorAll<HTMLElement>('[data-selection-link]').forEach((a) => { a.hidden = n === 0; });
  document.querySelectorAll<HTMLElement>('[data-selection-count]').forEach((c) => { c.textContent = String(n); });
  document.querySelectorAll<HTMLButtonElement>('[data-select-toggle]').forEach((b) => {
    const on = hasItem(b.dataset.type!, b.dataset.id!);
    b.setAttribute('aria-pressed', String(on));
    const lbl = b.querySelector('[data-label]'); if (lbl) lbl.textContent = on ? b.dataset.on! : b.dataset.off!;
  });
};
document.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-select-toggle]');
  if (!b) return;
  toggleItem({ type: b.dataset.type as 'product', id: b.dataset.id!, label: b.dataset.label!, meta: b.dataset.meta });
});
document.addEventListener('selection:change', refreshSel);
window.addEventListener('storage', refreshSel);
refreshSel();

/* ---------- Copie dans le presse-papiers */
document.addEventListener('click', async (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-copy]');
  if (!b) return;
  try { await navigator.clipboard.writeText(b.dataset.copy!); const o = b.textContent; b.textContent = b.dataset.copied || '✓'; setTimeout(() => (b.textContent = o), 1400); } catch { /* refus du navigateur */ }
});

/* Repliables : ouverts sur grand écran, fermés sur mobile (moins à faire défiler) */
if (matchMedia('(min-width: 1024px)').matches) {
  document.querySelectorAll<HTMLDetailsElement>('details[data-wide-open]').forEach((el) => { el.open = true; });
}
if (/[?&](u|m|s|i)=/.test(location.search)) {
  document.querySelectorAll<HTMLDetailsElement>('.cat__more').forEach((el) => { el.open = true; });
}
