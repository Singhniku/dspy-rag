/* 3D things these pages share, built from the kit's pieces. */
import * as THREE from 'three';
import { HUE, INK, piece, group, board, roundBox, ball, disc, flat, font, tick, cross } from '../kit/toy.js';

export const DOC = { Leave: HUE.mint, Expenses: HUE.mango, Security: HUE.violet, Engineering: HUE.sky };
const LINES = [0.78, 0.58, 0.72, 0.44];

/** One short policy page, in its document's colour. */
export function page(parent, doc, at = [0, 0, 0], w = 0.68, hh = 0.84) {
  const g = group(parent, at);
  g.body = piece(g, roundBox(w, hh, 0.12, 0.1, 3), DOC[doc], [0, 0, 0], { line: 0.04 });
  board(g, w * 0.8, hh * 0.78, (c, W, H) => { c.fillStyle = '#ffffffd8'; LINES.forEach((l, i) => { c.beginPath(); c.roundRect(W * 0.06, H * (0.08 + i * 0.24), W * l, H * 0.11, 3); c.fill(); }); }, [0, 0, 0.075], { res: 1.5 });
  return g;
}
/** A round stamp: tick, cross or a half. */
export function stamp(parent, m, at, r = 0.36) {
  const g = group(parent, at);
  piece(g, disc(r, 0.14, 0.05, 32), m === 1 ? HUE.mint : m === 0 ? HUE.punch : HUE.mango, [0, 0, 0], { rot: [Math.PI / 2, 0, 0], line: 0.045 });
  board(g, r * 1.7, r * 1.7, (c, w, hh) => {
    if (m === 1) tick(c, w / 2, hh / 2, w * 0.44); else if (m === 0) cross(c, w / 2, hh / 2, w * 0.42);
    else { c.fillStyle = '#fff'; c.font = font(hh * 0.66, { weight: 700 }); c.textAlign = 'center'; c.fillText('½', w / 2, hh * 0.53); }
  }, [0, 0, 0.09], { res: 3 });
  return g;
}
/** The marker: a small owl that can flap. */
export function owl(parent, at = [0, 0, 0], scale = 1) {
  const g = group(parent, at); g.scale.setScalar(scale); const all = group(g); const brown = '#c6a78d'; const cream = '#f7e5bb';
  const body = piece(all, ball(0.56), brown, [0, 0.66, 0], { line: 0.05 }); body.scale.set(1, 1.18, 0.88);
  const belly = piece(all, ball(0.4), cream, [0, 0.5, 0.2], { line: 0 }); belly.scale.set(0.95, 1.05, 0.82);
  for (const x of [-1, 1]) {
    piece(all, new THREE.ConeGeometry(0.16, 0.34, 14), brown, [x * 0.34, 1.3, 0], { rot: [0, 0, -x * 0.35], line: 0.04 });
    const eye = piece(all, ball(0.215), HUE.white, [x * 0.215, 0.95, 0.38], { line: 0.045 }); eye.scale.z = 0.5;
    const dot = new THREE.Mesh(ball(0.095, 16, 12), flat(INK)); dot.position.set(x * 0.185, 0.94, 0.5); dot.scale.z = 0.4; all.add(dot);
    const shine = new THREE.Mesh(ball(0.03, 8, 6), flat('#fff')); shine.position.set(x * 0.185 + 0.035, 0.98, 0.54); all.add(shine);
    piece(all, ball(0.11, 14, 10), HUE.mango, [x * 0.2, 0.04, 0.18], { line: 0.035 });
  }
  piece(all, new THREE.ConeGeometry(0.1, 0.22, 12), HUE.mango, [0, 0.8, 0.55], { rot: [Math.PI * 0.62, 0, 0], line: 0.03 });
  const wings = [-1, 1].map((x) => { const w = group(all, [x * 0.5, 0.86, 0]); const m = piece(w, ball(0.34), brown, [x * 0.1, -0.24, 0], { line: 0.045 }); m.scale.set(0.42, 1, 0.72); return w; });
  let beat = 0; let t = 0;
  g.fly = (on) => { beat = on ? 1 : 0; };
  g.tick = (dt) => { t += dt; wings.forEach((w, i) => { const want = beat ? (i ? 1 : -1) * (0.95 + Math.sin(t * 26) * 0.6) : 0; w.rotation.z += (want - w.rotation.z) * Math.min(1, dt * 20); }); };
  g.nod = () => window.gsap?.fromTo(all.rotation, { x: 0 }, { x: 0.35, duration: 0.14, yoyo: true, repeat: 1 });
  return g;
}
/** Send something along an arc as part of a timeline. */
export function arc(tl, obj, to, at, { duration = 0.55, lift = 1.2, ease = 'power1.inOut', start, done } = {}) {
  const from = new THREE.Vector3(); const end = new THREE.Vector3(...to); const k = { v: 0 };
  tl.add(() => { from.copy(obj.position); start?.(); }, at);
  tl.fromTo(k, { v: 0 }, { v: 1, duration, ease, immediateRender: false, onUpdate: () => { obj.position.lerpVectors(from, end, k.v); obj.position.y += Math.sin(k.v * Math.PI) * lift; } }, at + 0.001);
  tl.add(() => { obj.position.copy(end); done?.(); }, at + duration + 0.002);
}
