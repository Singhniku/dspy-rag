/* Building blocks for the 3D boards.

   Everything is made from primitives in the same drawn style as the home page:
   three flat bands of light, one thin ink line round every object, no model files. */

import * as THREE from 'three';

export const INK = '#5b4839';
export const HUE = {
  ink: INK, white: '#fffdf9', paper: '#ffffff', mango: '#efb95f', punch: '#d97b78', mint: '#7cbb9f',
  violet: '#a493d3', sky: '#8fc1da', skin: '#e9b184', lilac: '#f3dcd2', grey: '#ddd3c6', slate: '#8a7462',
};

const bands = (() => {
  const tex = new THREE.DataTexture(new Uint8Array([120, 196, 255]), 3, 1, THREE.RedFormat);
  tex.minFilter = tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
})();

const mats = new Map();
/** A shared cel-shaded material. Pass `own` when its colour will be animated. */
export function toon(color, { own = false, ...extra } = {}) {
  const key = `${color}|${JSON.stringify(extra)}`;
  if (!own && mats.has(key)) return mats.get(key);
  const m = new THREE.MeshToonMaterial({ color, gradientMap: bands, ...extra });
  if (!own) mats.set(key, m);
  return m;
}
export const flat = (color, extra = {}) => new THREE.MeshBasicMaterial({ color, ...extra });

