/* How it works, and what the tuning tools put in the prompt. */
import { h, s, swap, icon, diagram, portrait, bindTip, lamp, setLamp, chips, STILL, sleep, onScreen } from '../kit/kit.js';
import { load, SETUP, quote, curl, mark, setMark, go, two, SAYS } from './common.js';

const DOC = { Leave: '#7cbb9f', Expenses: '#efb95f', Security: '#a493d3', Engineering: '#8fc1da' };      // as in the 3D scenes
const show = (picture, line) => h('div', { class: 'seen-it' }, picture, h('p', null, line));

export async function how(root) {
  const D = await load('how'); root.classList.add('how');
  const docs = [...new Set(D.docs)]; const best = D.sims.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).slice(0, 4).map((x) => x[1]);
  const paper = (c) => { const i = icon('doc'); i.style.fill = c; i.style.stroke = 'var(--c-line)'; return i; };
  const stripes = (bars, label) => { const c = h('canvas', { class: 'stripes', width: 384, height: 1, role: 'img', 'aria-label': label }); const g = c.getContext('2d'); bars.forEach((v, i) => { const k = (v - 127.5) / 127.5; g.fillStyle = `rgba(${k > 0 ? '169,98,92' : '90,152,216'},${Math.abs(k).toFixed(2)})`; g.fillRect(i, 0, 1, 1); }); return h('div', null, h('p', { class: 'muted tight' }, label), c); };
  const cutting = () => {
    const n = D.leave.length; const x = (v) => 6 + (v / n) * 388; const text = h('div', { class: 'reader' }); const starts = []; for (let a = 0; a < n; a += D.size - D.overlap) starts.push(a);
    const pick = (i) => { const t = D.leave.slice(starts[i], starts[i] + D.size).replace(/#+ [^\n]*\n/g, '').replace(/\s+/g, ' ').trim(); swap(text, h('b', null, `Page ${i + 1}`), h('p', null, `“${curl(t.length > 150 ? `${t.slice(0, 150).replace(/\s\S*$/, '')}…` : t)}”`)); all.forEach((r, j) => r.setAttribute('fill-opacity', j === i ? 1 : 0.45)); };
    const all = starts.map((a, i) => s('rect', { x: x(a), y: 42 + i * 24, width: Math.max(8, x(Math.min(n, a + D.size)) - x(a)), height: 18, rx: 6, fill: DOC.Leave, stroke: 'var(--c-line)', 'stroke-width': 2, style: 'cursor:pointer', onclick: () => pick(i) }));
    const row = chips(starts.map((_, i) => [i, `Page ${i + 1}`]), 0, (i) => pick(Number(i)), 'Page of the leave document');
    const pic = h('div', null, s('svg', { viewBox: '0 0 400 142', role: 'img', 'aria-label': 'The leave document as a bar, cut into four overlapping pages', style: 'width:100%;display:block' }, s('rect', { x: 6, y: 8, width: 388, height: 20, rx: 6, fill: 'var(--off)' }), all), row, text); pick(0); return pic;
  };
  const marker = () => {
    const m = mark(0.5); const out = h('b', { class: 'big' }); let wrong = false; let full = false;
    const set = () => { const v = wrong ? 0 : full ? 1 : 0.5; setMark(m, v); out.textContent = `${SAYS[v][0].toUpperCase()}${SAYS[v].slice(1)}: ${v}`; };
    const sw = (text, f) => { const b = h('button', { class: 'switch', type: 'button', 'aria-pressed': 'false', onclick: () => { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(on)); f(on); set(); } }, text, h('i', { 'aria-hidden': 'true' })); return b; };
    set(); return h('div', { class: 'seen-it', style: 'margin:0' }, sw('Does it contradict the known answer?', (v) => { wrong = v; }), sw('Is it complete?', (v) => { full = v; }), h('div', { class: 'row' }, portrait('owl', 'idle', 64), m, out));
  };
  const dots = (n, cls) => h('div', { class: 'dots' }, Array.from({ length: n }, (_, i) => h('i', { class: cls(i) })));
  const legend = (...l) => h('div', { class: 'legend' }, l.map(([c, t]) => h('span', null, h('i', { style: `background:${c}` }), t)));
  const all = diagram(root, [
    ['Once, before any question', [
      ['doc', 'Documents', 'four of them', () => show(h('div', { class: 'four' }, docs.map((d) => h('div', null, paper(DOC[d]), h('div', null, d)))), 'The rules of Acme Robotics, a company I made up so the AI can’t already know the answers.')],
      ['list', 'Short pages', '16 in all', () => show(cutting(), `Each page is ${D.size} characters long and shares ${D.overlap} with the next, so a rule at the edge isn’t lost.`)],
      ['wave', 'Numbers', '384 a page', () => show(h('div', null, stripes(D.page.bars, 'One page about travel, as 384 numbers'), stripes(D.qbars, 'A question about meals, as 384 numbers')), 'Each stripe is one number. A computer can compare these to find pages about the same thing.')],
      ['db', 'Store', 'on my laptop', () => show(h('div', { class: 'grid16' }, D.docs.map((d, i) => bindTip(h('i', { style: `background:${DOC[d]};--d:${i * 40}ms` }), `${d}, page ${(i % 4) + 1}`))), 'ChromaDB keeps all 16 pages and their numbers on disk.')]]],
    ['For every question', [
      ['person', 'Question', 'in plain words', () => show(h('div', { class: 'talk' }, portrait('caller', 'idle', 84), h('blockquote', null, quote(D.q))), 'This one is from my test.')],
      ['search', 'Find pages', 'the closest four', () => show(h('div', { class: 'bars16' }, D.sims.map((v, i) => bindTip(h('button', { type: 'button', class: best.includes(i) ? 'top' : '', 'aria-label': `${D.docs[i]}, page ${(i % 4) + 1}: ${two(v)}` }, h('i', { style: `--v:${Math.max(3, v * 150)}%;--d:${i * 30}ms` })), `${D.docs[i]}, page ${(i % 4) + 1}: ${two(v)}`))), 'A bar for each page shows how close it is to the question. The four tallest go to the AI.')],
      ['robot', 'Write', 'from those four', () => show(h('div', { class: 'talk' }, portrait('robot', 'talk', 84), h('blockquote', null, quote(D.answer))), 'Llama 3.2 (3B) gets the instructions, the four pages and the question. Here it forgot that Europe has its own limit.')]]],
    ['Marking', [
      ['scale', 'Small marker', 'a second AI', () => show(marker(), 'Qwen 2.5 (7B) answers these two questions about every answer. Try the switches.')],
      ['check', 'Second check', 'with Claude', () => show(h('div', null, dots(244, (i) => (i < 176 ? 'p' : 'f')), legend(['var(--pass)', '176 marks held up'], ['var(--fail)', '68 changed'])), 'I went through all 244 different answers again with Claude. My main results use these marks.')]]],
    ['Tuning the prompt', [
      ['book', 'Practice', '16 questions', () => show(h('div', null, dots(58, (i) => (i < 16 ? 'a' : 'w')), legend(['var(--accent)', '16 to practice on'], ['var(--wire)', '42 for the test'])), 'The tools only ever see the 16. The main results come from the 42.')],
      ['pen', 'Try prompts', 'two tools', () => show(h('div', { class: 'clips', style: 'margin:0' }, h('div', { class: 'clip' }, h('b', null, 'BootstrapFewShot'), 'Adds two answers that scored well on the practice questions.'), h('div', { class: 'clip' }, h('b', null, 'MIPROv2'), 'Does the same, and also tries new instructions written by the small AI.')), 'Both judge an answer by how much it sounds like the known one. They never check whether it is right.')],
      ['again', 'Repeat', 'five runs each', () => show(h('div', { class: 'seen-it', style: 'margin:0' }, Object.values(SETUP).map((v, r) => h('div', { class: 'row spread' }, h('span', null, v.name), h('span', { class: 'row' }, Array.from({ length: 5 }, (_, i) => h('i', { class: 'runlight', style: `background:${v.c};--d:${(r * 5 + i) * 90}ms` })))))), 'The tools make random choices, so I ran every setup five times. It took about 10 hours on an M3 MacBook Air.')]]],
  ], [1, 1]);
  const board = root.querySelector('.board'); const info = root.querySelector('.panel-info'); let trip = 0;
  const play = h('button', { class: 'btn', type: 'button', onclick: async () => { const me = ++trip; for (const b of all) { if (me !== trip || !onScreen(root)) return; b.dataset.auto = '1'; b.click(); delete b.dataset.auto; await new Promise((r) => { setTimeout(r, 2400); }); } } }, icon('play'), 'Play it through');
  board.prepend(h('div', { class: 'row pickrow' }, play));
  const place = () => { const lane = innerWidth < 1100 ? all.find((b) => b.getAttribute('aria-pressed') === 'true')?.closest('.lane') : board.lastElementChild === info ? info.previousElementSibling : board.lastElementChild; if (lane && lane.nextElementSibling !== info) lane.after(info); };
  for (const b of all) b.addEventListener('click', () => { if (!b.dataset.auto) trip += 1; place(); if (b.dataset.auto && innerWidth < 1100) b.closest('.lane').scrollIntoView({ block: 'start', behavior: 'smooth' }); });
  addEventListener('resize', place); setTimeout(place, 0);
}

