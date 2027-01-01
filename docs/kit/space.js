/* A 3D board. It draws only while its page is open and the board is on the screen,
   fits itself to phones, and stands still for people who ask for less motion.

     const S = space(root, { alt: 'A robot reads a question', wide: 12, high: 6, look: [0, 1.4, 0], from: [0, 4, 14] });
     robot(S.scene, [0, 0, 0]);                       // things from toy.js
     S.label(obj, 'The robot', { up: 1.9 });          // words are page text, never painted in 3D
     S.pick(obj, 'What it is', () => { … });          // hover shows the words, a press or Enter runs the function
     S.tick((dt, t) => { … });                        // called every frame, and once when standing still

   `wide` and `high` are how much of the world must always be in view, whatever the screen. */

import * as THREE from 'three';
import { h, STILL, showTip, hideTip } from './dom.js';

export { THREE };

export function space(root, { alt, height = 430, wide = 12, high = 6, look = [0, 1, 0], from = [0, 4, 14], fov = 30, turn = 0.5, shadow = 9, floor = false }) {
  const canvas = h('canvas', { role: 'img', 'aria-label': alt });
  const over = h('div', { class: 'space__over' }); const keys = h('div', { class: 'space__keys' });
  const box = h('div', { class: 'space', style: `--space-h:${height}px` }, canvas, over, keys);
  root.append(box);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, 2, 0.1, 400);
  const air = new THREE.HemisphereLight('#ffffff', '#eadfce', 1.7); scene.add(air);
  const sun = new THREE.DirectionalLight('#fff4e6', 2.1); sun.position.set(-5, 11, 9); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 2; sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -shadow, right: shadow, top: shadow, bottom: -shadow, near: 1, far: 50 }); scene.add(sun);
  if (floor) { const f = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ opacity: 0.1 })); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; scene.add(f); }

  const aim = new THREE.Vector3(...look); const eye = new THREE.Vector3(...from).sub(aim); const far = eye.length(); eye.normalize();
  const ticks = []; const labels = []; const picks = [];
  let renderer = null; let W = 0; let H = 0; let shown = false; let on = false; let raf = 0; let last = 0; let t = 0; let yaw = 0; let goal = 0; let dirty = true;
  const ratio = () => Math.min(2, devicePixelRatio || 1);

  const night = () => { const d = document.documentElement.dataset.theme === 'dark'; air.intensity = d ? 1.15 : 1.7; air.color.set(d ? '#d9d4f2' : '#ffffff'); sun.intensity = d ? 1.6 : 2.1; draw(); };
  document.addEventListener('themechange', night);

  function place() {
    const tv = Math.tan((camera.fov * Math.PI) / 360);
    const dist = Math.max(far * 0.4, high / 2 / tv, wide / 2 / (tv * camera.aspect));
    camera.position.copy(eye).applyAxisAngle(THREE.Object3D.DEFAULT_UP, yaw).multiplyScalar(dist).add(aim);
    camera.lookAt(aim);
  }
  function size() {
    const w = box.clientWidth; const hh = box.clientHeight; if (!w || !hh || !renderer) return;
    if (w !== W || hh !== H) { W = w; H = hh; renderer.setPixelRatio(ratio()); renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); dirty = true; }
  }
  const v = new THREE.Vector3();
  function words() {
    const put = [];
    for (const l of labels) {
      l.obj.getWorldPosition(v); v.y += l.up; v.x += l.right; v.project(camera);
      const hide = !l.on || v.z > 1 || (l.obj.visible === false);
      l.el.hidden = hide; if (hide) continue;
      const w = l.w || (l.w = l.el.offsetWidth); const hh = l.h || (l.h = l.el.offsetHeight);
      const x = Math.min(W - w - 4, Math.max(4, ((v.x + 1) / 2) * W - w / 2)); let y = Math.min(H - hh - 4, Math.max(4, ((1 - v.y) / 2) * H - hh / 2));
      for (let k = 0; k < 6; k += 1) { const hit = put.find((p) => x < p.x + p.w + 6 && x + w + 6 > p.x && y < p.y + p.h + 3 && y + hh + 3 > p.y); if (!hit) break; y = hit.y - hh - 4 > 2 ? hit.y - hh - 4 : hit.y + hit.h + 4; }
      put.push({ x, y, w, h: hh }); l.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    }
  }
  function draw() { if (!renderer) { dirty = true; return; } size(); place(); renderer.render(scene, camera); words(); dirty = false; }
  function frame(now) {
    raf = 0; if (!on || !renderer) return;
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; t += dt;
    yaw += (goal - yaw) * Math.min(1, dt * 7);
    for (const f of ticks) f(dt, t);
    draw(); raf = requestAnimationFrame(frame);
  }
  async function wake() {
    const want = shown && !document.hidden && (box.closest('.page')?.classList.contains('on') ?? true);
    if (want === on) return;
    on = want;
    if (!on) { cancelAnimationFrame(raf); raf = 0; return; }
    if (!renderer) {
      try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' }); } catch { box.classList.add('space--off'); return; }
      renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; W = 0; size(); place(); night();
      await renderer.compileAsync(scene, camera).catch(() => {});
      for (const f of ticks) f(0, t); draw();          // one finished picture first, so nobody meets an empty board
      box.classList.add('space--on');
    }
    if (STILL) { for (const f of ticks) f(0, t); draw(); return; }
    last = performance.now(); if (!raf && on) raf = requestAnimationFrame(frame);
  }
  new IntersectionObserver((es) => { shown = es[es.length - 1].isIntersecting; wake(); }, { rootMargin: '80px' }).observe(box);
  new ResizeObserver(() => { for (const l of labels) l.w = 0; if (STILL || !on) draw(); }).observe(box);
  document.addEventListener('visibilitychange', wake);
  const page = box.closest('.page');
  page?.addEventListener('shown', wake);
  page?.addEventListener('hidden', wake);

  /* ---------- pointing and turning ---------- */
  const ray = new THREE.Raycaster(); const at = new THREE.Vector2(); let down = null; let over3 = null;
  const find = (e) => {
    const r = canvas.getBoundingClientRect(); at.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); ray.setFromCamera(at, camera);
    const hit = ray.intersectObjects(picks.map((p) => p.obj), true)[0]; if (!hit) return null;
    let o = hit.object; while (o) { const p = picks.find((x) => x.obj === o); if (p) return p; o = o.parent; } return null;
  };
  canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, yaw: goal, moved: false }; });
  canvas.addEventListener('pointermove', (e) => {
    if (down && e.buttons) { const dx = e.clientX - down.x; if (Math.abs(dx) > 5) down.moved = true; if (down.moved && turn) { goal = Math.max(-turn, Math.min(turn, down.yaw - dx * 0.005)); if (STILL) { yaw = goal; draw(); } } return; }
    over3 = find(e); canvas.style.cursor = over3?.fn ? 'pointer' : turn ? 'grab' : '';
    if (over3?.text) showTip(e.clientX, e.clientY, typeof over3.text === 'function' ? over3.text() : over3.text); else hideTip();
  });
  canvas.addEventListener('pointerleave', () => { hideTip(); down = null; });
  canvas.addEventListener('pointerup', (e) => { if (down && !down.moved) { const p = find(e); if (p) { if (p.fn) p.fn(); else showTip(e.clientX, e.clientY, typeof p.text === 'function' ? p.text() : p.text); if (STILL) draw(); } } down = null; });

  return {
    scene, camera, box, canvas, draw: () => { if (STILL || !on) draw(); },
    tick: (f) => { ticks.push(f); },
    /** Words that follow a thing. Returns { text(newWords), show(bool) }. */
    label(obj, text, { up = 1, right = 0, kind = '' } = {}) {
      const el = h('span', { class: `space__label ${kind}` }, text); over.append(el);
      const l = { obj, el, up, right, on: true, w: 0, h: 0 }; labels.push(l);
      return { el, text(x) { if (el.textContent !== x) { el.textContent = x; l.w = 0; } }, show(x) { l.on = x; } };
    },
    pick(obj, text, fn) {
      picks.push({ obj, text, fn });
      if (fn) { const say = typeof text === 'function' ? text() : text; keys.append(h('button', { type: 'button', onclick: () => { fn(); if (STILL) draw(); } }, say)); }
      return obj;
    },
    get on() { return on; }, get needs() { return dirty; },
  };
}
