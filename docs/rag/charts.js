/* Did it help, and on which questions. */
import { h, s, swap, chips, bindTip, STILL, num, pct } from '../kit/kit.js';
import { load, KEYS, SETUP, SAYS, quote, curl, cut, mark, go, again, two, responsive } from './common.js';

const plus = (x) => `${x >= 0 ? '+' : '−'}${Math.abs(x).toFixed(2)}`;
const T2 = ['bootstrap', 'mipro'];
const METRIC = { like: ['Worded like the known answer', 'what the tools aim for'], right: ['Correct', 'what I care about'] };

/* ---------------- two scores, five runs each, one zero line ---------------- */
export async function help(root, page) {
  const D = await load('help'); let replay = () => {};
  const box = h('div'); root.append(h('div', { class: 'board' }, h('div', { class: 'row spread pickrow' }, h('div', { class: 'legend' }, h('span', null, h('i', { class: 'round', style: 'background:var(--ink-2)' }), 'one run'), h('span', null, h('i', { class: 'bar' }), '95% range')), again('Drop the runs again', () => replay())), box));
  responsive((small) => {
    const W = small ? 360 : 900; const L = small ? 8 : 250; const R = small ? 352 : 752; const lo = -0.06; const hi = 0.15; const x = (v) => L + ((v - lo) / (hi - lo)) * (R - L);
    const rowH = small ? 92 : 62; const head = small ? 58 : 50; const gap = 20; const blockH = head + rowH * 2; const H = blockH * 2 + gap + 34; const play = [];
    const svg = s('svg', { class: 'chart', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Change from the starting prompt. Worded like the known answer: +0.07 and +0.08, both ranges above zero. Correct: +0.04 and +0.05, both ranges include zero.' });
    ['like', 'right'].forEach((m, b) => {
      const top = b * (blockH + gap);
      svg.append(s('rect', { x: 0, y: top, width: W, height: blockH, rx: 16, fill: 'var(--panel-2)' }), small ? null : s('rect', { x: x(lo), y: top + head - 8, width: x(0) - x(lo), height: rowH * 2, rx: 10, fill: 'var(--off)' }));
      svg.append(s('text', { x: 16, y: top + 28, class: 'strong h' }, METRIC[m][0]), s('text', small ? { x: 16, y: top + 48 } : { x: 16 + (m === 'like' ? 270 : 76), y: top + 28 }, METRIC[m][1]));
      if (!small) svg.append(s('path', { d: `M${x(0)} ${top + head - 8}V${top + blockH - 8}`, stroke: 'var(--ink)', 'stroke-width': 3.5, 'stroke-linecap': 'round' }));
      T2.forEach((k, i) => {
        const d = D.deltas.find((z) => z.setup === k && z.metric === m); const y = top + head + rowH * i + (small ? 48 : 26); const sure = d.lo > 0; const c = SETUP[k].c; const base = D.mean.baseline[m];
        const mine = D.seeds.filter((z) => z.setup === k).map((z) => z[m] - base);
        const verdict = sure ? 'Clearly up' : 'Could be luck';
        if (small) svg.append(s('rect', { x: x(lo), y: y - 18, width: x(0) - x(lo), height: 42, rx: 8, fill: 'var(--off)' }), s('path', { d: `M${x(0)} ${y - 18}V${y + 24}`, stroke: 'var(--ink)', 'stroke-width': 3.5, 'stroke-linecap': 'round' }), s('text', { x: 16, y: y - 28, class: 'strong' }, SETUP[k].name, s('tspan', { dx: 6, style: 'font-weight:400;fill:var(--ink-2)' }, `${two(base)} to ${two(D.mean[k][m])}`)), s('text', { x: W - 12, y: y - 28, 'text-anchor': 'end', class: 'strong', style: `fill:${sure ? 'var(--pass)' : 'var(--retry)'}` }, verdict));
        else svg.append(s('text', { x: 16, y: y - 2, class: 'strong' }, SETUP[k].name), s('text', { x: 16, y: y + 18 }, `${two(base)} to ${two(D.mean[k][m])}`), s('text', { x: W - 16, y: y + 5, 'text-anchor': 'end', class: 'strong', style: `fill:${sure ? 'var(--pass)' : 'var(--retry)'}` }, verdict));
        const g = s('g', { tabindex: 0 }); const line = s('path', { stroke: c, 'stroke-width': 12, 'stroke-linecap': 'round', opacity: 0.38 }); const mid = s('circle', { cx: x(d.d), cy: y, r: 10, fill: 'var(--panel)', stroke: c, 'stroke-width': 5 });
        g.append(s('rect', { x: L, y: y - 24, width: R - L, height: 50, fill: 'transparent' }), line, mid); const balls = mine.map((v, j) => { const e = s('circle', { cx: x(v), cy: y, r: 6.5, fill: c, stroke: 'var(--panel-2)', 'stroke-width': 1.5 }); g.append(e); return e; });
        bindTip(g, `${SETUP[k].name}: ${plus(d.d)} on average, ${two(base)} to ${two(D.mean[k][m])}. The range runs from ${plus(d.lo)} to ${plus(d.hi)}.`); svg.append(g);
        const grow = { v: 0 }; const draw = () => line.setAttribute('d', `M${x(d.d + (d.lo - d.d) * grow.v)} ${y}H${x(d.d + (d.hi - d.d) * grow.v)}`); draw();
        play.push(() => {
          const t0 = b * 1.5 + i * 0.5; grow.v = 0; draw(); window.gsap.killTweensOf([...balls, mid, grow]);
          if (STILL) { grow.v = 1; draw(); return; }
          balls.forEach((e, j) => { window.gsap.fromTo(e, { attr: { cy: top - 20 }, opacity: 0 }, { attr: { cy: y }, opacity: 1, duration: 0.65, delay: t0 + j * 0.1, ease: 'bounce.out' }); });
          window.gsap.fromTo(mid, { attr: { r: 0 } }, { attr: { r: 10 }, duration: 0.3, delay: t0 + 1, ease: 'back.out(2)' }); window.gsap.to(grow, { v: 1, duration: 0.6, delay: t0 + 1.15, ease: 'power3.out', onUpdate: draw });
        });
      });
    });
    svg.append(s('text', { x: x(0), y: H - 10, 'text-anchor': 'middle', class: 'strong' }, 'no change'), s('text', { x: x(0.1), y: H - 10, 'text-anchor': 'middle' }, '+0.10'), small ? null : s('text', { x: x(0.05), y: H - 10, 'text-anchor': 'middle' }, '+0.05'));
    swap(box, svg); replay = () => play.forEach((f) => f()); replay();
  });
  page.addEventListener('shown', () => replay());
}

/* ---------------- why the range is so wide: draw the questions again ---------------- */
export async function redraw(root) {
  const D = await load('help'); let setup = 'bootstrap'; let metric = 'right'; const BIN = 0.4 / 35; const LO = -9 * BIN + 0.05 / 35; const N = 26;      /* marks move in steps of 0.1 / 35, so the bars do too, and zero falls on the left */ let counts; let total; let below; let busy = 0;
  const squares = D.perq.map((q) => bindTip(h('i', { class: 'sq' }), () => curl(q.q))); const strip = h('div', { class: 'strip', role: 'img', 'aria-label': 'The 35 questions. Darker squares were drawn more often.' }, squares);
  const out = h('p', { class: 'says', 'aria-live': 'polite' }); const box = h('div');
  const one = h('button', { class: 'btn quiet', type: 'button', onclick: () => add(1) }, 'Draw 35 once'); const many = h('button', { class: 'btn', type: 'button', onclick: () => add(1000) }, 'Draw 1,000 times');
  const reset = () => { busy += 1; counts = new Array(N).fill(0); total = 0; below = 0; for (const e of squares) e.dataset.n = 0; paint(); };
  const which = chips([['right', 'Correct'], ['like', 'Worded like the known answer']], metric, (v) => { metric = v; reset(); add(1000); }, 'Score'); const who = chips(T2.map((k) => [k, SETUP[k].name, SETUP[k].c]), setup, (v) => { setup = v; reset(); add(1000); }, 'Setup');
  root.append(h('div', { class: 'board' }, h('h3', null, 'Would a different set of questions say the same?'), h('div', { class: 'row pickrow' }, which, who), strip, h('div', { class: 'row pickrow' }, many, one), box, out));
  let small = false; let bars = []; let d;
  const gains = () => D.perq.map((q) => q[metric][setup] - q[metric].baseline);
  function paint() {
    d = D.deltas.find((z) => z.setup === setup && z.metric === metric); const W = small ? 360 : 900; const H = 210; const x = (v) => 10 + (v / (N * BIN) + 9 / N) * (W - 20); const top = Math.max(8, ...counts);
    const svg = s('svg', { class: 'chart', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `Redrawn tests: ${num(total)}. With no gain, or a loss: ${num(below)}.` });
    svg.append(s('rect', { x: x(d.lo), y: 26, width: x(d.hi) - x(d.lo), height: 146, rx: 10, fill: 'var(--panel-2)' }), s('text', { x: x((d.lo + d.hi) / 2), y: 18, 'text-anchor': 'middle' }, `95% range, ${plus(d.lo)} to ${plus(d.hi)}`));
    bars = counts.map((c, i) => { const v = (i - 9) * BIN; const hh = (c / top) * 138; const e = s('rect', { x: x(v) + 1.5, width: x(v + BIN) - x(v) - 3, y: 172 - hh, height: hh, rx: 3, fill: i < 9 ? 'var(--fail)' : 'var(--pass)' }); svg.append(e); return e; });
    svg.append(s('path', { d: `M${x(0)} 26V176`, stroke: 'var(--ink)', 'stroke-width': 3.5, 'stroke-linecap': 'round' }), s('path', { d: `M10 173H${W - 10}`, class: 'axis' }), s('text', { x: x(0), y: 198, 'text-anchor': 'middle', class: 'strong' }, 'no change'), s('text', { x: x(-0.07), y: 198, 'text-anchor': 'middle' }, 'worse'), s('text', { x: x(0.1), y: 198, 'text-anchor': 'middle' }, 'better'));
    swap(box, svg); out.textContent = total ? `${pct(below / total)} of ${num(total)} redrawn ${total === 1 ? 'test shows' : 'tests show'} no gain.` : '';
  }
  function draw(g, show) { let sum = 0; const n = show ? new Array(35).fill(0) : null; for (let i = 0; i < 35; i += 1) { const k = Math.floor(Math.random() * 35); sum += g[k]; if (n) n[k] += 1; } if (n) squares.forEach((e, i) => { e.dataset.n = Math.min(3, n[i]); }); const v = sum / 35; counts[Math.max(0, Math.min(N - 1, Math.floor((v - LO) / BIN + 1e-9)))] += 1; total += 1; if (v <= 1e-9) below += 1; }
  function add(n) { const g = gains(); const me = ++busy; if (STILL || n === 1) { for (let i = 0; i < n; i += 1) draw(g, i === n - 1); paint(); return; } let left = n; const step = () => { if (me !== busy || !root.isConnected) return; for (let i = 0; i < 25 && left > 0; i += 1, left -= 1) draw(g, i === 0); paint(); if (left > 0) requestAnimationFrame(step); }; step(); }
  responsive((v) => { small = v; if (!counts) { reset(); add(1000); } else paint(); });
}

/* ---------------- 35 jars ---------------- */
export async function jars(root, page) {
  const D = await load('help'); let setup = 'baseline'; let open = D.perq.find((q) => q.id === 'q21');
  const fills = []; const averages = [];
  const info = h('div', { class: 'reader', 'aria-live': 'polite' });
  const field = (isTwo) => { const l = D.perq.filter((q) => q.two === isTwo); const avg = h('b', { class: 'big' }); averages.push([avg, l, { v: 0 }]);
    return h('section', { class: 'field' }, h('div', { class: 'row spread' }, h('h3', null, `${isTwo ? 'Two-step' : 'Simple'} questions (${l.length})`), h('span', { class: 'row' }, h('span', { class: 'muted' }, 'average mark'), avg)),
      h('div', { class: 'jars' }, l.map((q) => { const liquid = h('i'); const b = h('button', { class: 'jar', type: 'button', onclick: () => { open = q; tell(); } }, liquid); fills.push([q, b, liquid]); return bindTip(b, () => `${curl(q.q)} Average mark: ${two(q.right[setup])}`); }))); };
  const pick = chips(KEYS.map((k) => [k, SETUP[k].name, SETUP[k].c]), setup, (k) => { setup = k; fill(); }, 'Setup');
  const words = h('div', null, KEYS.map((k) => { const n = D.mean[k].words; return h('div', { class: 'wordrow' }, h('span', null, SETUP[k].name), h('span', { class: 'blocks', role: 'img', 'aria-label': `${n.toFixed(1)} words` }, Array.from({ length: Math.ceil(n) }, (_, i) => h('i', { style: `background:${SETUP[k].c};--w:${Math.min(1, n - i).toFixed(2)};--d:${i * 25}ms` }))), h('b', { class: 'num' }, n.toFixed(1))); }));
  root.append(h('div', { class: 'board' }, pick, h('div', { class: 'fields' }, field(false), field(true)), info), h('div', { class: 'board' }, h('h3', null, 'The answers also got longer (words in an average answer)'), words));
  const tell = () => { for (const [q, b] of fills) b.setAttribute('aria-pressed', String(q === open)); swap(info, h('div', { class: 'row' }, mark([0, 0.5, 1].includes(open.right[setup]) ? open.right[setup] : null, `average mark ${two(open.right[setup])}`), h('b', null, curl(open.q))), h('p', null, `${SETUP[setup].name}, run 1: ${quote(open.a[setup])}`)); };
  function fill() {
    fills.forEach(([q, b, liquid], i) => { const v = q.right[setup]; liquid.style.transitionDelay = `${i * 14}ms`; liquid.style.height = `${v * 100}%`; b.dataset.level = v === 1 ? 'full' : v === 0 ? 'empty' : 'part'; b.dataset.move = v > q.right.baseline + 1e-6 ? 'up' : v < q.right.baseline - 1e-6 ? 'down' : ''; b.setAttribute('aria-label', `${curl(q.q)} Average mark ${two(v)}`); });
    for (const [el, l, at] of averages) { const to = l.reduce((a, q) => a + q.right[setup], 0) / l.length; go(at, { v: to, duration: 0.8, onUpdate: () => { el.textContent = at.v.toFixed(2); } }); } tell();
  }
  requestAnimationFrame(() => requestAnimationFrame(fill));
  if (!STILL) setTimeout(() => { if (setup === 'baseline' && page.classList.contains('on')) { pick.set('bootstrap'); setup = 'bootstrap'; fill(); } }, 2200);
}
