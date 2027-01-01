/* The cast every project page shares: a robot, a person and an owl that marks things.
   All drawn here in code. Colours come from the look, through CSS variables. */

import { s, swap } from './dom.js';

export const OUTLINE = { stroke: 'var(--c-line)', 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' };

const ROBOT_MOUTH = {
  idle: 'M-11 -22Q0 -15 11 -22',
  happy: 'M-14 -24Q0 -6 14 -24Z',
  sad: 'M-12 -17Q0 -29 12 -17',
  think: 'M-8 -20H8',
  talk: 'M-9 -21Q0 -11 9 -21Q0 -26 -9 -21Z',
};
const ROBOT_ARMS = {
  idle: ['M-32 24Q-48 30 -50 46', 'M32 24Q48 30 50 46'],
  happy: ['M-32 24Q-52 18 -58 -4', 'M32 24Q52 18 58 -4'],
  sad: ['M-32 26Q-42 40 -40 56', 'M32 26Q42 40 40 56'],
  think: ['M-32 24Q-48 30 -50 46', 'M32 26Q52 18 30 2'],
  talk: ['M-32 24Q-50 28 -56 14', 'M32 24Q48 30 50 46'],
};

/* The agent. Its antenna bulb glows with its mood. */
export function robot(mood = 'idle', extra = '') {
  const arm = () => s('path', { class: 'r-arm', fill: 'none', stroke: 'var(--c-robot-dark)', 'stroke-width': 11, 'stroke-linecap': 'round' });
  const left = arm();
  const right = arm();
  const g = s('g', { class: `robot ${extra}` },
    s('ellipse', { cx: -17, cy: 68, rx: 15, ry: 8, fill: 'var(--c-robot-dark)', ...OUTLINE }),
    s('ellipse', { cx: 17, cy: 68, rx: 15, ry: 8, fill: 'var(--c-robot-dark)', ...OUTLINE }),
    left, right,
    s('rect', { x: -33, y: 8, width: 66, height: 56, rx: 22, fill: 'var(--c-robot)', ...OUTLINE }),
    s('circle', { class: 'r-heart', cx: 0, cy: 34, r: 8, fill: 'var(--c-glow)' }),
    s('line', { x1: 0, y1: -68, x2: 0, y2: -84, ...OUTLINE }),
    s('circle', { class: 'r-bulb', cx: 0, cy: -90, r: 8, fill: 'var(--c-glow)', ...OUTLINE }),
    s('rect', { x: -50, y: -70, width: 100, height: 80, rx: 32, fill: 'var(--c-robot)', ...OUTLINE }),
    s('rect', { x: -38, y: -57, width: 76, height: 52, rx: 21, fill: 'var(--c-screen)' }),
    s('g', { class: 'blink' },
      s('ellipse', { cx: -16, cy: -37, rx: 6.5, ry: 8, fill: 'var(--c-eye)' }),
      s('ellipse', { cx: 16, cy: -37, rx: 6.5, ry: 8, fill: 'var(--c-eye)' })),
    s('path', { class: 'r-brow', d: '', stroke: 'var(--c-eye)', 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round' }),
    s('path', { class: 'r-mouth', fill: 'none', stroke: 'var(--c-eye)', 'stroke-width': 3.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
    s('circle', { cx: -28, cy: -20, r: 4.5, fill: 'var(--c-cheek)', opacity: 0.85 }),
    s('circle', { cx: 28, cy: -20, r: 4.5, fill: 'var(--c-cheek)', opacity: 0.85 }),
    s('path', { d: 'M-53 -36C-55 -92 55 -92 53 -36', fill: 'none', stroke: 'var(--c-gear)', 'stroke-width': 7, 'stroke-linecap': 'round' }),
    s('rect', { x: -61, y: -45, width: 15, height: 30, rx: 7, fill: 'var(--c-gear)', ...OUTLINE }),
    s('rect', { x: 46, y: -45, width: 15, height: 30, rx: 7, fill: 'var(--c-gear)', ...OUTLINE }),
    s('path', { d: 'M-54 -18Q-52 6 -24 3', fill: 'none', stroke: 'var(--c-gear)', 'stroke-width': 4, 'stroke-linecap': 'round' }),
    s('circle', { cx: -21, cy: 3, r: 5, fill: 'var(--c-gear)' }));
  setRobot(g, mood);
  return g;
}

export function setRobot(g, mood) {
  const [a, b] = g.querySelectorAll('.r-arm');
  a.setAttribute('d', ROBOT_ARMS[mood][0]);
  b.setAttribute('d', ROBOT_ARMS[mood][1]);
  const mouth = g.querySelector('.r-mouth');
  mouth.setAttribute('d', ROBOT_MOUTH[mood]);
  mouth.style.fill = mood === 'happy' || mood === 'talk' ? 'var(--c-eye)' : 'none';
  g.querySelector('.r-brow').setAttribute('d', mood === 'sad' ? 'M-24 -48L-10 -52M24 -48L10 -52' : mood === 'think' ? 'M-24 -50H-9M9 -53L24 -49' : '');
  const glow = mood === 'happy' ? 'var(--pass)' : mood === 'sad' ? 'var(--fail)' : 'var(--c-glow)';
  g.querySelector('.r-bulb').style.fill = glow;
  g.querySelector('.r-heart').style.fill = glow;
}

/* The customer on the phone. */
export function caller(extra = '') {
  return s('g', { class: `caller ${extra}` },
    s('path', { d: 'M-40 70C-40 26 -24 12 0 12C24 12 40 26 40 70Z', fill: 'var(--c-shirt)', ...OUTLINE }),
    s('rect', { x: -9, y: 2, width: 18, height: 18, rx: 7, fill: 'var(--c-skin)' }),
    s('circle', { cx: 0, cy: -22, r: 33, fill: 'var(--c-skin)', ...OUTLINE }),
    s('path', { d: 'M-34 -20C-40 -66 40 -68 34 -20C24 -30 22 -38 20 -44C6 -30 -16 -32 -26 -40C-26 -30 -28 -24 -34 -20Z', fill: 'var(--c-hair)', ...OUTLINE }),
    s('g', { class: 'blink' }, s('circle', { cx: -11, cy: -17, r: 3.6, fill: 'var(--c-line)' }), s('circle', { cx: 11, cy: -17, r: 3.6, fill: 'var(--c-line)' })),
    s('path', { d: 'M-7 -5Q0 2 7 -5', fill: 'none', ...OUTLINE }),
    s('circle', { cx: -20, cy: -8, r: 5, fill: 'var(--c-cheek)', opacity: 0.8 }),
    s('circle', { cx: 20, cy: -8, r: 5, fill: 'var(--c-cheek)', opacity: 0.8 }),
    s('rect', { x: 26, y: -38, width: 15, height: 38, rx: 6, fill: 'var(--c-gear)', transform: 'rotate(18 33 -19)', ...OUTLINE }),
    s('circle', { cx: 30, cy: 4, r: 10, fill: 'var(--c-skin)', ...OUTLINE }));
}

/* The marker: an owl with a clipboard. */
export function owl(mood = 'idle', extra = '') {
  const g = s('g', { class: `owl ${extra}` },
    s('path', { d: 'M-32 -34L-36 -62L-10 -46ZM32 -34L36 -62L10 -46Z', fill: 'var(--c-owl)', ...OUTLINE }),
    s('ellipse', { cx: 0, cy: 4, rx: 42, ry: 54, fill: 'var(--c-owl)', ...OUTLINE }),
    s('ellipse', { cx: 0, cy: 22, rx: 26, ry: 30, fill: 'var(--c-belly)' }),
    s('path', { d: 'M-12 16q6 6 12 0q6 6 12 0M-12 30q6 6 12 0q6 6 12 0', fill: 'none', stroke: 'var(--c-owl)', 'stroke-width': 2.5 }),
    s('circle', { cx: -16, cy: -20, r: 16, fill: '#fff', ...OUTLINE }),
    s('circle', { cx: 16, cy: -20, r: 16, fill: '#fff', ...OUTLINE }),
    s('g', { class: 'blink' }, s('circle', { cx: -14, cy: -19, r: 6.5, fill: '#2a1f1a' }), s('circle', { cx: 14, cy: -19, r: 6.5, fill: '#2a1f1a' }),
      s('circle', { cx: -12, cy: -21.5, r: 2, fill: '#fff' }), s('circle', { cx: 16, cy: -21.5, r: 2, fill: '#fff' })),
    s('path', { d: 'M-7 -7L0 4L7 -7Z', fill: 'var(--c-beak)', ...OUTLINE }),
    s('ellipse', { cx: -16, cy: 56, rx: 10, ry: 6, fill: 'var(--c-beak)', ...OUTLINE }),
    s('ellipse', { cx: 16, cy: 56, rx: 10, ry: 6, fill: 'var(--c-beak)', ...OUTLINE }),
    s('g', { transform: 'translate(34 18) rotate(8)' },
      s('rect', { x: -19, y: -24, width: 38, height: 50, rx: 6, fill: '#fffdf6', ...OUTLINE }),
      s('rect', { x: -9, y: -29, width: 18, height: 9, rx: 3, fill: 'var(--c-gear)' }),
      s('path', { d: 'M-11 -11H11M-11 -3H6', stroke: '#c9bfae', 'stroke-width': 2.5 }),
      s('path', { class: 'o-mark', d: '', fill: 'none', 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })),
    s('path', { d: 'M-40 -2C-56 14 -52 36 -36 42C-36 26 -34 12 -40 -2Z', fill: 'var(--c-owl)', ...OUTLINE }));
  setOwl(g, mood);
  return g;
}

export function setOwl(g, mood) {
  const mark = g.querySelector('.o-mark');
  mark.setAttribute('d', mood === 'happy' ? 'M-9 12l6 7l12 -15' : mood === 'sad' ? 'M-8 6l16 16M8 6l-16 16' : '');
  mark.style.stroke = mood === 'happy' ? 'var(--pass)' : 'var(--fail)';
}

/* A character on its own, for use outside a scene. */
export function portrait(kind, mood, size) {
  const view = { robot: '-66 -102 132 180', head: '-66 -102 132 118', caller: '-44 -66 88 90', owl: '-58 -66 116 130' }[kind];
  const art = kind === 'owl' ? owl(mood) : kind === 'caller' ? caller() : robot(mood);
  const [, , w, h_] = view.split(' ').map(Number);
  return s('svg', { class: `portrait ${kind}`, viewBox: view, width: size, height: Math.round((size * h_) / w), 'aria-hidden': 'true' }, art);
}

/* Break a sentence into lines that fit a speech bubble. */
export function wrap(text, most) {
  const lines = [''];
  for (const word of text.split(' ')) {
    const line = lines[lines.length - 1];
    if (line && `${line} ${word}`.length > most) lines.push(word);
    else lines[lines.length - 1] = line ? `${line} ${word}` : word;
  }
  return lines;
}

/* A speech bubble drawn in a scene. `tail` is the x of the speaker. */
export function bubble(x, y, width, tail) {
  const box = s('rect', { x, y, width, height: 40, rx: 16, fill: 'var(--c-bubble)', ...OUTLINE });
  const tip = s('path', { fill: 'var(--c-bubble)', ...OUTLINE });
  const cover = s('path', { stroke: 'var(--c-bubble)', 'stroke-width': 5 });
  const words = s('text', { class: 'said', 'text-anchor': 'middle' });
  const g = s('g', { class: 'bubble' }, box, tip, cover, words);
  g.say = (text) => {
    g.style.display = text ? '' : 'none';
    if (!text) return;
    const lines = wrap(text, Math.floor((width - 20) / 7.4));
    const height = lines.length * 18 + 18;
    box.setAttribute('height', height);
    const at = Math.min(Math.max(tail, x + 26), x + width - 26);
    tip.setAttribute('d', `M${at - 11} ${y + height}L${tail} ${y + height + 20}L${at + 11} ${y + height}`);
    cover.setAttribute('d', `M${at - 9} ${y + height - 1}H${at + 9}`);
    swap(words, lines.map((line, i) => s('tspan', { x: x + width / 2, y: y + 23 + i * 18 }, line)));
  };
  g.say('');
  return g;
}
