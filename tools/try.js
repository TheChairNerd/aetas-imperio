// For trying things out in the running game (development only). In the console: const t = await import('/tools/try.js'); await t.town(match)
import * as sim from '/src/sim/sim.js';
import { K } from '/src/sim/map.js';
export { sim, K };
const labels = (m) => { m.hud.update(0.2); return [...document.querySelectorAll('.deck > *')].filter((b) => !b.classList.contains('tabs')).map((b) => (b.getAttribute('aria-label') || '-') + (b.classList.contains('lockd') ? '*' : '')).join(' | '); };
/** Lets the match run ahead without drawing. */
export function run(m, seconds) { for (let i = 0; i < seconds * 20; i++) { sim.step(m.S, m.link.now?.() || []); m.view.news(m.S.events); m.hud?.told(m.S.events); } }
export const find = (S, p, t, x, y) => { for (let r = 5; r < 45; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r && sim.canPlace(S, p, t, (x + i) | 0, (y + j) | 0)) return [(x + i) | 0, (y + j) | 0]; return null; };
/** A rich town with one of every building and most kinds of people. */
export function town(m, p = 0) {
  const S = m.S, P = S.players[p]; P.res = [5000, 5000, 5000, 5000]; P.charter = 4; const h = S.ents.find((e) => e.type === 'hall' && e.p === p), out = { S, P, hall: h, b: {}, u: {}, labels: () => labels(m), run: (s) => run(m, s), click: (label) => { labels(m); const b = [...document.querySelectorAll('.deck .btn')].find((q) => q.getAttribute('aria-label') === label); if (!b) return 'no button ' + label; b.click(); return 'ok'; }, tap: (x, y, touch = true) => { const q = m.view.eye.screen(x, m.view.land.heightAt(x, y), y); m.g.tap(q.x, q.y, { touch, twice: false, add: false }); } };
  for (const t of ['cottage', 'cottage', 'cottage', 'keep', 'abbey', 'market', 'yard', 'tower', 'harbour', 'stable', 'workyard']) { const s = find(S, p, t, h.x, h.y); if (s) out.b[t] = sim.addBuilding(S, p, t, s[0], s[1], true); }
  let i = 0; for (const t of ['hewer', 'warden', 'fowler', 'skirmisher', 'ironrider', 'camel', 'mangonel', 'stonecaster', 'breaker', 'friar', 'gunner', 'trader']) out.u[t] = sim.addUnit(S, p, t, h.x - 5 + i++ % 6 * 1.6, h.y + 5.5 + (i > 6 ? 1.8 : 0)); m.view.reveal = false; return out;
}
