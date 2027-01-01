import { s, portrait } from '../kit/kit.js';

/* small pictures for the three doors under the story */
export const doorArt = {
  help: () => s('svg', { viewBox: '0 0 220 92', 'aria-hidden': 'true' }, s('path', { d: 'M78 8V84', stroke: 'var(--ink)', 'stroke-width': 3, 'stroke-linecap': 'round' }), [[24, 98, 186, 142, 'var(--pass)'], [62, 46, 176, 111, 'var(--retry)']].map(([y, a, b, m, c]) => [s('path', { d: `M${a} ${y}H${b}`, stroke: c, 'stroke-width': 9, 'stroke-linecap': 'round' }), s('circle', { cx: m, cy: y, r: 10, fill: 'var(--panel)', stroke: c, 'stroke-width': 5 })])),
  tricks: () => s('svg', { viewBox: '0 0 220 92', 'aria-hidden': 'true' }, s('rect', { x: 38, y: 16, width: 66, height: 60, rx: 12, fill: 'var(--panel-2)', stroke: 'var(--c-line)', 'stroke-width': 3 }), s('rect', { x: 116, y: 16, width: 66, height: 60, rx: 12, fill: 'var(--soft)', stroke: 'var(--c-line)', 'stroke-width': 3 }), s('path', { d: 'M56 47l11 11l20 -24', fill: 'none', stroke: 'var(--pass)', 'stroke-width': 7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }), s('path', { d: 'M137 35l24 24M161 35l-24 24', stroke: 'var(--fail)', 'stroke-width': 7, 'stroke-linecap': 'round' })),
  judge: () => { const p = portrait('owl', 'happy', 84); p.style.height = '92px'; return p; },
};

