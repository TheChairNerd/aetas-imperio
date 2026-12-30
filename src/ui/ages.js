// The interface grows old with its player: hide and rope, oak and nails, oak and iron, walnut and gilt, brass, enamel and nickel, painted alloy, and in the end a
// screen made of light. Only the material changes; every button stays where the thumb knows it. The pictures are made by tools/art/frames.py, the looks
// are in ages.css. From the electric age on the lights have the colour of the government.
import { at } from '../files.js';
/** The whole address: a short one in a style would be looked for beside the style sheet. */
const file = (k, age) => new URL(at(`ui/ages/${k}${age}.webp`), document.baseURI).href;
const LIGHT = { fm: '#ffb84d', ws: '#63e6a0', co: '#ff6a55', '': '#62d9ff' }, asked = new Map();
const svg = (w, body) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${w}" viewBox="0 0 ${w} ${w}">${body}</svg>`)}")`;
/** The last age has no frames, only lines of light on dark glass, with cut corners. */
const screen = (c) => {
  const cut = (i, k, w) => `M${i + k} ${i}H${w - i}V${w - i - k}L${w - i - k} ${w - i}H${i}V${i + k}Z`, panel = svg(160, `<defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#0d2536" stop-opacity=".86"/><stop offset="1" stop-color="#040d16" stop-opacity=".90"/></linearGradient></defs><path d="${cut(5, 24, 160)}" fill="url(#g)" stroke="${c}" stroke-opacity=".20" stroke-width="7"/><path d="${cut(5, 24, 160)}" fill="none" stroke="${c}" stroke-opacity=".75" stroke-width="2.4"/><path d="M5 52V29L29 5H56M155 108V131L131 155H104" fill="none" stroke="${c}" stroke-width="6"/><path d="M150 12h-22M150 18h-12M10 148h22M10 142h12" stroke="${c}" stroke-opacity=".7" stroke-width="2.4"/>`);
  const key = (fill, edge, more = '') => svg(112, `<defs><linearGradient id="g" x2="0" y2="1">${fill}</linearGradient></defs><path d="${cut(5, 20, 112)}" fill="url(#g)" stroke="${c}" stroke-opacity="${edge}" stroke-width="3"/>${more}`);
  return { panel, btn: key('<stop stop-color="#12344a" stop-opacity=".92"/><stop offset="1" stop-color="#07131f" stop-opacity=".94"/>', '.62', `<path d="M5 44V25L25 5H46" fill="none" stroke="${c}" stroke-width="5"/>`), on: key(`<stop stop-color="#fff"/><stop offset=".25" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity=".82"/>`, '1') };
};
const load = (src) => { let p = asked.get(src); if (!p) { const im = new Image(); im.src = src; asked.set(src, p = im.decode().catch(() => {})); } return p; };

/** live: the element that holds the interface. Call it with the age (1 to 8) and the government as often as you like. */
export function createDress(live) {
  let now = '', gone = false; const still = matchMedia('(prefers-reduced-motion: reduce)');
  return {
    wear(age, line = '') {
      const key = age + (age > 5 ? line || '' : ''); if (key === now) return; const first = !now; now = key; const c = LIGHT[line] || LIGHT[''], light = age > 7 ? screen(c) : null, url = (k) => (light ? light[k] : `url("${file(k, age)}")`);
      const change = () => { if (gone || now !== key) return; for (const k of ['panel', 'btn', 'on']) live.style.setProperty('--' + k, url(k)); live.style.setProperty('--light', age > 5 ? c : '#ffd27a'); live.dataset.age = age; };
      Promise.all(light ? [] : ['panel', 'btn', 'on'].map((k) => load(file(k, age)))).then(() => { if (first || still.matches) { change(); return; } live.classList.remove('turning'); void live.offsetWidth; live.classList.add('turning'); setTimeout(change, 420); setTimeout(() => live.classList.remove('turning'), 1700); });
    },
    /** The next one is fetched while the present one is still being worn. */
    ahead(age) { if (age < 8) for (const k of ['panel', 'btn', 'on']) load(file(k, age)); },
    end() { gone = true; },
  };
}
