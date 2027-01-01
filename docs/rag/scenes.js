/* The overview's story, and the map of pages you can question. */
import * as THREE from 'three';
import { h, s, swap, chips, icon, STILL, narrow, num } from '../kit/kit.js';
import { space } from '../kit/space.js';
import { HUE, INK, piece, group, robot, sheet, board, roundBox, ball, toon, font } from '../kit/toy.js';
import { load, KEYS, SETUP, SAYS, quote, curl, cut, mark, setMark, go, dial, again, two } from './common.js';
import { DOC, page, stamp, owl, arc } from './toys.js';

const KNOB = { baseline: HUE.slate, bootstrap: HUE.sky, mipro: HUE.mango };
const asker = (parent) => { const g = group(parent); piece(g, ball(0.38), HUE.punch, [0, 0, 0], { line: 0.05 }); board(g, 0.62, 0.62, (c, w, hh) => { c.fillStyle = '#fff'; c.font = font(hh * 0.82, { weight: 700 }); c.textAlign = 'center'; c.fillText('?', w / 2, hh * 0.53); }, [0, 0, 0.4], { res: 3 }); return g; };
const grade = (a) => (a.r ?? a.idk);

/* ---------------- overview: one question, three setups, one owl ---------------- */
export async function hero(root) {
  const D = await load('overview'); const small = narrow();
  const NAME = { q21: 'Meal allowance', q07: 'Passwords', q37: 'A lost laptop', q51: 'Meals in Asia' };
  const asked = h('p', { class: 'asked', 'aria-live': 'polite' }); const stage = h('div');
  const cards = Object.fromEntries(KEYS.map((k) => {
    const m = mark(null); const text = h('p', { class: 'answer' }); const d = dial(D.right[k], SETUP[k].c, `Average mark ${D.right[k].toFixed(2)} out of 1`);
    return [k, { m, text, d, el: h('article', { class: 'reply', style: `--tone:${SETUP[k].c}` }, h('div', { class: 'row' }, m, h('h3', null, SETUP[k].name)), text, h('div', { class: 'reply__foot' }, d, h('span', { class: 'muted' }, 'average mark over the whole test'))) }];
  }));
  const pick = chips(Object.entries(NAME), 'q21', (id) => play(id), 'Question');
  root.append(h('div', { class: 'board' }, h('div', { class: 'row spread pickrow' }, pick, again('Play it again', () => play(now))), asked, stage, h('div', { class: 'replies' }, KEYS.map((k) => cards[k].el))));

  const S = space(stage, { alt: 'A question flies to a shelf of 16 policy pages. Four pages fly to three robots, each robot writes an answer, and an owl marks the answers.', height: 440, turn: 0.35, shadow: 11,
    ...(small ? { wide: 9, high: 11.6, look: [0, 4.75, 0], from: [0, 6.8, 22] } : { wide: 18, high: 7.5, look: [0.2, 2.45, 0], from: [0.2, 5.4, 24] }) });
  const P = small ? { shelf: [0, 4.3, -1.4], x: [-2.75, 0, 2.75], floor: [8.4, 3.6], mid: 0, home: [2.35, 8.95, -1.2], rest: [0, 3.6, 2] } : { shelf: [-5.7, 0, -0.3], x: [-1.1, 2.75, 6.6], floor: [16.6, 3.7], mid: 0.2, home: [-5.7, 4.66, -0.2], rest: [-2.9, 4.4, 1.5] };
  const floor = piece(S.scene, roundBox(P.floor[0], 0.5, P.floor[1], 0.24, 4), HUE.white, [P.mid, -0.27, 0.35], { line: 0.06 }); floor.castShadow = false;
  const shelf = group(S.scene, P.shelf);
  piece(shelf, roundBox(4.3, 4.6, 0.3, 0.14, 4), HUE.lilac, [0, 2.3, -0.32], { line: 0.055 });
  const docs = [...new Set(D.docs)]; const ry = (r) => 3.92 - r * 1.1;
  docs.forEach((d, r) => { const plank = piece(shelf, roundBox(4.3, 0.14, 0.9, 0.06, 3), '#cda276', [0, ry(r) - 0.5, 0], { line: 0.04 }); S.label(plank, d, { up: 0.5, right: small ? -2.95 : -2.75 }); S.pick(plank, `The ${d.toLowerCase()} document, cut into four short pages`); });
  const pages = D.docs.map((d, i) => { const g = page(shelf, d, [-1.38 + (i % 4) * 0.92, ry(Math.floor(i / 4)), 0.02]); g.home = g.position.clone(); return g; });
  const q3 = asker(S.scene); const bird = owl(S.scene, P.home, small ? 1 : 0.95);
  S.pick(bird, 'The marker. Press it for a nod.', () => bird.nod());
  const bots = KEYS.map((k, i) => {
    const r = robot(S.scene, [P.x[i], 0, 0], { scale: small ? 0.92 : 1.05, knob: KNOB[k] });
    let p = 0; const draw = (c, w, hh) => { c.fillStyle = '#d9cbb8'; [0.86, 0.7, 0.8, 0.5].forEach((l, j) => { const k2 = Math.max(0, Math.min(1, p * 4 - j)); if (k2) { c.beginPath(); c.roundRect(w * 0.06, hh * (0.12 + j * 0.22), w * l * k2, hh * 0.11, 5); c.fill(); } }); };
    const sign = sheet(S.scene, small ? 1.9 : 2.2, 1.3, draw, [P.x[i], 3.05, 0.35], { color: '#fffdf6' });
    const write = { v: 0 }; sign.write = write; sign.paint = () => { p = write.v; sign.face.redraw(); };
    const at = [(small ? 0.95 : 1.1) - 0.42, -0.36, 0.14]; const st = Object.fromEntries([1, 0.5, 0].map((m) => [m, stamp(sign, m, at)]));
    S.label(group(S.scene, [P.x[i], -0.62, 2.2]), small ? ['Start', 'Examples', 'Rewritten'][i] : SETUP[k].name, { up: 0 }); S.pick(r, `${SETUP[k].name}. ${SETUP[k].tech}`, () => r.hop());
    const copies = [0, 1, 2, 3].map(() => { const g = group(S.scene); g.cards = Object.fromEntries(docs.map((d) => [d, page(g, d)])); return g; });
    return { k, r, sign, st, copies, x: P.x[i] };
  });
  S.tick((dt) => { for (const b of bots) b.r.tick(dt); bird.tick(dt); });

  let tl = null; let now = 'q21'; let dials = false;
  function play(id) {
    now = id; pick.set(id); const q = D.questions.find((x) => x.id === id); tl?.kill(); tl = window.gsap.timeline({ onUpdate: () => S.draw() });
    asked.textContent = quote(q.q);
    const near = q.top.map(([i]) => i);
    pages.forEach((g) => { g.position.copy(g.home); g.scale.setScalar(1); });
    q3.visible = true; q3.scale.setScalar(1); q3.position.set(...P.rest); bird.position.set(...P.home); bird.fly(false);
    for (const b of bots) {
      b.r.mood('smile'); b.r.look.set(small ? 0 : -0.8, small ? 0.9 : 0.3); b.r.hold(0); b.r.hold(1); b.sign.visible = false; b.sign.position.y = 1.2; b.sign.write.v = 0; b.sign.paint(); for (const m of Object.values(b.st)) m.visible = false;
      b.copies.forEach((c, j) => { c.visible = false; for (const [d, m] of Object.entries(c.cards)) m.visible = d === D.docs[near[j]]; });
      const c = cards[b.k]; c.text.textContent = quote(q.answers[b.k].a); c.text.classList.add('wait'); setMark(c.m, null);
    }
    const W = (g) => g.getWorldPosition(new THREE.Vector3());
    // the question looks along the shelf, then the four closest pages step out
    arc(tl, q3, [P.shelf[0] - 1.2, P.shelf[1] + 3.6, 1.2], 0.5, { duration: 0.55 });
    tl.to(q3.position, { x: P.shelf[0] + 1.2, duration: 0.35, ease: 'sine.inOut' }, 1.1).to(q3.position, { y: P.shelf[1] + 1.4, duration: 0.25, ease: 'sine.inOut' }, 1.45).to(q3.position, { x: P.shelf[0] - 0.6, duration: 0.35, ease: 'sine.inOut' }, 1.7);
    pages.forEach((g, i) => { const n = near.indexOf(i); if (n < 0) tl.to(g.scale, { x: 0.82, y: 0.82, z: 0.82, duration: 0.3 }, 2); else { tl.to(g.position, { z: 0.75, duration: 0.35, ease: 'back.out(2)' }, 2 + n * 0.1); tl.to(g.scale, { x: 1.25, y: 1.25, z: 1.25, duration: 0.35, ease: 'back.out(2)' }, 2 + n * 0.1); } });
    tl.to(q3.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.25, onComplete: () => { q3.visible = false; } }, 2.3);
    bots.forEach((b, i) => {
      b.copies.forEach((c, j) => { const g = pages[near[j]]; arc(tl, c, [b.x - 0.66 + j * 0.44, 0.1 + j * 0.03, 1.25 + (j % 2) * 0.1], 2.65 + j * 0.07 + i * 0.12, { duration: 0.6, lift: 1.1, start: () => { c.position.copy(W(g)); c.rotation.x = 0; c.visible = true; c.scale.setScalar(1); } }); tl.to(c.rotation, { x: -1.35, duration: 0.5 }, 2.75 + j * 0.07 + i * 0.12); tl.to(c.scale, { x: 0.8, y: 0.8, z: 0.8, duration: 0.5 }, 2.75 + j * 0.07 + i * 0.12); });
      tl.add(() => { b.r.look.set(0, -0.9); b.r.mood('oh'); }, 3.3); tl.add(() => { b.sign.visible = true; b.r.hold(0, -0.66, 1.98, 0.2); b.r.hold(1, 0.66, 1.98, 0.2); b.r.look.set(0, 0.9); }, 3.75 + i * 0.1);
      tl.to(b.sign.position, { y: small ? 2.85 : 3.05, duration: 0.4, ease: 'back.out(1.6)' }, 3.75 + i * 0.1); tl.to(b.sign.write, { v: 1, duration: 0.8, ease: 'none', onUpdate: b.sign.paint }, 3.95 + i * 0.1);
      const t0 = 5 + i * 0.95; const m = grade(q.answers[b.k]);
      arc(tl, bird, [b.x + 0.3, small ? 3.5 : 3.72, 0.3], t0, { duration: 0.55, lift: 0.8, start: () => bird.fly(true), done: () => { bird.fly(false); bird.nod(); } });
      tl.add(() => { b.st[m].visible = true; b.r.mood(m === 1 ? 'smile' : m === 0 ? 'sad' : 'oh'); b.r.look.set(0, 0); if (m === 1 && !STILL) b.r.hop(); const c = cards[b.k]; c.text.classList.remove('wait'); setMark(c.m, m); if (!dials) c.d.play(); }, t0 + 0.66);
      tl.fromTo(b.st[m].scale, { x: 2, y: 2, z: 2 }, { x: 1, y: 1, z: 1, duration: 0.22, ease: 'power3.in', immediateRender: false }, t0 + 0.66);
    });
    arc(tl, bird, P.home, 7.9, { duration: 0.8, lift: 1, start: () => { bird.fly(true); dials = true; }, done: () => bird.fly(false) });
    if (STILL) { tl.progress(1, false); for (const b of bots) b.r.tick(1); S.draw(); }
  }
  play('q21');
}
/* ---------------- ask it yourself ---------------- */
export async function ask(root) {
  const D = await load('ask'); const small = innerWidth < 1100;
  const KIND = { single_hop: 'Simple', multi_hop: 'Two-step', unanswerable: 'Not in the documents' };
  const list = (k) => D.questions.filter((q) => q.type === k);
  const select = h('select', { class: 'select', 'aria-label': 'Question', onchange: () => show(select.value) });
  const kinds = chips(Object.entries(KIND).map(([k, t]) => [k, `${t} (${list(k).length})`]), 'multi_hop', (k) => { fill(k); show(select.value); }, 'Kind of question');
  const fill = (k) => swap(select, list(k).map((q) => h('option', { value: q.id }, curl(q.q))));
  const next = again('Next question', () => { const l = [...select.options]; select.selectedIndex = (select.selectedIndex + 1) % l.length; show(select.value); });
  const stage = h('div'); const near = h('div', { class: 'chips', role: 'group', 'aria-label': 'The four closest pages' }); const reader = h('div', { class: 'reader', 'aria-live': 'polite' }); const replies = h('div', { class: 'stack' });
  root.append(h('div', { class: 'board' }, kinds, h('div', { class: 'row pickrow' }, select, next), h('div', { class: 'split' }, h('div', null, stage, h('div', { class: 'legend' }, Object.entries(DOC).map(([d, c]) => h('span', null, h('i', { style: `background:${c}` }), d))), h('p', { class: 'muted tight' }, 'The four closest pages, and how close they are'), near, reader), replies)));

  const S = space(stage, { alt: 'Sixteen policy pages float in space, placed by meaning. The question is tied to the four closest pages.', height: small ? 400 : 440, wide: 8, high: 6, look: [0, 0.1, 0], from: [0, 1.6, 18], turn: 1.3 });
  const spin = group(S.scene); const M = [3.2, 2.35, 2.9]; const at = (p) => new THREE.Vector3(p[0] * M[0], p[1] * M[1] - 0.25, p[2] * M[2]);
  const cardsAt = D.pages.map((c, i) => { const g = page(spin, c.doc, at(c.p).toArray(), 0.62, 0.78); S.pick(g, `${c.doc}, page ${(i % 4) + 1}`, () => open(i)); return g; });
  const ball3 = asker(spin); const up = new THREE.Vector3(0, 1, 0);
  const ropes = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 10), toon(HUE.punch)); m.raycast = () => {}; spin.add(m); return m; });
  let q = null; const tag = S.label(ball3, 'The question', { up: -0.72 });
  S.pick(ball3, () => (q ? quote(q.q) : 'The question'));
  const pose = () => { const yaw = Math.atan2(S.camera.position.x, S.camera.position.z) - spin.rotation.y; for (const g of cardsAt) g.rotation.y = yaw; ball3.rotation.y = yaw; if (q) q.top.forEach(([i], k) => { const a = ball3.position; const b = cardsAt[i].position; const d = b.clone().sub(a); ropes[k].position.copy(a).addScaledVector(d, 0.5); ropes[k].quaternion.setFromUnitVectors(up, d.clone().normalize()); ropes[k].scale.y = Math.max(0.01, d.length()); }); };
  S.tick(pose);

  function open(i) {
    const c = D.pages[i]; const body = c.text.replace(/^# .*\n+/, '').replace(/^#+ (.*)$/gm, '$1:').replace(/\s+/g, ' '); const starts = /^[#A-Z]/.test(c.text);
    swap(reader, h('b', null, `${c.doc}, page ${(i % 4) + 1} of 4`), h('p', null, `${starts ? '' : '…'}${curl(body)}`)); near.set?.(i); reader.hidden = false;
    S.draw();
  }
  /* the question and its four pages are nudged apart where they would cover each other */
  const homes = D.pages.map((c) => at(c.p));
  function spread(home, close) {
    const pts = [home.clone(), ...close.map((i) => homes[i].clone())]; const d = new THREE.Vector3();
    for (let n = 0; n < 60; n += 1) for (let i = 0; i < 5; i += 1) for (let j = i + 1; j < 5; j += 1) { d.subVectors(pts[j], pts[i]); d.y *= 0.8; const l = d.length() || 0.001; if (l < 1.3) { d.multiplyScalar(((1.3 - l) / l) * 0.5); pts[i].sub(d); pts[j].add(d); } }
    return pts;
  }
  /* turn the map to where they overlap least */
  function face(home, close) {
    const pts = [home, ...close]; let best = [-9, 0];
    for (let a = -Math.PI; a < Math.PI; a += 0.13) { const P = pts.map((p) => [p.x * Math.cos(a) + p.z * Math.sin(a), p.y, p.z * Math.cos(a) - p.x * Math.sin(a)]); let least = 9; for (let i = 0; i < 5; i += 1) for (let j = i + 1; j < 5; j += 1) least = Math.min(least, Math.hypot(P[i][0] - P[j][0], (P[i][1] - P[j][1]) * 0.9)); const wide = Math.max(...P.map((p) => Math.abs(p[0]))); const score = Math.min(1.5, least) + P[0][2] * 0.05 - Math.max(0, wide - 3.3) - Math.abs(a) * 0.04; if (score > best[0]) best = [score, a]; }
    const c = pts.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(5); const r = Math.max(...pts.map((p) => p.distanceTo(c))); return { a: best[1], c, k: Math.max(1, Math.min(1.75, 2.35 / r)) };
  }
  function reply(k) {
    const runs = q.answers[k]; const same = runs.every((a) => a.a === runs[0].a); const m = mark(null); const text = h('p', { class: 'answer' }); const note = h('span', { class: 'muted' });
    const say = (i) => { text.textContent = quote(runs[i].a); setMark(m, grade(runs[i]), q.type === 'unanswerable' ? (runs[i].idk ? 'right: it said it did not know' : 'wrong: it answered anyway') : null); note.textContent = same ? 'The same words in all five runs' : `Run ${i + 1} of 5`; for (const [j, b] of [...row.children].entries()) b.setAttribute('aria-pressed', String(j === i)); };
    const row = h('div', { class: 'runs', role: 'group', 'aria-label': `${SETUP[k].name}: five runs` }, same ? null : runs.map((a, i) => h('button', { type: 'button', class: 'run', 'aria-label': `Run ${i + 1}, ${SAYS[grade(a)]}`, onclick: () => say(i) }, mark(grade(a)))));
    const el = h('article', { class: 'reply', style: `--tone:${SETUP[k].c}` }, h('div', { class: 'row spread' }, h('div', { class: 'row' }, m, h('h3', null, SETUP[k].name)), note), text, same ? null : row); say(0); return el;
  }
  function show(id) {
    q = D.questions.find((x) => x.id === id); const close = q.top.map(([i]) => i); const [home, ...spots] = spread(at(q.p), close);
    const row = chips(q.top.map(([i, v]) => [i, `${D.pages[i].doc} ${two(v)}`, DOC[D.pages[i].doc]]), close[0], (i) => open(Number(i)), 'The four closest pages'); near.replaceChildren(...row.children); near.set = (v) => { for (const b of near.children) b.setAttribute('aria-pressed', String(b.dataset.v === String(v))); };
    const view = face(home, spots); cardsAt.forEach((g, i) => { const n = close.indexOf(i); const to = n < 0 ? homes[i] : spots[n]; go(g.position, { x: to.x, y: to.y, z: to.z, duration: 0.5 }); }); cardsAt.forEach((g, i) => { const n = close.indexOf(i); const z = (n < 0 ? 0.72 : 1.35) / Math.sqrt(view.k); go(g.scale, { x: z, y: z, z, duration: 0.45, delay: n < 0 ? 0 : 0.5 + n * 0.14, ease: 'back.out(2)' }); });
    ball3.position.set(home.x, STILL ? home.y : home.y + 4, home.z); go(ball3.position, { y: home.y, duration: 0.6, ease: 'bounce.out' });
    ropes.forEach((r, k) => { const th = 0.03 + Math.max(0, q.top[k][1]) * 0.1; r.scale.x = r.scale.z = 0.001; go(r.scale, { x: th, z: th, duration: 0.3, delay: 0.55 + k * 0.14 }); });
    go(spin.rotation, { y: view.a, duration: 1.1, ease: 'power2.inOut' }); go(spin.scale, { x: view.k, y: view.k, z: view.k, duration: 1.1, ease: 'power2.inOut' }); const mid = view.c.clone().multiplyScalar(-view.k).applyAxisAngle(up, view.a); go(spin.position, { x: mid.x, y: mid.y, z: mid.z, duration: 1.1, ease: 'power2.inOut' });
    swap(replies, h('article', { class: 'known' }, icon('book'), h('div', null, h('h3', null, 'The known answer'), h('p', null, curl(q.gold)))), KEYS.map(reply), q.type === 'unanswerable' ? h('p', { class: 'muted tight' }, 'For these questions, a check mark means it said it didn’t know. The small marker decided that alone, and it isn’t always right.') : null);
    if (small) swap(reader); else open(close[0]); reader.hidden = small; if (STILL) { pose(); S.draw(); }
  }
  kinds.set('multi_hop'); fill('multi_hop'); select.value = 'q41'; show('q41');
}
