// A small panel for trying out the colours of the plain picture (plain.js) in a running match: ?q=plain&tune. Only on the development server; what is chosen stays in this browser and can be copied.
import { el, clear } from './dom.js';
import { PLAIN, FEEL, retint } from '../view/plain.js';

const GROUPS = { Land: ['grass', 'meadow', 'wood', 'sand', 'marsh', 'path', 'street', 'rock', 'cliff', 'earth', 'snow'], Water: ['shallow', 'water', 'deep', 'reeds', 'ice', 'fish'], Plants: ['leaf', 'needle', 'palm', 'cactus', 'bush', 'berry', 'crop'], Goods: ['gold', 'stone', 'wild'] };
const FEELS = { relief: ['Tones per object', 0, 1], house: ['Roofs: white', 0, 0.6], wall: ['Walls: white', 0, 1], folk: ['Units: white', 0, 0.6], yard: ['Plots: black', 0, 0.9], variety: ['Trees: variety', 0, 0.6] };
const first = { ...PLAIN, ...FEEL }, KEY = 'hm-plain';
export function tuner() {
  const kept = JSON.parse(localStorage.getItem(KEY) || '{}'), box = el('div', { style: { position: 'fixed', left: '84px', top: '70px', zIndex: 60, width: '232px', maxHeight: 'calc(100vh - 90px)', overflow: 'auto', background: '#f7f4ecf2', color: '#222', font: '13px/1.35 system-ui', borderRadius: '10px', padding: '10px 12px', boxShadow: '0 6px 24px #0006' } });
  const now = () => ({ ...PLAIN, ...FEEL }), keep = () => localStorage.setItem(KEY, JSON.stringify(now())), set = (k, v) => { retint(k, v); keep(); }; for (const k in kept) if (k in first) retint(k, kept[k]);
  function draw() {
    clear(box); box.append(el('b', 'Plain colours'), el('div', { style: { display: 'flex', gap: '6px', margin: '8px 0' } }, ...[['Flat', 0], ['3 tones', 1]].map(([t, v]) => el('button', { onclick: () => { set('relief', v); draw(); }, style: { flex: 1, padding: '6px', border: '1px solid #8886', borderRadius: '6px', background: FEEL.relief === v ? '#ffd873' : '#fff', color: '#222' } }, t))));
    for (const [k, [t, a, b]] of Object.entries(FEELS)) box.append(el('label', { style: { display: 'block', margin: '4px 0' } }, t, el('input', { type: 'range', min: a, max: b, step: 0.01, value: FEEL[k], oninput: (e) => set(k, +e.target.value), style: { width: '100%' } })));
    for (const [g, list] of Object.entries(GROUPS)) box.append(el('b', { style: { display: 'block', margin: '8px 0 4px' } }, g), el('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 8px' } }, ...list.map((k) => el('label', { style: { display: 'flex', alignItems: 'center', gap: '6px' } }, el('input', { type: 'color', value: PLAIN[k], oninput: (e) => set(k, e.target.value), style: { width: '30px', height: '24px', padding: 0, border: 0, background: 'none' } }), k))));
    box.append(el('div', { style: { display: 'flex', gap: '6px', marginTop: '10px' } }, el('button', { onclick: () => navigator.clipboard?.writeText(JSON.stringify(now(), null, 1)), style: { flex: 1, padding: '6px' } }, 'Copy'), el('button', { onclick: () => { for (const k in first) retint(k, first[k]); localStorage.removeItem(KEY); draw(); }, style: { flex: 1, padding: '6px' } }, 'Reset')));
  }
  for (const n of ['pointerdown', 'pointerup', 'pointermove', 'wheel', 'touchstart', 'click', 'keydown']) box.addEventListener(n, (e) => e.stopPropagation()); draw(); document.body.append(box); window.tune = { retint, now, box, draw };
}
