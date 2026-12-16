// "Ask Al's": website chat for Al's Plumbing. Answers stream from the Al's Plumbing assistant server (Railway,
// agent/server), which holds the OpenRouter key, the rules and the checked facts. Nothing here can change what the
// assistant knows. The conversation is kept for this tab only. It cannot book anything: it points to Call, Text and Book.
//
// The page carries one empty box and this script:
//   <div class="assist" data-api="https://als-plumbing-assistant-production.up.railway.app"></div>
//   <script src="/js/assist.js" defer></script>
// If the box is empty, the button and panel are built here (so the markup can't drift); the site's CSS styles them.
// Optional: data-base="/sub/path/" (site root for the Book link; default: worked out from this script's address),
// data-after=".hero" (the floating button shows once this element scrolls away), and [data-assist] on any other
// element (for example an "Ask Al's" link in the footer) to open the panel.
(() => {
  const d = document, me = d.currentScript, box = d.querySelector('.assist'); if (!box) return;
  const API = (box.dataset.api || 'https://als-plumbing-assistant-production.up.railway.app').replace(/\/+$/, '');
  // BASE comes from this script's own address (/js/assist.js -> /), so links also work on a test copy under a sub-path
  const BASE = (box.dataset.base || (me && me.src ? new URL('..', me.src).pathname : '/')).replace(/\/?$/, '/');
  const LABEL = "Ask Al's", phone = '(203) 298-3856', tel = 'tel:+12032983856', sms = 'sms:+12032983856';

  const ic = p => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${p}</svg>`;
  const I = {
    chat: '<path d="M21 12a8.5 8.5 0 0 1-12.4 7.5L3 21l1.6-5A8.5 8.5 0 1 1 21 12z"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    send: '<path d="M22 2 11 13"/><path d="m22 2-7 20-4-9-9-4z"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
    text: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    book: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/><path d="m9 16 2 2 4-4"/>'
  };
  if (!box.querySelector('.assist-panel')) box.innerHTML = `
  <button type="button" class="assist-fab" aria-controls="assist-panel" aria-expanded="false" aria-label="${LABEL}: ask a question"><span>${LABEL}</span><i>${ic(I.chat)}</i></button>
  <section class="assist-panel" id="assist-panel" role="dialog" aria-labelledby="assist-h" hidden>
    <header class="assist-hd"><div><h2 id="assist-h">${LABEL}</h2><p>AI assistant · answers from Al’s Plumbing’s checked information</p></div><button type="button" class="assist-x" aria-label="Close chat">${ic(I.x)}</button></header>
    <div class="assist-log" aria-live="polite"></div>
    <div class="assist-chips" aria-label="Suggested questions"></div>
    <form class="assist-form"><textarea id="assist-q" rows="1" maxlength="1000" placeholder="Ask about your plumbing" enterkeyhint="send" aria-label="Your question"></textarea><button type="submit" aria-label="Send question">${ic(I.send)}</button></form>
    <div class="assist-acts"><a href="${tel}">${ic(I.phone)}Call</a><a href="${sms}">${ic(I.text)}Text</a><a href="${BASE}book/">${ic(I.book)}Book</a></div>
  </section>`;

  const panel = box.querySelector('.assist-panel'), log = box.querySelector('.assist-log'), form = box.querySelector('.assist-form'), q = form.querySelector('textarea');
  const chips = box.querySelector('.assist-chips'), fab = box.querySelector('.assist-fab'), openers = [fab, ...d.querySelectorAll('[data-assist]')].filter(Boolean);
  const HELLO = `Hi! I can answer questions about Al's Plumbing: our services, the towns we cover, the $195 maintenance plan, free estimates and our licenses. If I don't know something, I'll say so and point you to the team at ${phone}. I can't book visits myself: use Book online or call.`;
  const SUGGEST = ['Do you serve my town?', 'What does the $195 plan include?', 'Do you give free estimates?', 'Are you licensed?', 'Water on my basement floor'];
  let msgs = []; try { msgs = JSON.parse(sessionStorage.getItem('als-chat') || '[]'); } catch (e) {}
  const save = () => { try { sessionStorage.setItem('als-chat', JSON.stringify(msgs.slice(-20))); } catch (e) {} };

  // safe, small formatter: escape everything, then add bold, lists, and links for the phone, Book online and the licence lookup
  const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const links = s => s
    .replace(/\s*\(\/book\/?\)/g, '')
    .replace(/\(203\) 298-3856/g, `<a href="${tel}">${phone}</a>`)
    .replace(/\b(Book online|Book Online)( page)?/g, m => `<a href="${BASE}book/">${m}</a>`)
    .replace(/\belicense\.ct\.gov\b/g, m => `<a href="https://www.elicense.ct.gov/lookup/licenselookup.aspx" target="_blank" rel="noopener">${m}</a>`);
  const fmt = t => { const lines = esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').split('\n'); let html = '', list = null;
    for (const raw of lines) { const l = raw.trim(); const m = l.match(/^(?:[-*•]|\d+\.)\s+(.*)$/);
      if (m) { const tag = /^\d/.test(l) ? 'ol' : 'ul'; if (list !== tag) { if (list) html += `</${list}>`; html += `<${tag}>`; list = tag; } html += `<li>${links(m[1])}</li>`; continue; }
      if (list) { html += `</${list}>`; list = null; } if (l) html += `<p>${links(l)}</p>`; }
    if (list) html += `</${list}>`; return html; };

  const bubble = (role, text) => { const el = d.createElement('div'); el.className = 'am ' + role; el.innerHTML = role === 'user' ? `<p>${esc(text)}</p>` : fmt(text); log.appendChild(el); log.scrollTop = log.childElementCount > 1 ? log.scrollHeight : 0; return el; };
  const renderAll = () => { log.replaceChildren(); bubble('bot', HELLO); msgs.forEach(m => bubble(m.role === 'user' ? 'user' : 'bot', m.content)); chips.hidden = msgs.length > 0; };
  SUGGEST.forEach(s => { const b = d.createElement('button'); b.type = 'button'; b.textContent = s; b.addEventListener('click', () => ask(s)); chips.appendChild(b); });

  let busy = false;
  async function ask(text) {
    text = text.trim(); if (!text || busy) return; busy = true; chips.hidden = true; form.classList.add('busy');
    msgs.push({ role: 'user', content: text }); bubble('user', text); save();
    const out = bubble('bot', ''); out.classList.add('typing'); out.innerHTML = '<span class="dots" aria-label="Typing"><i></i><i></i><i></i></span>';
    let got = '';
    try {
      const r = await fetch(API + '/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: msgs }) });
      if (!r.ok) { let t = ''; try { t = (await r.json()).text; } catch (e) {} throw new Error(t || 'HTTP ' + r.status); }
      const rd = r.body.getReader(), dec = new TextDecoder();
      for (;;) { const { done, value } = await rd.read(); if (done) break; got += dec.decode(value, { stream: true });
        const cut = got.lastIndexOf('\u001e'); if (cut >= 0) got = got.slice(cut + 1); // the assistant looked something up: replace the half-answer
        if (!got.trim()) { out.classList.add('typing'); out.innerHTML = '<span class="dots" aria-label="Looking that up"><i></i><i></i><i></i></span>'; continue; }
        out.classList.remove('typing'); out.innerHTML = fmt(got); log.scrollTop = log.scrollHeight; }
    } catch (e) { got = (e && e.message && !/^HTTP|Failed to fetch|NetworkError|Load failed/i.test(e.message)) ? e.message : `I can't reach the assistant right now. Please call or text the team at ${phone}.`; }
    if (!got.trim()) got = `Sorry, I don't have an answer for that. Please call or text the team at ${phone}.`;
    out.classList.remove('typing'); out.innerHTML = fmt(got); msgs.push({ role: 'assistant', content: got }); save();
    busy = false; form.classList.remove('busy'); log.scrollTop = log.scrollHeight;
  }
  form.addEventListener('submit', e => { e.preventDefault(); const t = q.value; q.value = ''; grow(); ask(t); });
  q.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } });
  const grow = () => { q.style.height = 'auto'; q.style.height = Math.min(q.scrollHeight, 120) + 'px'; }; q.addEventListener('input', grow);

  // open the connection to the assistant as soon as someone shows interest, so the first answer doesn't wait for a handshake
  let warmed = 0; const warm = () => { if (Date.now() - warmed < 60000) return; warmed = Date.now(); fetch(API + '/health', { mode: 'cors' }).catch(() => {}); };
  openers.forEach(o => ['pointerenter', 'touchstart', 'focus'].forEach(t => o.addEventListener(t, warm, { passive: true })));
  let lastFocus = null; const phoneW = matchMedia('(max-width: 809.98px)');
  const setOpen = on => { panel.hidden = !on; box.classList.toggle('open', on); d.body.classList.toggle('assist-on', on && phoneW.matches);
    openers.forEach(o => o.setAttribute('aria-expanded', on));
    if (on) { warm(); lastFocus = d.activeElement; if (!log.childElementCount) renderAll(); setTimeout(() => q.focus({ preventScroll: true }), 60); log.scrollTop = log.childElementCount > 1 ? log.scrollHeight : 0; } else if (lastFocus) lastFocus.focus(); };
  openers.forEach(o => o.addEventListener('click', e => { e.preventDefault(); setOpen(panel.hidden); }));
  box.querySelector('.assist-x').addEventListener('click', () => setOpen(false));
  d.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) setOpen(false); });

  // the floating button appears once the first screen has scrolled away, like the call/book bar (no pop-ups on the first screen)
  const first = d.querySelector(box.dataset.after || '.hero, .phead');
  if (first && fab) new IntersectionObserver(es => es.forEach(en => fab.classList.toggle('show', !en.isIntersecting)), { rootMargin: '-80px 0px 0px 0px' }).observe(first); else if (fab) fab.classList.add('show');
})();
