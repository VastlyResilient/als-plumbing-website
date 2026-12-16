/* Al's Plumbing inner pages: menu, the home's timed sideways reveals, word-by-word statements, accordions,
   the guide contents rail, the gallery kinds and link prefetch. One-shot transitions only: nothing loops, nothing draws at rest. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;

  /* menu (same behaviour as the home page) */
  const burger = $('#burger');
  const setMenu = open => { root.classList.toggle('menu-open', open); burger.setAttribute('aria-expanded', open); burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu'); };
  if (burger) {
    burger.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
    $('#scrim').addEventListener('click', () => setMenu(false));
    $$('#menu a').forEach(a => a.addEventListener('click', () => setMenu(false)));
    addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  }

  /* hero: words stack in by themselves once the font is ready (first frame = header + curtain) */
  const hero = $('.ihero');
  if (hero) {
    $$('.ri', hero).forEach((el, i) => el.style.setProperty('--d', Math.min(i * .14, .5).toFixed(2) + 's'));
    const go = () => requestAnimationFrame(() => hero.classList.add('in'));
    if (document.fonts && document.fonts.ready) Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 500))]).then(go); else go();
  }

  /* statements: split into words (the accent word is marked in the markup with data-acc) */
  $$('.statement').forEach(st => {
    const acc = (st.dataset.acc || '').toLowerCase();
    st.innerHTML = st.textContent.trim().split(/\s+/).map((w, i) => `<span class="w${acc && w.toLowerCase().replace(/[^a-z']/g, '') === acc ? ' acc' : ''}" style="transition-delay:${Math.min(i * .016, .45).toFixed(3)}s">${w}</span>`).join(' ');
  });

  /* timed stacked reveals: reaching a group starts its items sliding in one after another; scrolling back above resets it */
  const groups = $$('[data-rv],.statement,.tl,.bd');
  groups.forEach(el => {
    if (!el.matches('[data-rv]')) return;
    const items = $$('.ri', el), gap = +(el.dataset.gap || .12), n = items.length, g = n > 1 ? Math.min(gap, .5 / (n - 1)) : 0;
    items.forEach((it, i) => it.style.setProperty('--d', (i * g).toFixed(2) + 's'));
  });
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) e.target.classList.add('in');
    else if (e.boundingClientRect.top > 0) e.target.classList.remove('in');
  }), { rootMargin: '0px 0px -10% 0px' });
  groups.forEach(el => io.observe(el));

  /* timeline steps light up as they reach the middle of the screen; the red line follows */
  $$('.tl').forEach(tl => {
    const steps = $$('.step', tl), fill = $('.fill', tl);
    const sio = new IntersectionObserver(es => es.forEach(e => {
      e.target.classList.toggle('in', e.isIntersecting || e.boundingClientRect.top < 0);
      const lit = steps.filter(s => s.classList.contains('in')).length;
      if (fill) fill.style.transform = `scaleY(${steps.length ? lit / steps.length : 0})`;
    }), { rootMargin: '0px 0px -45% 0px' });
    steps.forEach(s => sio.observe(s));
  });

  /* accordions */
  $$('.qa button').forEach(b => b.addEventListener('click', () => { const q = b.parentElement, open = !q.classList.contains('open'); q.classList.toggle('open', open); b.setAttribute('aria-expanded', open); }));

  /* guide contents rail: the heading in view is marked */
  const toc = $$('.toc a');
  if (toc.length) {
    const map = new Map(toc.map(a => [a.getAttribute('href').slice(1), a]));
    const tio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { toc.forEach(a => a.classList.remove('on')); const a = map.get(e.target.id); if (a) a.classList.add('on'); } }), { rootMargin: '-20% 0px -70% 0px' });
    $$('.art-body h2[id]').forEach(h => tio.observe(h));
  }

  /* gallery: one kind open at a time; four jobs, then "Show all" */
  const kinds = $$('.kind');
  if (kinds.length) {
    const show = id => { kinds.forEach(k => k.setAttribute('aria-selected', k.dataset.k === id)); $$('.gk').forEach(p => { p.hidden = p.id !== 'k-' + id; }); };
    kinds.forEach(k => k.addEventListener('click', () => { show(k.dataset.k); history.replaceState(null, '', '#' + k.dataset.k); }));
    const h = location.hash.slice(1); if (h && kinds.some(k => k.dataset.k === h)) show(h);
    $$('.gmore button').forEach(b => b.addEventListener('click', () => { const p = b.closest('.gk'); $$('.gjob[hidden]', p).forEach(j => j.hidden = false); b.parentElement.remove(); }));
  }

  /* footer word: the rail's wordmark, fit to the footer's width (as on the home page) */
  const fw = $('.foot-word'), fi = fw && $('.ri', fw);
  const fitFoot = () => { if (!fw) return; fw.style.fontSize = '100px'; const ww = fi.getBoundingClientRect().width || 1; fw.style.fontSize = Math.min(220, 100 * fw.clientWidth / ww).toFixed(2) + 'px'; };
  fitFoot(); addEventListener('resize', fitFoot); if (document.fonts) document.fonts.ready.then(fitFoot);

  /* images: decode a screen or two before they arrive */
  const pre = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; const im = e.target; pre.unobserve(im); if (im.loading === 'lazy') im.loading = 'eager'; if (im.decode) im.decode().catch(() => {}); }), { rootMargin: '1600px 0px' });
  $$('img[loading="lazy"]').forEach(im => pre.observe(im));

  /* pages prefetched on hover or touch */
  const done = new Set();
  const pf = e => { const a = e.target.closest && e.target.closest('a[href]'); if (!a || a.origin !== location.origin || done.has(a.pathname) || a.pathname === location.pathname) return; done.add(a.pathname); const l = document.createElement('link'); l.rel = 'prefetch'; l.href = a.pathname; document.head.appendChild(l); };
  addEventListener('pointerover', pf, { passive: true }); addEventListener('touchstart', pf, { passive: true });
})();
