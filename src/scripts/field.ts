/** Progression de tracé des lignes du terrain, liée au défilement (sans détournement du scroll). */
export function initField(root: ParentNode = document) {
  const fields = root.querySelectorAll<SVGSVGElement>('[data-field]');
  if (!fields.length) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  fields.forEach((svg) => {
    const host = (svg.closest('[data-field-host]') as HTMLElement) || svg;
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = host.getBoundingClientRect(); const vh = window.innerHeight;
      const p = Math.min(1, Math.max(0, (vh - r.top) / (r.height * .9 + vh * .35)));
      svg.style.setProperty('--p', p.toFixed(3));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) window.addEventListener('scroll', onScroll, { passive: true });
      else window.removeEventListener('scroll', onScroll);
      update();
    });
    svg.style.setProperty('--p', '0'); io.observe(host); update();
  });
}
