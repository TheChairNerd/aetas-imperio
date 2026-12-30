// The Radar (what an Outpost becomes in the Modern Age): its beam goes round and round, far beyond what anybody can see. Whatever of the enemy it passes over glows on the map
// for a while and fades until the beam comes by again: there is something, and how much, but not what. Only looks at the match and changes nothing in it.
import { TPS } from '../sim/data.js';
import { soldier, hidden } from '../sim/sim.js';
import { works } from '../sim/state.js';

export const TURN = 6 * TPS, REACH = { 7: 42, 8: 58 }, FROM = 7;
const FULL = Math.PI * 2, CELL = 3, wrap = (a) => ((a % FULL) + FULL) % FULL;

/** me(): the player whose Radars count, with those of their allies. seen(x, y): is that place in sight anyway? */
export function createRadar(S, { me, seen = () => false }) {
  const blips = new Map(), warned = { at: -1e9 }; let last = S.tick, posts = [], looked = -99;
  const team = () => S.players[me()]?.team ?? -99, reach = (e) => REACH[Math.min(8, S.players[e.p].charter)] || 0;
  /** The Radars that work: finished, not under the earth or in the air, and of somebody who is still in the match. */
  const find = () => { const t = team(); return S.ents.filter((e) => e.type === 'outpost' && e.hp > 0 && e.done && works(e) && S.players[e.p]?.team === t && S.players[e.p].alive && S.players[e.p].charter >= FROM); };
  /** Where the beam of a Radar points at a moment. */
  const beam = (e, tick) => wrap(tick / TURN * FULL + e.id * 1.7);
  /** Goes on to the present moment. Answers with a place when the beam has found many soldiers near one's own buildings, otherwise null. */
  function sweep() {
    const now = S.tick; if (now === last) return null; if (now < last || now - last > TURN) last = now - 1; if (now - looked > 10 || now < looked) { looked = now; posts = find(); } const t = team();
    for (const [k, b] of blips) if (now - b.at > TURN * 1.05) blips.delete(k);
    for (const r of posts) {
      if (r.hp <= 0) continue; const R = reach(r), a = beam(r, last), wide = (now - last) / TURN * FULL; for (const e of S.ents) {
        if (!e.unit || e.p < 0 || e.in || hidden(S, e, me()) /* no beam goes under water, but close by it is heard */ || e.hp <= 0 || S.players[e.p].team === t) continue; const dx = e.x - r.x, dy = e.y - r.y; if (dx * dx + dy * dy > R * R || wrap(Math.atan2(dy, dx) - a) >= wide || seen(e.x, e.y)) continue;
        const k = (e.x / CELL | 0) * 1000 + (e.y / CELL | 0); let b = blips.get(k); if (!b || now - b.from > TURN / 4) blips.set(k, b = { x: 0, y: 0, n: 0, men: 0, from: now, at: now, ids: new Set() }); /* the beam needs a moment to pass over a place */ if (b.ids.has(e.id)) continue; b.ids.add(e.id); b.at = now; b.x += (e.x - b.x) / ++b.n; b.y += (e.y - b.y) / b.n; if (soldier(e)) b.men++;
      }
    }
    last = now; if (now % 20 || now - warned.at < 45 * TPS) return null;
    for (const b of blips.values()) { if (!b.men) continue; let men = 0; for (const o of blips.values()) if ((o.x - b.x) ** 2 + (o.y - b.y) ** 2 < 100) men += o.men; if (men > 7 && S.ents.some((e) => !e.unit && e.p === me() && e.hp > 0 && (e.x - b.x) ** 2 + (e.y - b.y) ** 2 < 900)) { warned.at = now; return { x: b.x, y: b.y, men }; } }
    return null;
  }
  const age = (b) => Math.min(1, Math.max(0, (S.tick - b.at) / TURN));
  return {
    sweep, get posts() { return posts.filter((e) => e.hp > 0); }, reach, beam: (e) => beam(e, S.tick), get blips() { return [...blips.values()]; },
    /** Soft rings on the land itself, where the dots are. */
    rings: () => [...blips.values()].map((b) => { const f = (1 - age(b)) ** 1.5; return { x: b.x, y: b.y, r: 0.55 + Math.min(1.1, b.n * 0.16) + age(b) * 0.5, c: [0.10 * f, 0.75 * f, 0.32 * f] }; }).filter((r) => r.c[1] > 0.03).slice(0, 60),
    /** On the map: the reach, the beam with its tail, and the dots. big: how large a dot has to be on it. */
    draw(g, big) {
      const list = posts.filter((e) => e.hp > 0); g.save(); for (const e of list) { const R = reach(e), a = beam(e, S.tick), tail = 1.15, k = 16; for (let i = 0; i < k; i++) { g.fillStyle = `rgba(110,255,150,${(0.30 * (1 - i / k) ** 1.6).toFixed(3)})`; g.beginPath(); g.moveTo(e.x, e.y); g.arc(e.x, e.y, R, a - tail * (i + 1) / k, a - tail * i / k); g.closePath(); g.fill(); } g.strokeStyle = '#8dffb0cc'; g.lineWidth = 0.8 * big; g.beginPath(); g.moveTo(e.x, e.y); g.lineTo(e.x + Math.cos(a) * R, e.y + Math.sin(a) * R); g.stroke(); g.strokeStyle = '#7dffa055'; g.lineWidth = 0.6 * big; g.beginPath(); g.arc(e.x, e.y, R, 0, 7); g.stroke(); }
      for (const b of blips.values()) { const f = (1 - age(b)) ** 0.8, r = (1.1 + Math.min(1.7, b.n * 0.22)) * big; g.globalAlpha = f * 0.35; g.fillStyle = '#7dffa0'; g.beginPath(); g.arc(b.x, b.y, r * 1.9, 0, 7); g.fill(); g.globalAlpha = f; g.fillStyle = '#d9ffe2'; g.beginPath(); g.arc(b.x, b.y, r, 0, 7); g.fill(); } g.restore();
    },
  };
}
