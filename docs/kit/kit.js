/* The frame round every project page: the list of pages, search, the guided tour, day and
   night, and the links between projects. A page is a <section class="page"> in the HTML;
   whatever moves on it is a widget, mounted the first time the page is opened.

     start({ id: 'speech-to-sign', name: 'Speech to sign', home: '../', widgets: { hero(root, page) { … } } })

   Each section has: id, data-group, data-title, data-keys (extra search words), data-try (one thing to try).
   Put a widget where you want it with <div data-w="hero"></div>. */

import { h, s, swap, pct, hideTip, icon } from './dom.js';
import { portrait } from './cast.js';

export * from './dom.js';
export * from './cast.js';

const PROJECTS = (home) => [
  ['dspy-rag', 'dspy-rag', 'https://singhniku.github.io/dspy-rag/'],
  ['lab', 'Agent Reliability Lab', 'https://singhniku.github.io/agent-reliability-lab/'],
  ['speech-to-sign', 'Speech to sign', `${home}projects/speech-to-sign.html`],
  ['scholar-bot', 'scholar-bot', `${home}projects/scholar-bot.html`],
];

/* Light, dark or the device's own. The choice is stored where the portfolio keeps its own. */
function theme(buttons) {
  const device = matchMedia('(prefers-color-scheme: dark)');
  let picked = null;
  const saved = () => { if (picked) return picked; try { return JSON.parse(localStorage.getItem('nikita-theme') || '{}'); } catch { return {}; } };
  const shade = () => {
    const t = saved(); const mode = t.mode || 'auto'; const custom = t.base === 'dark' ? 'dark' : 'light';
    const dark = mode === 'dark' || (mode === 'custom' && custom === 'dark') || (mode === 'auto' && device.matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.v === (mode === 'custom' ? custom : mode)));
    document.dispatchEvent(new Event('themechange'));
  };
  for (const b of buttons) b.addEventListener('click', () => { picked = { ...saved(), mode: b.dataset.v }; try { localStorage.setItem('nikita-theme', JSON.stringify(picked)); } catch { /* storage is off */ } shade(); });
  device.addEventListener('change', shade);
  addEventListener('storage', () => { picked = null; shade(); });
  shade();
}