const lines = new Map();
/** The ink line: the same shape, pushed out along its normals and seen from inside. */
export function inkMat(width) {
  const key = width.toFixed(4);
  if (lines.has(key)) return lines.get(key);
  const m = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normalize(normal) * ${(width * 0.55).toFixed(4)};`);
  };
  m.customProgramCacheKey = () => `ink${key}`;
  lines.set(key, m);
  return m;
}

/** A box with rounded corners and smooth normals, so its ink line has no gaps. */
export function roundBox(w, h, d, r = 0.12, seg = 4) {
  r = Math.min(r, w / 2, h / 2, d / 2);
  const g = new THREE.BoxGeometry(w, h, d, seg * 2 + 1, seg * 2 + 1, seg * 2 + 1);
  const p = g.attributes.position; const n = g.attributes.normal;
  const inner = new THREE.Vector3(w / 2 - r, h / 2 - r, d / 2 - r);
  const v = new THREE.Vector3(); const c = new THREE.Vector3(); const half = new THREE.Vector3(w, h, d).multiplyScalar(0.5);
  for (let i = 0; i < p.count; i += 1) {
    v.fromBufferAttribute(p, i);
    // spread the grid so its middle column spans the flat face and the rest go to the corners
    for (const a of ['x', 'y', 'z']) {
      const u = v[a] / half[a];                       // -1..1
      const k = Math.round((u + 1) / 2 * (seg * 2 + 1));
      const t = k <= seg ? k / seg : (seg * 2 + 1 - k) / seg;    // 0 at the edge, 1 on the flat
      v[a] = Math.sign(u) * (inner[a] + r * Math.cos((t * Math.PI) / 2) * (t >= 1 ? 0 : 1));
      c[a] = Math.max(-inner[a], Math.min(inner[a], v[a]));
    }
    v.sub(c);
    if (v.lengthSq() < 1e-10) v.fromBufferAttribute(n, i);
    v.normalize();
    n.setXYZ(i, v.x, v.y, v.z);
    p.setXYZ(i, c.x + v.x * r, c.y + v.y * r, c.z + v.z * r);
  }
  return g;
}

export const ball = (r, w = 28, h = 20) => new THREE.SphereGeometry(r, w, h);
export const pill = (r, len, cap = 8, rad = 18) => new THREE.CapsuleGeometry(r, len, cap, rad);
export const ring = (r, t, seg = 40) => new THREE.TorusGeometry(r, t, 12, seg);
/** A cylinder with softened rims (a lathe), so the ink line stays closed. */
export function disc(r, h, soft = 0.06, seg = 48) {
  soft = Math.min(soft, h / 2, r / 2);
  const pts = [new THREE.Vector2(0.0001, -h / 2)];
  for (let i = 0; i <= 5; i += 1) { const a = (i / 5) * Math.PI / 2; pts.push(new THREE.Vector2(r - soft + Math.sin(a) * soft, -h / 2 + soft - Math.cos(a) * soft)); }
  for (let i = 0; i <= 5; i += 1) { const a = (i / 5) * Math.PI / 2; pts.push(new THREE.Vector2(r - soft + Math.cos(a) * soft, h / 2 - soft + Math.sin(a) * soft)); }
  pts.push(new THREE.Vector2(0.0001, h / 2));
  return new THREE.LatheGeometry(pts, seg);
}

/** One drawn object: a toon mesh with its ink line. */
export function piece(parent, geo, color, at = [0, 0, 0], { line = 0.04, shadow = true, rot = null, own = false, mat = null } = {}) {
  const m = new THREE.Mesh(geo, mat || (color.isMaterial ? color : toon(color, { own })));
  m.position.set(...at);
  if (rot) m.rotation.set(...rot);
  m.castShadow = shadow; m.receiveShadow = shadow;
  if (line) { const o = new THREE.Mesh(geo, inkMat(line)); o.raycast = () => {}; m.add(o); }
  parent?.add(m);
  return m;
}
/** A see-through container: pale inside, so the ink line at the back doesn't show through. */
export function glass(parent, geo, at = [0, 0, 0], { line = 0.055, tint = '#fbf4ea' } = {}) {
  const g = group(parent, at);
  piece(g, geo, tint, [0, 0, 0], { line, shadow: false, mat: new THREE.MeshBasicMaterial({ color: tint, side: THREE.BackSide }) });
  const f = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.22, depthWrite: false })); f.renderOrder = 3; f.raycast = () => {}; g.add(f);
  return g;
}
export function group(parent, at = [0, 0, 0], rot = null) {
  const g = new THREE.Group();
  g.position.set(...at);
  if (rot) g.rotation.set(...rot);
  parent?.add(g);
  return g;
}

/* ---------------- words on things ---------------- */

/* the site's own families (css/theme.css), read when drawing so custom lettering follows */
const cssFont = (name, fallback) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
export const font = (px, { weight = 600, body = false } = {}) => `${weight} ${px}px ${cssFont('--font', '"Cabin", sans-serif')}`;

export function wrap(ctx, text, width) {
  const out = []; let line = '';
  for (const word of String(text).split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > width && line) { out.push(line); line = word; } else line = next;
  }
  if (line) out.push(line);
  return out;
}

const drawn = new Set();
/** Paint words again: all of them when the page's fonts turn up late, or only those that take the theme's ink. */
export const repaint = (onlyAir = false) => { for (const r of drawn) { const m = r.deref(); if (!m) drawn.delete(r); else if (!onlyAir || m.air) m.redraw(); } };
/** Ink for words with nothing behind them but sky: brown by day, cream by night, whatever suits a custom theme. */
export const airInk = () => getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || INK;

/** A flat drawing surface in the world. `draw(ctx, w, h)` works in 100 px per unit. */
export function board(parent, w, h, draw, at = [0, 0, 0], { res = 2, rot = null, transparent = true } = {}) {
  const cv = document.createElement('canvas');
  cv.width = Math.round(w * 100 * res); cv.height = Math.round(h * 100 * res);
  const ctx = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent, depthWrite: !transparent, polygonOffset: true, polygonOffsetFactor: -1 }));
  m.position.set(...at);
  if (rot) m.rotation.set(...rot);
  let last = draw;
  m.redraw = (fn = last) => {
    last = fn;
    ctx.setTransform(res, 0, 0, res, 0, 0);
    ctx.clearRect(0, 0, w * 100, h * 100);
    ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    fn(ctx, w * 100, h * 100);
    tex.needsUpdate = true;
  };
  m.redraw();
  drawn.add(new WeakRef(m));
  m.raycast = () => {};
  parent?.add(m);
  return m;
}

/** A word with the white cut edge the headings have. Height is in world units. */
export function word(parent, text, height, at = [0, 0, 0], { color = INK, edge = '#fff', face = false, weight = 600, align = 'center' } = {}) {
  const probe = document.createElement('canvas').getContext('2d');
  probe.font = font(100, { weight });
  const w = (probe.measureText(text).width / 100) * height + height * 0.5;
  const px = height * 100;
  const draw = (t) => (ctx, W, H) => {
    ctx.font = font(px, { weight }); ctx.textAlign = 'center';
    if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = px * 0.24; ctx.strokeText(t, W / 2, H / 2 + px * 0.04); }
    ctx.fillStyle = color; ctx.fillText(t, W / 2, H / 2 + px * 0.04);
  };
  const m = board(parent, w, height * 1.5, draw(text), at, { res: Math.min(4, Math.max(1.2, 1.5 / height)) });
  if (align === 'left') m.geometry.translate(w / 2 - height * 0.25, 0, 0);
  if (align === 'right') m.geometry.translate(-w / 2 + height * 0.25, 0, 0);
  if (face) { m.userData.face = true; m.material.depthTest = false; m.renderOrder = 6; }     // the engine turns these to the camera
  m.say = (t) => m.redraw(draw(t));
  return m;
}

/** A sheet of paper with something drawn on it. */
export function sheet(parent, w, h, draw, at = [0, 0, 0], { color = HUE.paper, thick = 0.09, r = 0.14, line = 0.045, rot = null, res = 2 } = {}) {
  const g = group(parent, at, rot);
  g.body = piece(g, roundBox(w, h, thick, Math.min(r, thick / 2 + 0.02), 3), color, [0, 0, 0], { line, own: true });
  g.face = board(g, w * 0.94, h * 0.94, draw, [0, 0, thick / 2 + 0.012], { res });
  return g;
}

export const tick = (ctx, x, y, s, color = '#fff', lw = s * 0.32) => {
  ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.beginPath();
  ctx.moveTo(x - s * 0.5, y); ctx.lineTo(x - s * 0.12, y + s * 0.38); ctx.lineTo(x + s * 0.52, y - s * 0.42); ctx.stroke();
};
export const cross = (ctx, x, y, s, color = '#fff', lw = s * 0.32) => {
  ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.beginPath();
  ctx.moveTo(x - s * 0.42, y - s * 0.42); ctx.lineTo(x + s * 0.42, y + s * 0.42);
  ctx.moveTo(x + s * 0.42, y - s * 0.42); ctx.lineTo(x - s * 0.42, y + s * 0.42); ctx.stroke();
};

/* ---------------- the robot ---------------- */

/** The little robot from the project cards, with a face that can move. */
export function robot(parent, at = [0, 0, 0], { scale = 1, body = HUE.white, knob = HUE.punch } = {}) {
  const g = group(parent, at); g.scale.setScalar(scale);
  const all = group(g);
  const head = group(all, [0, 0.86, 0]);
  piece(head, roundBox(1.36, 1.04, 0.98, 0.36, 5), body, [0, 0, 0], { line: 0.05 });
  piece(head, pill(0.045, 0.2), INK, [0, 0.66, 0], { line: 0 });
  const bulb = piece(head, ball(0.14), knob, [0, 0.85, 0], { line: 0.045, own: true });
  const face = group(head, [0, 0, 0.5]);
  const eyes = [-0.27, 0.27].map((x) => {
    const e = group(face, [x, 0.06, 0]);
    const d = new THREE.Mesh(ball(0.105, 20, 14), flat(INK)); d.scale.z = 0.35; e.add(d);
    const s = new THREE.Mesh(ball(0.032, 10, 8), flat('#fff')); s.position.set(0.035, 0.04, 0.04); e.add(s);
    return e;
  });
  const mouth = (arc, r, rot) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.026, 8, 20, arc), flat(INK)); m.rotation.z = rot; m.position.y = -0.13; face.add(m); return m; };
  const smile = mouth(Math.PI * 0.8, 0.13, Math.PI * 1.1);
  const frown = mouth(Math.PI * 0.8, 0.12, Math.PI * 0.1); frown.position.y = -0.27;
  const oh = new THREE.Mesh(ball(0.07, 16, 12), flat(INK)); oh.scale.set(1, 1.15, 0.3); oh.position.y = -0.18; face.add(oh);
  for (const x of [-0.45, 0.45]) { const c = new THREE.Mesh(ball(0.075, 14, 10), flat('#f3c6bf')); c.scale.set(1.15, 0.7, 0.2); c.position.set(x, -0.1, -0.03); face.add(c); }
  const wheels = [-0.34, 0.34].map((x) => {
    const w = group(all, [x, 0.2, 0]);
    piece(w, ball(0.2, 20, 14), HUE.mango, [0, 0, 0], { line: 0.045 });
    return w;
  });
  const hands = [-1, 1].map((s) => piece(all, ball(0.15, 18, 14), body, [s * 0.92, 0.66, 0.18], { line: 0.045 }));
  const rest = hands.map((h) => h.position.clone());

  let blink = 2 + Math.random() * 3; let mood = 'smile'; let t = Math.random() * 9;
  g.parts = { all, head, face, eyes, hands, wheels, bulb };
  g.mood = (m) => { mood = m; smile.visible = m === 'smile'; frown.visible = m === 'sad'; oh.visible = m === 'oh'; };
  g.mood('smile');
  g.look = new THREE.Vector2();
  g.hold = (i, x, y, z) => { hands[i].goal = x == null ? rest[i] : new THREE.Vector3(x, y, z); };
  g.tick = (dt, moving = 0) => {
    t += dt; blink -= dt;
    if (blink < -0.13) blink = 2.2 + Math.random() * 3.4;
    const lid = blink < 0 ? 0.12 : 1;
    for (const e of eyes) { e.scale.y += (lid - e.scale.y) * Math.min(1, dt * 40); e.position.y = 0.06 + g.look.y * 0.05; }
    face.position.x += (g.look.x * 0.12 - face.position.x) * Math.min(1, dt * 6);
    head.rotation.y += (g.look.x * 0.32 - head.rotation.y) * Math.min(1, dt * 6);
    head.rotation.x += (-g.look.y * 0.16 - head.rotation.x) * Math.min(1, dt * 6);
    head.position.y = 0.86 + Math.sin(t * 2.1) * 0.022;
    for (const w of wheels) w.rotation.x += moving * dt * 6;
    all.rotation.z += (moving * -0.05 - all.rotation.z) * Math.min(1, dt * 5);
    hands.forEach((h, i) => { h.position.lerp(h.goal || rest[i], Math.min(1, dt * 9)); });
  };
  g.hop = () => { if (window.gsap) window.gsap.fromTo(all.position, { y: 0 }, { y: 0.5, duration: 0.22, yoyo: true, repeat: 1, ease: 'power2.out' }); };
  g.isRobot = true;
  return g;
}

/** A round sticker of ground, like the one she stands on at home. */
export function island(parent, r, { top = '#ffffff', at = [0, 0, 0], h = 0.5, squash = 0.72 } = {}) {
  const g = group(parent, at);
  const a = piece(g, disc(r, 0.16, 0.07, 72), top, [0, -0.08, 0], { line: 0.07 }); a.castShadow = false;
  const b = piece(g, disc(r * 0.985, h, 0.2, 72), HUE.lilac, [0, -0.2 - h / 2, 0], { line: 0.07 }); b.castShadow = false; b.receiveShadow = false;
  g.scale.z = squash;
  return g;
}