export async function prompts(root) {
  const D = await load('prompts'); const RULE = /If the context does not contain the answer, reply that you don't know\./;
  const QUIRK = { mipro1: 'It only talks about expenses.', mipro2: 'It asks for a two-paragraph summary of one leave case.', mipro3: 'It only talks about carrying over leave.', mipro4: 'It only talks about flight booking.', mipro5: 'It kept the starting words.', bootstrap2: 'Its second example is wrong: at 1.67 days a month, six months earn about 10 days.' };
  const sheet = h('article', { class: 'note-sheet' }); const flag = mark(1); const flagText = h('b'); const quirk = h('p', { class: 'muted', style: 'min-height:1.5em;margin:0' }); const row = h('div', { class: 'runs', role: 'group', 'aria-label': 'Seven questions the documents can’t answer' }); const reader = h('div', { class: 'reader', 'aria-live': 'polite' }); const score = h('b');
  const cards = []; const deck = (k) => h('div', null, h('h3', null, SETUP[k].name), h('div', { class: 'deck' }, D.filter((p) => p.setup === k).map((p) => { const kept = RULE.test(p.note); const b = h('button', { class: 'pcard', type: 'button', 'aria-label': `${SETUP[k].name}${p.run ? `, run ${p.run}` : ''}. The rule is ${kept ? 'there' : 'gone'}.`, onclick: () => turn(p) }, p.run ? `Run ${p.run}` : 'Mine', mark(kept ? 1 : 0)); cards.push([p, b]); return b; })));
  root.append(h('div', { class: 'board' }, h('div', { class: 'split' }, h('div', { class: 'flip' }, sheet), h('div', null, deck('baseline'), deck('bootstrap'), deck('mipro'), h('div', { class: 'row' }, flag, flagText), quirk)),
    h('h3', { style: 'margin-top:var(--space)' }, 'Seven test questions have no answer in the documents. Did it say so?'), h('div', { class: 'row' }, row, score), reader, h('p', { class: 'muted tight' }, 'The small marker gave these check marks, and it isn’t always right.')));
  function fill(p) {
    const kept = RULE.test(p.note); const told = h('p', { class: `told${p.note.length > 320 ? ' long' : ''}` }); const m = p.note.match(RULE);
    if (m) told.append(`“${curl(p.note.slice(0, m.index))}`, h('mark', { class: 'rule' }, curl(m[0])), `${curl(p.note.slice(m.index + m[0].length))}”`); else told.append(quote(p.note));
    swap(sheet, h('h3', null, `${SETUP[p.setup].name}${p.run ? `, run ${p.run}` : ''}`), told, h('div', { class: 'clips' }, p.examples.length ? p.examples.map(([q, a], i) => h('div', { class: 'clip' }, h('b', null, `Example ${i + 1}: ${curl(q)}`), curl(a))) : h('div', { class: 'clip' }, 'No examples yet.')));
    setMark(flag, kept ? 1 : 0, kept ? 'kept' : 'gone'); flagText.textContent = kept ? 'The “don’t know” rule is there.' : 'The “don’t know” rule is gone.'; quirk.textContent = QUIRK[`${p.setup}${p.run}`] || '';
    const ok = p.idk.filter((x) => x[2]).length; score.textContent = `${ok} of 7`; const tell = (i) => { const [q, a] = p.idk[i]; swap(reader, h('b', null, curl(q)), h('p', null, quote(a))); [...row.children].forEach((b, j) => b.setAttribute('aria-pressed', String(i === j))); };
    swap(row, p.idk.map(([q, , good], i) => bindTip(h('button', { class: 'run', type: 'button', 'aria-label': `${curl(q)} ${good ? 'It said so.' : 'It answered anyway.'}`, onclick: () => tell(i) }, mark(good)), curl(q)))); const bad = p.idk.findIndex((x) => !x[2]); tell(bad < 0 ? 0 : bad);
  }
  function turn(p) {
    for (const [x, b] of cards) b.setAttribute('aria-pressed', String(x === p));
    if (STILL || !sheet.childElementCount) { fill(p); return; }
    window.gsap.killTweensOf(sheet); window.gsap.timeline().to(sheet, { rotationY: 90, duration: 0.22, ease: 'power2.in' }).add(() => fill(p)).set(sheet, { rotationY: -90 }).to(sheet, { rotationY: 0, duration: 0.35, ease: 'back.out(1.4)' });
  }
  turn(D[0]); if (!STILL) setTimeout(() => { if (cards[0][1].getAttribute('aria-pressed') === 'true' && onScreen(root)) turn(D.find((p) => p.setup === 'mipro' && p.run === 3)); }, 2600);
}