export function start({ id, name, home = '../', widgets = {}, arts = {}, extra = [] }) {
  const main = document.getElementById('main');
  const pages = [...document.querySelectorAll('.page')];
  const store = { get: () => { try { return localStorage.getItem(`pages-${id}`) || ''; } catch { return ''; } }, set: (v) => { try { localStorage.setItem(`pages-${id}`, v); } catch { /* private mode */ } } };

  /* ---------- the frame ---------- */
  const brand = () => h('a', { class: 'brand', href: `#${pages[0].id}` }, h('span', { class: 'brandlamp', 'aria-hidden': 'true' }), name);
  const menu = h('button', { class: 'iconbtn', type: 'button', 'aria-label': 'Open the list of pages', 'aria-expanded': 'false', 'aria-controls': 'rail' }, s('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, s('path', { d: 'M4 7h16M4 12h16M4 17h16' })));
  const search = h('input', { type: 'search', placeholder: 'Search these pages', 'aria-label': 'Search these pages', autocomplete: 'off' });
  const nav = h('nav', { 'aria-label': 'Pages' });
  const fill = h('i'); const seenText = h('span');
  const modes = [['dark', 'Dark'], ['light', 'Light'], ['auto', 'Auto']].map(([v, t]) => h('button', { type: 'button', 'data-v': v }, t));
  const tourButton = () => h('button', { class: 'btn tourstart', type: 'button', onclick: () => tour.start() }, 'Take the guided tour');
  const rail = h('aside', { class: 'rail', id: 'rail', 'aria-label': 'Pages' }, brand(), h('div', { class: 'search' }, search), nav,
    h('div', { class: 'railfoot' }, tourButton(),
      h('div', { class: 'meter' }, h('div', { class: 'meterbar' }, fill), seenText),
      h('div', { class: 'themes', role: 'group', 'aria-label': 'Day or night colors' }, modes),
      h('details', { class: 'more' }, h('summary', null, 'My other projects'), PROJECTS(home).filter(([k]) => k !== id).map(([, t, u]) => h('a', { href: u }, t))),
      extra.map(([t, u]) => h('a', { href: u, target: /\.pdf$/.test(u) ? '_blank' : null, rel: /\.pdf$/.test(u) ? 'noopener' : null }, t)),
      h('a', { class: 'back', href: `${home}#projects` }, icon('home'), 'Back to my portfolio')));
  const scrim = h('div', { class: 'scrim', hidden: true });
  const bar = h('div', { id: 'readbar', 'aria-hidden': 'true' });
  const skip = h('a', { class: 'skip', href: '#main', onclick: (e) => { e.preventDefault(); main.setAttribute('tabindex', '-1'); main.focus(); } }, 'Skip to the page');
  const pager = h('footer', { class: 'pager' });
  main.append(pager);
  document.body.prepend(bar, skip, h('div', { class: 'topbar' }, menu, brand()), rail, scrim);
  theme(modes);

  const setMenu = (open) => { document.body.classList.toggle('menu-open', open); scrim.hidden = !open; menu.setAttribute('aria-expanded', String(open)); };
  menu.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
  scrim.addEventListener('click', () => setMenu(false));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { setMenu(false); hideTip(); } });

  /* ---------- the list of pages, and search ---------- */
  const links = new Map(); let group = '';
  for (const p of pages) {
    if (p.dataset.group !== group) { group = p.dataset.group; nav.append(h('div', { class: 'navgroup' }, group)); }
    const a = h('a', { class: 'navlink', href: `#${p.id}` }, h('i', { 'aria-hidden': 'true' }), p.dataset.title);
    links.set(p.id, a); nav.append(a);
  }
  const none = h('p', { class: 'muted', hidden: true }, 'No page matches that.'); nav.append(none);
  search.addEventListener('input', () => {
    const words = search.value.toLowerCase().split(/\s+/).filter(Boolean); let shown = 0;
    for (const p of pages) { const text = `${p.dataset.title} ${p.dataset.keys || ''} ${p.textContent}`.toLowerCase(); const ok = words.every((w) => text.includes(w)); links.get(p.id).hidden = !ok; shown += ok ? 1 : 0; }
    for (const t of nav.querySelectorAll('.navgroup')) t.hidden = words.length > 0;
    none.hidden = shown > 0;
  });
  search.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const a = [...links.values()].find((x) => !x.hidden); if (a) location.hash = a.getAttribute('href'); } });

  /* ---------- one thing to try, under each opening line ---------- */
  for (const p of pages) {
    if (!p.dataset.try) continue;
    (p.querySelector('.lead') || p.querySelector('h1')).after(h('p', { class: 'try' }, portrait('head', 'happy', 34), h('span', null, h('b', null, 'Try this: '), p.dataset.try)));
  }

  /* ---------- opening a page ---------- */
  const mounted = new Set();
  const seen = new Set(store.get().split(',').filter((x) => pages.some((p) => p.id === x)));
  const now = () => Math.max(0, pages.findIndex((p) => p.classList.contains('on')));
  const go = (i) => { if (pages[i]) location.hash = `#${pages[i].id}`; };
  const step = (p, cls, text) => h('a', { class: cls, href: `#${p.id}` }, h('small', null, text), h('b', null, p.dataset.title));
  const show = () => {
    const page = pages.find((p) => p.id === location.hash.slice(1)) || pages[0]; const i = pages.indexOf(page);
    hideTip();
    const was = pages.find((p) => p.classList.contains('on') && p !== page);
    for (const p of pages) p.classList.toggle('on', p === page);
    was?.dispatchEvent(new Event('hidden'));
    for (const [k, a] of links) { if (k === page.id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }
    seen.add(page.id); store.set([...seen].join(','));
    for (const [k, a] of links) a.classList.toggle('seen', seen.has(k));
    fill.style.width = pct(seen.size / pages.length); seenText.textContent = `${seen.size} of ${pages.length} pages opened`;
    swap(pager, i > 0 ? step(pages[i - 1], 'prev', 'Previous') : null, i < pages.length - 1 ? step(pages[i + 1], 'next', 'Next') : null);
    if (!mounted.has(page.id)) {
      mounted.add(page.id);
      for (const el of page.querySelectorAll('[data-w]')) { try { widgets[el.dataset.w](el, page); } catch (e) { console.error(`widget ${el.dataset.w}`, e); } }
      for (const el of page.querySelectorAll('[data-art]')) el.append(arts[el.dataset.art]());
      for (const el of page.querySelectorAll('[data-tour]')) el.append(tourButton());
    }
    page.dispatchEvent(new Event('shown'));
    setMenu(false); scrollTo({ top: 0, behavior: 'instant' }); read(); tour.sync();
  };
  const read = () => { const room = document.documentElement.scrollHeight - innerHeight; bar.style.transform = `scaleX(${room > 0 ? Math.min(1, scrollY / room) : 0})`; };
  addEventListener('scroll', read, { passive: true });

  /* ---------- the guided tour ---------- */
  const tour = (() => {
    let on = false;
    const title = h('b'); const text = h('span'); const count = h('small');
    const back = h('button', { class: 'btn quiet', type: 'button', onclick: () => go(now() - 1) }, 'Back');
    const next = h('button', { class: 'btn', type: 'button', onclick: () => (now() === pages.length - 1 ? stop() : go(now() + 1)) }, 'Next');
    const box = h('div', { class: 'tour', hidden: true, role: 'region', 'aria-label': 'Guided tour' }, h('div', { class: 'tourface' }, portrait('robot', 'happy', 64)),
      h('div', { class: 'tourtext', 'aria-live': 'polite' }, title, text, count), h('div', { class: 'row' }, back, next), h('button', { class: 'tourclose', type: 'button', 'aria-label': 'End the tour', onclick: () => stop() }, '×'));
    document.body.append(box);
    const sync = () => { if (!on) return; const i = now(); title.textContent = pages[i].dataset.title; text.textContent = pages[i].dataset.try || ''; count.textContent = `Stop ${i + 1} of ${pages.length}`; back.disabled = i === 0; next.textContent = i === pages.length - 1 ? 'Finish' : 'Next'; };
    const stop = () => { on = false; box.hidden = true; document.body.classList.remove('touring'); };
    return { sync, start() { on = true; box.hidden = false; document.body.classList.add('touring'); setMenu(false); sync(); } };
  })();
  addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.target.closest?.('input, select, textarea, canvas, [role="slider"], [role="group"]')) return;
    if (e.key === 'ArrowRight') go(now() + 1);
    if (e.key === 'ArrowLeft') go(now() - 1);
  });

  addEventListener('hashchange', show);
  show();
  document.documentElement.dataset.ready = '1';
}

/** A diagram of boxes joined by running wires. lanes: [[title, [[icon, name, line, detail], …]], …] */
export function diagram(root, lanes, first = [0, 0]) {
  const info = h('div', { class: 'panel-info', 'aria-live': 'polite' }); const all = [];
  const board = h('div', { class: 'board' });
  lanes.forEach(([title, boxes], i) => {
    if (i) board.append(h('div', { class: 'vwire', 'aria-hidden': 'true' }));
    const row = h('div', { class: 'nodes' });
    boxes.forEach(([ic, name, line, detail], j) => {
      if (j) row.append(h('div', { class: 'hwire', 'aria-hidden': 'true' }));
      const b = h('button', { class: 'pnode', type: 'button', onclick: () => { for (const x of all) x.setAttribute('aria-pressed', String(x === b)); swap(info, h('h3', null, name), typeof detail === 'function' ? detail() : h('p', null, detail)); } }, icon(ic), h('b', null, name), h('small', null, line));
      all.push(b); row.append(b);
      if (i === first[0] && j === first[1]) queueMicrotask(() => b.click());
    });
    board.append(h('div', { class: 'lane' }, title ? h('p', { class: 'lane-title' }, title) : null, row));
  });
  board.append(info); root.append(board);
  return all;
}
