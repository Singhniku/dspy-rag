/* Small helpers for building the pages: elements, lamps, chips, tooltips, numbers. */

const q = new URLSearchParams(location.search);
export const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches || q.has('still');

const put = (el, kids) => el.append(...kids.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false));
export function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  put(el, kids);
  return el;
}
export function s(tag, attrs, ...kids) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v);
  }
  put(el, kids);
  return el;
}
/** Replace a box's contents, leaving out anything that is not there. */
export function swap(el, ...kids) { el.replaceChildren(); put(el, kids); }

/** A round lamp. The tick or cross keeps the meaning without colour. */
export function lamp(state, label) {
  const el = h('span', { class: 'lamp', role: 'img' }, s('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, s('path', { d: '' })));
  setLamp(el, state, label);
  return el;
}
export function setLamp(el, state, label) {
  el.classList.remove('ok', 'bad');
  if (state) el.classList.add(state);
  el.querySelector('path').setAttribute('d', state === 'bad' ? 'M7 7l10 10M17 7L7 17' : 'M5 12.5l4.5 4.5L19 7.5');
  el.setAttribute('aria-label', label || (state === 'ok' ? 'right' : state === 'bad' ? 'wrong' : 'not yet run'));
}

/** A row of pick-one buttons. options: [[value, text, colour?], …] */
export function chips(options, current, onPick, label) {
  const wrap = h('div', { class: 'chips', role: 'group', 'aria-label': label || 'Choose' });
  wrap.set = (value) => { for (const b of wrap.children) b.setAttribute('aria-pressed', String(b.dataset.v === String(value))); };
  for (const [value, text, colour] of options) {
    wrap.append(h('button', { class: 'chip', type: 'button', 'data-v': value, onclick: () => { wrap.set(value); onPick(value); } },
      colour ? h('span', { class: 'dot', style: `background:${colour}` }) : null, text));
  }
  wrap.set(current);
  return wrap;
}

const tipEl = h('div', { class: 'tip', role: 'tooltip', hidden: true });
document.body.append(tipEl);
export function showTip(x, y, text) {
  tipEl.textContent = text; tipEl.hidden = false;
  const box = tipEl.getBoundingClientRect();
  tipEl.style.left = `${Math.min(Math.max(8, x + 12), innerWidth - box.width - 8)}px`;
  tipEl.style.top = `${Math.max(8, y - box.height - 12)}px`;
}
export function hideTip() { tipEl.hidden = true; }
/** Detail that shows on hover, touch or keyboard focus. */
export function bindTip(el, text) {
  const say = () => (typeof text === 'function' ? text() : text);
  el.addEventListener('pointermove', (e) => showTip(e.clientX, e.clientY, say()));
  el.addEventListener('pointerleave', hideTip);
  el.addEventListener('focus', () => { const r = el.getBoundingClientRect(); showTip(r.left, r.top, say()); });
  el.addEventListener('blur', hideTip);
  return el;
}

export const sleep = (ms) => new Promise((done) => { setTimeout(done, STILL ? 0 : ms); });
export const pct = (x, digits = 0) => `${(100 * x).toFixed(digits)}%`;
export const num = (x) => x.toLocaleString('en-US');
export const narrow = () => innerWidth < 640;
/** Is this box on the page being shown? Ask before every step of a looping animation. */
export const onScreen = (el) => el.isConnected && !document.hidden && (el.closest('.page')?.classList.contains('on') ?? true);

/* line icons, 24 by 24 */
const ICON = {
  play: 'M7 4v16l13-8z', pause: 'M8 5v14M16 5v14', again: 'M4 12a8 8 0 1 0 2.6-5.9M4 4v5h5', save: 'M12 4v11m-5-4 5 5 5-5M4 20h16',
  mic: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3', search: 'M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13zM15.5 15.5 21 21',
  home: 'M4 11.5 12 4l8 7.5M6 10v10h12V10', doc: 'M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7zM14 2v5h5M9 12h6M9 16h6', db: 'M4 6c0-4 16-4 16 0s-16 4-16 0v12c0 4 16 4 16 0V6M4 12c0 4 16 4 16 0',
  check: 'M5 12.5l4.5 4.5L19 7.5', cross: 'M7 7l10 10M17 7L7 17', gear: 'M12 8.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7zM12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8',
  person: 'M12 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM4 21c0-8 16-8 16 0', robot: 'M5 9h14v10H5zM12 9V5M12 3v.1M9.5 13.5v1M14.5 13.5v1', hand: 'M8 12V5.5a1.5 1.5 0 0 1 3 0V11m0-1V4a1.5 1.5 0 0 1 3 0v7m0-5a1.5 1.5 0 0 1 3 0v8c0 4-2 7-6 7-3 0-4.500-1.500-6-4l-2-3.500c-.8-1.500 1.200-2.700 2.300-1.300L8 14',
  wave: 'M4 10v4M8 7v10M12 4v16M16 8v8M20 10.500v3', swap: 'M4 8h13l-3-3M20 16H7l3 3', pen: 'M4 20l1-5L16 4l4 4L9 19zM13.500 6.500l4 4', tag: 'M4 4h8l9 9-8 8-9-9zM8.500 8.500v.1', star: 'M12 4l2.500 5.200 5.700.7-4.200 3.900 1.100 5.600L12 16.700l-5.100 2.700L8 13.800 3.800 9.900l5.700-.7z',
  list: 'M9 6h11M9 12h11M9 18h11M4 6h.1M4 12h.1M4 18h.1', send: 'M4 12 20 4l-5 16-3-7zM12 13l8-9', clock: 'M12 4a8 8 0 1 1 0 16 8 8 0 0 1 0-16zM12 8v4.500l3 2', scale: 'M12 4v16M7 20h10M5 8h14M5 8l-3 6h6zM19 8l-3 6h6z', book: 'M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h12',
};
export const icon = (name) => s('svg', { class: 'ico', viewBox: '0 0 24 24', 'aria-hidden': 'true' }, s('path', { d: ICON[name] || ICON.gear }));
