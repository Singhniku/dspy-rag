/* The small marker, weighed against the second check, and RAGAS on eleven wrong answers. */
import * as THREE from 'three';
import { h, swap, chips, icon, bindTip, STILL, narrow } from '../kit/kit.js';
import { space } from '../kit/space.js';
import { HUE, piece, group, roundBox, ball, disc, pill, ring, toon, inkMat } from '../kit/toy.js';
import { load, quote, curl, mark, go, even, SAYS } from './common.js';
import { owl } from './toys.js';

export async function scale(root) {
  const D = await load('judge'); const small = narrow(); const N = D.review.length; const kind = (r) => (r[2] === r[3] ? 'same' : r[2] < r[3] ? 'harsh' : 'kind');
  const stage = h('div'); const big = h('b', { class: 'big' }); const bigText = h('span'); const box = h('div', { class: 'reader', 'aria-live': 'polite' });
  const filter = chips([['all', 'All answers'], ['simple', 'Simple'], ['two', 'Two-step']], 'all', (v) => set(v), 'Kind of question');
  const show = chips([['harsh', 'Too harsh'], ['kind', 'Too kind'], ['same', 'Matched']], 'harsh', (k) => sample(k), 'Show an answer');
  root.append(h('div', { class: 'board' }, h('div', { class: 'row spread pickrow' }, filter, h('span', { class: 'row', 'aria-live': 'polite' }, big, bigText)), stage, h('div', { class: 'row pickrow', style: 'margin-top:var(--space)' }, h('b', null, 'Show me one:'), show), box));

  const S = space(stage, { alt: 'A balance scale. The pan of marks that were too harsh is heavier than the pan of marks that were too kind. Most marks matched and sit in a tray in front.', height: 450, turn: 0.45, ...(small ? { wide: 9.6, high: 9.2, look: [0, 2.45, 0], from: [0, 5.2, 20] } : { wide: 12.5, high: 7.9, look: [0, 2.35, 0], from: [0, 5.2, 21] }) });
  const arm = small ? 2.9 : 3.5; const wood = '#cda276';
  const base = piece(S.scene, disc(6.6, 0.4, 0.15, 72), HUE.white, [0, -0.22, 0.6], { line: 0.06 }); base.scale.z = 0.5; base.castShadow = false; if (small) base.scale.x = 0.72;
  piece(S.scene, disc(1, 0.35, 0.12), wood, [0, 0.18, -0.9], { line: 0.05 }); piece(S.scene, pill(0.14, 3.9), wood, [0, 2.3, -0.9], { line: 0.05 }); const bird = owl(S.scene, [0, 4.62, -0.9], 0.95); S.pick(bird, 'The small marker, Qwen 2.5 (7B)', () => bird.nod());
  const beam = group(S.scene, [0, 4.35, -0.9]); piece(beam, pill(0.12, arm * 2), HUE.mango, [0, 0, 0], { rot: [0, 0, Math.PI / 2], line: 0.05 });
  const pan = (x, name, col) => { const g = group(S.scene, [x, 2, -0.9]); piece(g, disc(1.15, 0.16, 0.07), col, [0, 0, 0], { line: 0.05 }); for (const a of [-1, 1]) { const rope = piece(g, pill(0.025, 2.0), HUE.slate, [a * 0.55, 1.1, 0], { rot: [0, 0, a * 0.5], line: 0 }); rope.castShadow = false; } g.tag = S.label(g, name, { up: -0.55 }); return g; };
  const pans = { harsh: pan(-arm, 'Too harsh', HUE.punch), kind: pan(arm, 'Too kind', HUE.mango) };
  const tray = group(S.scene, [0, 0.1, 1.9]); const cols = small ? 8 : 10; piece(tray, roundBox(cols * 0.44 + 0.4, 0.2, 1.5, 0.09, 3), HUE.lilac, [0, 0, 0], { line: 0.05 }); const trayTag = S.label(tray, 'Matched', { up: -0.55 });
  S.pick(pans.harsh, 'Show a mark that was too harsh', () => { show.set('harsh'); sample('harsh'); }); S.pick(pans.kind, 'Show a mark that was too kind', () => { show.set('kind'); sample('kind'); }); S.pick(tray, 'Show a mark that matched', () => { show.set('same'); sample('same'); });
  const geo = roundBox(0.4, 0.1, 0.4, 0.05, 2); const tiles = new THREE.InstancedMesh(geo, toon('#ffffff', { own: true }), N); const edge = new THREE.InstancedMesh(geo, inkMat(0.03), N); tiles.castShadow = true; tiles.frustumCulled = edge.frustumCulled = false; edge.raycast = tiles.raycast = () => {}; edge.instanceMatrix = tiles.instanceMatrix; S.scene.add(tiles, edge);
  const COL = { same: new THREE.Color(HUE.mint), harsh: new THREE.Color(HUE.punch), kind: new THREE.Color(HUE.mango) };
  const st = D.review.map((r, i) => { tiles.setColorAt(i, COL[kind(r)]); return { r, k: kind(r), from: new THREE.Vector3(), to: new THREE.Vector3(), s: 0, sTo: 1, wait: 0, t: 1, on: true }; });
  let angle = 0; let clock = 0; const m = new THREE.Matrix4(); const p = new THREE.Vector3(); const qn = new THREE.Quaternion(); const v3 = new THREE.Vector3(); const where = (k) => (k === 'same' ? tray.position : pans[k].position);
  function write(dt) {
    clock += dt; const landed = { harsh: 0, kind: 0, same: 0 }; const all = { harsh: 0, kind: 0, same: 0 };
    for (const t of st) { if (!t.on) continue; all[t.k] += 1; if (clock - t.wait >= 0.55) landed[t.k] += 1; }
    const want = STILL ? (all.harsh - all.kind) : (landed.harsh - landed.kind); angle += (Math.max(-0.3, Math.min(0.3, want * 0.011)) - angle) * (STILL ? 1 : Math.min(1, dt * 4));
    beam.rotation.z = angle; for (const [k, x] of [['harsh', -1], ['kind', 1]]) pans[k].position.set(x * arm * Math.cos(angle), 4.35 - 2.35 + x * arm * Math.sin(angle), -0.9);
    st.forEach((t, i) => { const u = STILL ? 1 : Math.max(0, Math.min(1, (clock - t.wait) / 0.55)); const e = u * u * (3 - 2 * u); t.s += (t.sTo - t.s) * (STILL ? 1 : Math.min(1, dt * 9)); v3.copy(t.to).add(where(t.k)); p.lerpVectors(t.from, v3, e); p.y += Math.sin(u * Math.PI) * 1.1; m.compose(p, qn, v3.setScalar(Math.max(0.001, u > 0 ? t.s : 0.001))); tiles.setMatrixAt(i, m); });
    tiles.instanceMatrix.needsUpdate = true;
  }
  S.tick((dt) => { write(dt); bird.tick(dt); });
  function set(f) {
    const n = { harsh: 0, kind: 0, same: 0 }; clock = 0; let order = 0;
    for (const t of st) {
      t.on = f === 'all' || (f === 'two') === Boolean(t.r[1]); t.sTo = t.on ? 1 : 0; if (!t.on) { t.wait = -9; continue; }
      const i = n[t.k]; n[t.k] += 1; t.from.set((i % 2 ? 0.3 : -0.3), 5.6, -0.4); t.s = 1; t.wait = 0.15 + order * 0.009; order += 1;
      if (t.k === 'same') { const per = cols * 3; t.to.set((i % cols - (cols - 1) / 2) * 0.44, 0.16 + Math.floor(i / per) * 0.115, (Math.floor((i % per) / cols) - 1) * 0.44); } else t.to.set(((i % 4) % 2 - 0.5) * 0.46, 0.14 + Math.floor(i / 4) * 0.115, (Math.floor((i % 4) / 2) - 0.5) * 0.46);
    }
    pans.harsh.tag.text(`Too harsh: ${n.harsh}`); pans.kind.tag.text(`Too kind: ${n.kind}`); trayTag.text(`Matched: ${n.same}`);
    const at = { v: 0 }; const to = n.same / order; go(at, { v: to, duration: 1.6, onUpdate: () => { big.textContent = even(at.v); } }); bigText.textContent = `of ${order} marks held up`;
    if (STILL) { write(0); S.draw(); }
  }
  let turn = { harsh: 0, kind: 0, same: 0 };
  function sample(k) {
    const l = D.review.filter((r) => kind(r) === k); const r = l[(turn[k] * 7 + 3) % l.length]; turn[k] += 1;
    swap(box, h('b', null, curl(D.q[r[0]])), h('div', { class: 'pair' }, h('div', null, h('span', { class: 'muted' }, 'The known answer'), h('p', null, curl(D.gold[r[0]]))), h('div', null, h('span', { class: 'muted' }, 'What the AI said'), h('p', null, quote(r[4])))), h('div', { class: 'row', style: 'margin-top:var(--space)' }, mark(r[2]), h('span', null, `Small marker: ${SAYS[r[2]]}`), mark(r[3]), h('span', null, `Second check: ${SAYS[r[3]]}`)));
  }
  set('all'); sample('harsh');
}

