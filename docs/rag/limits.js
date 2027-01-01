/* How big a test I would need, and each weak spot with its next step. */
import { h, s, swap, icon, num } from '../kit/kit.js';
import { responsive } from './common.js';

export function size(root) {
  const GAIN = 0.05; const HALF = 0.09; const says = h('p', { class: 'says', 'aria-live': 'polite' }); const box = h('div'); const MAX = 210;
  const cells = Array.from({ length: MAX }, (_, i) => h('i', { class: i < 35 ? 'first' : '' })); const grid = h('div', { class: 'qs', role: 'img', 'aria-label': 'One square for each question' }, cells);
  const slider = h('input', { type: 'range', min: 35, max: MAX, step: 5, value: 35, 'aria-label': 'Number of questions', oninput: () => draw() }); let small = false;
  root.append(h('div', { class: 'board' }, h('h3', null, 'How many questions would I need?'), slider, grid, box, says));
  function draw() {
    const n = Number(slider.value); const half = HALF * Math.sqrt(35 / n); const lo = GAIN - half; const ok = lo > 0; const W = small ? 360 : 860; const x = (v) => 20 + ((v + 0.06) / 0.22) * (W - 40); const c = ok ? 'var(--pass)' : 'var(--retry)';
    slider.setAttribute('aria-valuetext', `${n} questions`); cells.forEach((e, i) => e.classList.toggle('on', i >= 35 && i < n));
    swap(box, s('svg', { class: 'chart', viewBox: `0 0 ${W} 112`, role: 'img', 'aria-label': `With ${n} questions, the range runs from ${lo.toFixed(2)} to ${(GAIN + half).toFixed(2)}` }, s('rect', { x: 0, y: 6, width: x(0), height: 70, rx: 10, fill: 'var(--panel-2)' }), s('path', { d: `M${x(0)} 6V80`, stroke: 'var(--ink)', 'stroke-width': 3.5, 'stroke-linecap': 'round' }), s('path', { d: `M${x(lo)} 42H${x(GAIN + half)}`, stroke: c, 'stroke-width': 14, 'stroke-linecap': 'round', opacity: 0.45 }), s('circle', { cx: x(GAIN), cy: 42, r: 11, fill: 'var(--panel)', stroke: c, 'stroke-width': 5 }), s('text', { x: x(0), y: 102, 'text-anchor': 'middle', class: 'strong' }, 'no change'), s('text', { x: x(GAIN), y: 102, 'text-anchor': 'middle' }, '+0.05'), s('text', { x: W - 8, y: 20, 'text-anchor': 'end', class: 'strong', style: `fill:${c}` }, ok ? 'Clear of zero' : 'Could be luck')));
    says.textContent = n === 35 ? 'My test has 35 questions with a known answer, and its range is about ±0.09.' : `With ${num(n)} questions, the same gain of 0.05 would come with a range of about ±${Number(half.toPrecision(2))}.${n >= 140 ? ' That is four times my test or more, which is what I’d aim for.' : ''}`;
  }
  responsive((v) => { small = v; draw(); });
}

export function next(root) {
  const L = [
    ['list', 'Only 9 of the test questions need two steps', 'Write a test about four times as large, with many more two-step questions.'],
    ['star', 'The tools chase matching words', 'Have them aim for correct and complete answers.'],
    ['pen', 'The small AI wrote odd instructions', 'Let a larger model write them, and lock in the “don’t know” rule.'],
    ['search', 'One question never gets the page it needs', 'Cut pages at their headings, or fetch more than four for two-step questions.'],
    ['swap', 'Flipped questions and near misses still fool it', 'Add some to the practice questions and run the trick tests again.'],
    ['scale', 'The small marker is unreliable on two-step answers', 'Use a stronger marker, or ask for a second opinion when two markers disagree.'],
  ];
  const cards = L.map(([ic, a, b]) => { const card = h('button', { class: 'flipper', type: 'button', 'aria-pressed': 'false', 'aria-label': `Weak spot: ${a}. Next step: ${b}`, onclick: () => card.setAttribute('aria-pressed', String(card.getAttribute('aria-pressed') !== 'true')) }, h('span', { class: 'flipper__in' }, h('span', { class: 'face' }, icon(ic), h('small', null, 'Weak spot'), h('b', null, a)), h('span', { class: 'face back' }, icon('pen'), h('small', null, 'What I’d do next'), h('b', null, b)))); return card; });
  const turn = h('button', { class: 'btn quiet', type: 'button', onclick: () => { const on = cards.some((c) => c.getAttribute('aria-pressed') !== 'true'); cards.forEach((c, i) => setTimeout(() => c.setAttribute('aria-pressed', String(on)), i * 90)); } }, 'Turn them all over');
  root.append(h('div', { class: 'board' }, h('div', { class: 'row spread' }, h('h3', { style: 'margin:0' }, 'Press a weak spot to see what I’d do about it'), turn), h('div', { class: 'six' }, cards), h('div', { class: 'facts' }, h('div', null, icon('doc'), h('p', null, 'There are only four documents, all short and made up. I chose that so the AI couldn’t already know the answers.')), h('div', null, icon('person'), h('p', null, 'Claude helped with the second check, so no independent person has marked the answers.')))));
}
