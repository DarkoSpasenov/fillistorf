/**
 * Envoi progressif des formulaires (contact, candidature).
 * Sans JavaScript, le formulaire est posté normalement vers le script PHP, qui renvoie une page de résultat.
 * Avec JavaScript : validation côté client (le serveur revalide tout), envoi via fetch, message de résultat réel.
 * Un succès n'est jamais affiché sans réponse { status: 'sent' } du serveur.
 */
type Msg = Record<string, string>;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function initForm(form: HTMLFormElement) {
  const M: Msg = JSON.parse(form.dataset.msg || '{}');
  const out = form.querySelector<HTMLElement>('[data-form-status]')!;
  const btn = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const ts = form.querySelector<HTMLInputElement>('input[name="ts"]');
  if (ts) ts.value = String(Date.now());
  form.setAttribute('novalidate', '');

  const setErr = (el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, msg: string | null) => {
    const box = form.querySelector<HTMLElement>(`[data-err-for="${el.name}"]`);
    if (msg) { el.setAttribute('aria-invalid', 'true'); if (box) { box.textContent = msg; box.hidden = false; } }
    else { el.removeAttribute('aria-invalid'); if (box) { box.textContent = ''; box.hidden = true; } }
  };
  const check = (el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement): string | null => {
    if (el instanceof HTMLInputElement && el.type === 'checkbox') return el.required && !el.checked ? M.errConsent : null;
    if (el instanceof HTMLInputElement && el.type === 'file') {
      const f = el.files?.[0];
      if (!f) return el.required ? M.errFile : null;
      const pdf = f.type === 'application/pdf' || /\.pdf$/i.test(f.name);
      return pdf && f.size <= 5 * 1024 * 1024 ? null : M.errFile;
    }
    const v = el.value.trim();
    if (el.required && !v) return M.errRequired;
    if (el instanceof HTMLInputElement && el.type === 'email' && v && !EMAIL.test(v)) return M.errEmail;
    return null;
  };
  const fields = () => [...form.querySelectorAll<HTMLInputElement>('input[name]:not([type="hidden"]):not(.hp input), select[name], textarea[name]')].filter((el) => !el.closest('.hp'));
  fields().forEach((el) => el.addEventListener(el.type === 'checkbox' || el.type === 'file' ? 'change' : 'blur', () => { if (el.getAttribute('aria-invalid') || el.type === 'file') setErr(el, check(el)); }));

  const show = (kind: 'ok' | 'warn' | 'err', text: string) => { out.hidden = false; out.className = `form-status form-status--${kind}`; out.textContent = text; out.focus(); };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    let first: HTMLElement | null = null;
    for (const el of fields()) { const m = check(el); setErr(el, m); if (m && !first) first = el; }
    if (first) { show('err', M.invalid); first.focus(); return; }
    if (form.dataset.formsOff) { show('warn', M.disabled); return; }
    btn.disabled = true; const label = btn.textContent; btn.textContent = M.sending;
    try {
      const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' }, credentials: 'same-origin' });
      let data: { status?: string; fields?: Record<string, string> } = {};
      try { data = await res.json(); } catch { data = {}; }
      if (res.ok && data.status === 'sent') { show('ok', M.success); form.reset(); if (ts) ts.value = String(Date.now()); form.dispatchEvent(new CustomEvent('form:sent')); }
      else if (data.status === 'disabled') show('warn', M.disabled);
      else if (data.status === 'rate' || res.status === 429) show('err', M.rate);
      else if (data.status === 'invalid') {
        for (const [name, code] of Object.entries(data.fields || {})) { const el = form.elements.namedItem(name) as HTMLInputElement | null; if (el) setErr(el, M[code] || M.errRequired); }
        show('err', M.invalid);
      } else show('err', M.error);
    } catch { show('err', M.error); }
    finally { btn.disabled = false; btn.textContent = label; }
  });
}
