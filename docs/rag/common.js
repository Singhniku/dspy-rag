/* Shared by every page: the three setups, recorded data, marks, motion. */
import { h, s, lamp, setLamp, STILL, narrow } from '../kit/kit.js';

const files = new Map();
/** One data file, fetched the first time a page needs it. */
export const load = (name) => { if (!files.has(name)) files.set(name, fetch(new URL(`./data/${name}.json`, import.meta.url)).then((r) => { if (!r.ok) throw new Error(`${name} did not load`); return r.json(); })); return files.get(name); };

export const KEYS = ['baseline', 'bootstrap', 'mipro'];
export const SETUP = {
  baseline: { name: 'Starting prompt', tech: 'The baseline: my instructions and nothing else.', c: 'var(--ink-2)' },
  bootstrap: { name: 'Examples added', tech: 'BootstrapFewShot adds two solved examples to the prompt.', c: 'var(--m1)' },
  mipro: { name: 'Prompt rewritten', tech: 'MIPROv2 adds two examples and can also write new instructions.', c: 'var(--m2)' },
};
/** Printed quotes: curly, with single quotes inside. */
export const curl = (t) => String(t).replace(/(^|[\s([])"/g, '$1“').replace(/"/g, '”').replace(/(^|[\s([])'/g, '$1‘').replace(/'/g, '’');
export const quote = (t) => `“${curl(t).replace(/“/g, '‘').replace(/”/g, '’')}”`;
export const cut = (t, n) => (t.length > n ? `${t.slice(0, n).replace(/[\s,.]+\S*$/, '')}…` : t);
/* halves go to the even number, as in the project's own tables: 12.5% is written 12% */
export const even = (x) => { const v = x * 100; const f = Math.floor(v); return `${Math.abs(v - f - 0.5) < 1e-6 ? f + (f % 2) : Math.round(v)}%`; };
export const two = (x) => `${x < 0 ? '−' : ''}${Math.abs(x).toFixed(2)}`;

export const SAYS = { 1: 'right', 0.5: 'half right', 0: 'wrong' };
/** A lamp that also knows half marks. */
export function mark(m, label) { const el = lamp('', ''); el.half = h('b', { 'aria-hidden': 'true' }, '½'); el.append(el.half); setMark(el, m, label); return el; }
export function setMark(el, m, label) {
  setLamp(el, m === 1 ? 'ok' : m === 0 ? 'bad' : '', label || SAYS[m] || 'not marked yet');
  el.classList.toggle('half', m === 0.5); el.half.hidden = m !== 0.5;
}

const G = () => window.gsap;
/** Move something, or put it straight where it ends for people who ask for less motion. */
export function go(what, { duration = 0.6, delay = 0, ease = 'power2.out', stagger, onUpdate, onComplete, ...end }) {
  if (STILL || !G()) { G()?.set(what, end); onUpdate?.(); onComplete?.(); return null; }
  return G().to(what, { duration, delay, ease, stagger, onUpdate, onComplete, overwrite: 'auto', ...end });
}
/** Draw now, and again when the screen crosses between phone and laptop widths. */
export function responsive(draw) { let was = narrow(); draw(was); addEventListener('resize', () => { if (narrow() !== was) { was = narrow(); draw(was); } }); }

/** A dial from 0 to 1. */
export function dial(value, colour, label) {
  const hand = s('g', { class: 'dial__hand' }, s('path', { d: 'M60 58V20', stroke: 'var(--ink)', 'stroke-width': 4, 'stroke-linecap': 'round' }));
  const len = Math.PI * 46; const arc = s('path', { d: 'M14 58A46 46 0 0 1 106 58', fill: 'none', stroke: colour, 'stroke-width': 11, 'stroke-linecap': 'round', 'stroke-dasharray': `0 ${len + 20}` });
  const el = h('div', { class: 'dial' }, s('svg', { viewBox: '0 0 120 68', role: 'img', 'aria-label': label }, s('path', { d: 'M14 58A46 46 0 0 1 106 58', fill: 'none', stroke: 'var(--off)', 'stroke-width': 11, 'stroke-linecap': 'round' }), arc, hand, s('circle', { cx: 60, cy: 58, r: 6, fill: 'var(--ink)' })), h('b', { class: 'big' }, value.toFixed(2)));
  const at = { v: 0 }; const paint = () => { hand.setAttribute('transform', `rotate(${-90 + at.v * 180} 60 58)`); arc.setAttribute('stroke-dasharray', `${at.v * len} ${len + 20}`); };
  paint(); el.play = (delay = 0) => { at.v = 0; go(at, { v: value, duration: 1.1, delay, ease: 'back.out(1.3)', onUpdate: paint }); }; if (STILL) el.play();
  return el;
}
export const again = (text, fn) => h('button', { class: 'btn quiet', type: 'button', onclick: fn }, text);