export async function ragas(root) {
  const D = await load('judge'); const box = h('div', { class: 'reader', 'aria-live': 'polite' }); const fills = [];
  const all = D.ragas.map((r) => { const fill = h('i'); fills.push([fill, r.faith]); const b = h('button', { class: `tube${r.faith === 1 ? ' full' : ''}`, type: 'button', 'aria-label': `${curl(r.q)} RAGAS gave ${r.faith.toFixed(2)}.`, onclick: () => tell(r) }, fill, h('b', null, r.faith.toFixed(2))); return bindTip(b, curl(r.q)); });
  const tell = (r) => { all.forEach((b, i) => b.setAttribute('aria-pressed', String(D.ragas[i] === r))); swap(box, h('b', null, curl(r.q)), h('p', null, quote(r.a))); };
  root.append(h('div', { class: 'board' }, h('h3', null, 'RAGAS gave 4 of these 11 wrong answers a perfect score'), h('p', { class: 'muted tight' }, 'Its faithfulness score asks whether the pages back up an answer. Press a tube to read the answer.'), h('div', { class: 'tubes' }, all), box),
    h('details', { class: 'hood' }, h('summary', null, 'What else the scores missed'), h('p', null, 'On questions the documents can’t answer, correct refusals and made-up answers both averaged 0.25 for faithfulness. Answer relevancy preferred the made-up ones, 0.69 against 0.11.')));
  tell(D.ragas.find((r) => r.q.includes('barred')));
  const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { io.disconnect(); fills.forEach(([f, v], i) => { f.style.transitionDelay = `${i * 70}ms`; f.style.height = `${v * 100}%`; setTimeout(() => f.parentElement.classList.add('lit'), i * 70 + 450); }); } }); io.observe(root);
}
