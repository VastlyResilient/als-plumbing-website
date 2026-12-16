/* Service-area map: plays once when it is 45% in view (settle, outline draws, the lit area fades up, pins drop, smaller towns appear).
   Web Animations with fill:backwards; nothing keeps running afterwards. */
(() => {
  document.querySelectorAll('.amap').forEach(amap => {
    const $$ = s => [...amap.querySelectorAll(s)], EASE = 'cubic-bezier(.16,1,.3,1)';
    const play = () => { amap.classList.add('on'); const o = { easing: EASE, fill: 'backwards' };
      $$('img').forEach(i => i.animate([{ transform: 'scale(1.08)' }, { transform: 'none' }], { ...o, duration: 2600 }));
      amap.querySelector('.am-trace').animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 1500, delay: 150, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'backwards' });
      amap.querySelector('.am-lit').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1200, delay: 1100, easing: 'ease-out', fill: 'backwards' });
      $$('.pin').forEach((g, i) => g.animate([{ opacity: 0, transform: 'translateY(-22px)' }, { opacity: 1, transform: 'none' }], { ...o, duration: 650, delay: 2000 + i * 120 }));
      $$('.am-minor').forEach((g, i) => g.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 2900 + i * 60, easing: 'ease-out', fill: 'backwards' })); };
    new IntersectionObserver((es, ob) => { if (!es[0].isIntersecting) return; ob.disconnect(); play(); }, { threshold: .45 }).observe(amap);
  });
})();
