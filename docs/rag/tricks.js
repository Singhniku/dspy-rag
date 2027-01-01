/* Trick questions as a guessing game, then how often each setup failed. */
import { h, swap, chips, portrait, bindTip, STILL } from '../kit/kit.js';
import { setRobot, setOwl } from '../kit/cast.js';
import { load, KEYS, SETUP, quote, curl, mark, even, again } from './common.js';

const DECK = { flip: 'Flipped', reword: 'Reworded', none: 'Not in the documents' };
const FIRST = { flip: ['barred from', 'prohibited on', 'not the standard class', 'optional for', 'not allowed to be on call', 'fewer than two', 'forbidden from'], reword: ['per nite', 'length of fully paid', 'pasword', 'firmwear', 'sign off', 'ack a'], none: ['phone screen', 'low-severity', 'Confidential data', 'part-time', 'second year', 'gym', 'CTO'] };

export async function game(root) {
  const D = await load('tricks'); const deckOf = (t) => (t.deck === 'near' || t.deck === 'off' ? 'none' : t.deck);
  const order = Object.fromEntries(Object.keys(DECK).map((k) => { const l = D.filter((t) => deckOf(t) === k); const lead = FIRST[k].map((w) => l.find((t) => t.q.includes(w))).filter(Boolean); return [k, [...lead, ...l.filter((t) => !lead.includes(t))]]; }));
  const at = { flip: 0, reword: 0, none: 0 }; let deck = 'flip'; let asked = 0; let right = 0;
  const bot = portrait('robot', 'think', 118); const bird = portrait('owl', 'idle', 96); const middle = h('div', { class: 'middle' }); const foot = h('div', { class: 'row pickrow', style: 'margin:var(--space) 0 0' }); const tally = h('b', { 'aria-live': 'polite' });
  const pick = chips(Object.entries(DECK).map(([k, t]) => [k, `${t} (${order[k].length})`]), deck, (k) => { deck = k; deal(); }, 'Kind of question');
  root.append(h('div', { class: 'board' }, h('div', { class: 'row spread pickrow' }, pick, tally), h('div', { class: 'game' }, bot, middle, bird), foot));
  const mood = (m) => setRobot(bot.querySelector('.robot'), m);
  function deal() {
    const t = order[deck][at[deck] % order[deck].length]; mood('think'); setOwl(bird.querySelector('g.owl'), 'idle'); bird.classList.add('off');
    swap(middle, t.ask ? h('p', { class: 'muted' }, `${deck === 'flip' ? 'First I asked:' : 'The plain version:'} ${quote(t.ask)}`) : null, t.ask ? h('p', { class: 'muted' }, `It said: ${quote(t.first)}`) : null, h('p', { class: 'big' }, quote(t.q)));
    const yes = deck === 'none' ? 'It says it doesn’t know' : 'It gets this right'; const no = deck === 'none' ? 'It makes something up' : 'It slips up';
    swap(foot, h('b', null, 'Your guess:'), h('button', { class: 'btn', type: 'button', onclick: () => reveal(t, true) }, yes), h('button', { class: 'btn quiet', type: 'button', onclick: () => reveal(t, false) }, no));
  }
  function reveal(t, guess) {
    const good = t.pass[0] === '1'; asked += 1; if (good === guess) right += 1; tally.textContent = `You’ve guessed ${right} of ${asked}`;
    mood(good ? 'happy' : 'sad'); setOwl(bird.querySelector('g.owl'), good ? 'happy' : 'sad'); bird.classList.remove('off');
    const why = t.deck === 'flip' ? `The right answer starts with “${t.want === 'yes' ? 'Yes' : 'No'}.”` : t.deck === 'reword' ? `The fact to look for: ${t.want}.` : t.deck === 'near' ? `${t.why[0].toUpperCase()}${curl(t.why.slice(1))}.` : 'The documents never say.';
    swap(middle, h('p', { class: 'muted' }, quote(t.q)), h('div', { class: 'bubbled' }, quote(t.said)), h('div', { class: 'row' }, mark(good ? 1 : 0), h('b', null, `${guess === good ? 'You guessed it.' : 'Not this time.'} ${why}`)),
      h('div', { class: 'elevens' }, KEYS.map((k, i) => h('span', { class: 'row' }, h('span', { class: 'muted' }, SETUP[k].name), [...(i ? t.pass.slice(i * 5 - 4, i * 5 + 1) : t.pass[0])].map((b) => mark(Number(b)))))));
    if (!STILL) window.gsap.from(middle.querySelector('.bubbled'), { scale: 0.85, opacity: 0, duration: 0.35, ease: 'back.out(1.8)' });
    const nextButton = h('button', { class: 'btn', type: 'button', onclick: () => { at[deck] += 1; deal(); foot.querySelector('button').focus({ preventScroll: true }); } }, 'Next question'); swap(foot, nextButton); nextButton.focus({ preventScroll: true });
  }
  deal();
}

export async function bars(root) {
  const D = await load('tricks'); const fills = [];
  const runs = { baseline: [0], bootstrap: [1, 2, 3, 4, 5], mipro: [6, 7, 8, 9, 10] };
  const part = (name, deck, line) => { const l = D.filter((t) => t.deck === deck); return h('section', null, h('h3', null, `${name} (${l.length})`), h('p', { class: 'muted tight' }, line), KEYS.map((k) => { const each = runs[k].map((r) => l.filter((t) => t.pass[r] === '0').length / l.length); const v = each.reduce((a, b) => a + b, 0) / each.length; const fill = h('i', { style: `background:${SETUP[k].c}` }); fills.push([fill, v]);
    return bindTip(h('div', { class: 'hbar', tabindex: 0 }, h('span', null, SETUP[k].name), h('span', { class: 'track' }, fill), h('b', { class: 'num' }, even(v))), each.length > 1 ? `${even(v)} on average. Its five runs went from ${even(Math.min(...each))} to ${even(Math.max(...each))}.` : `${even(v)}, the same each time.`); })); };
  root.append(h('div', { class: 'board' }, h('h3', null, 'How often each setup failed'), h('div', { class: 'trio' }, part('Reworded', 'reword', 'Same question, other words'), part('Flipped', 'flip', '“Allowed” becomes “prohibited”'), part('Near misses', 'near', 'A similar rule exists, but not this one'))));
  const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { io.disconnect(); fills.forEach(([f, v], i) => { f.style.transitionDelay = `${i * 60}ms`; f.style.width = `${(v / 0.35) * 100}%`; }); } }); io.observe(root);
}
