// The name of every building, written over it. Only what stands in the picture gets a sign, and where two would lie on each other the greater building keeps its own:
// closer up the others appear too. The signs move with the land; which ones are needed is looked at only a few times a second.
import { el } from './dom.js';
import { tr } from './tongue.js';
import { TEAM_CSS } from '../view/shared.js';
import { BUILDINGS } from '../sim/data.js';
import { nameOf } from './words.js';
import { me as mind } from '../store.js';

const MOST = 80;
export function createTags({ S, view, live }) {
  const box = el('div.nameplates'), on = new Map(), spare = []; box.style.display = 'none'; live.prepend(box); let clock = 9, was = '', shown = false;
  const place = (e) => { const q = view.spotOf(e); return view.eye.screen(q.x, q.z + view.tallOf(e.id) + 0.12, q.y); };
  const free = (id) => { const s = on.get(id); on.delete(id); s.style.display = 'none'; spare.push(s); };
  function gather() {
    const list = [], w = innerWidth, h = innerHeight; for (const e of S.ents) { if (e.unit || e.hp <= 0 || !view.sees(e)) continue; const d = BUILDINGS[e.type]; if ((d.wall && !d.gate) || d.track) continue; const p = place(e); if (!p.ahead || p.x < -30 || p.y < -4 || p.x > w + 30 || p.y > h + 30) continue; list.push({ e, p, v: e.size * 10 + (on.has(e.id) ? 4 : 0) - (d.flat ? 30 : 0) }); }
    list.sort((a, b) => b.v - a.v || a.e.id - b.e.id); const kept = [], ids = new Set(); for (const q of list) { if (kept.length >= MOST) break; q.text = tr(nameOf(S, q.e.p, q.e.type)); const half = q.text.length * 3.5 + 9, r = [q.p.x - half, q.p.y - 19, q.p.x + half, q.p.y]; if (kept.some((o) => r[0] < o[2] && r[2] > o[0] && r[1] < o[3] && r[3] > o[1])) continue; kept.push(r); q.kept = true; ids.add(q.e.id); }
    for (const id of [...on.keys()]) if (!ids.has(id)) free(id);
    for (const q of list) if (q.kept) { const e = q.e; let s = on.get(e.id); if (!s) { s = spare.pop() || el('span.over-it'); s.style.display = ''; if (!s.parentNode) box.append(s); on.set(e.id, s); } const sign = q.text + e.p + (e.done ? 1 : 0); if (s.sign !== sign) { s.sign = sign; s.textContent = q.text; s.style.setProperty('--of', TEAM_CSS[(S.players[e.p]?.hue ?? e.p) % 16] || '#e8dcc0'); s.classList.toggle('raw', !e.done); } }
  }
  return {
    update(dt) {
      if (shown !== !!mind.tags) { shown = !!mind.tags; box.style.display = shown ? '' : 'none'; clock = 9; was = ''; if (!shown) for (const id of [...on.keys()]) free(id); } if (!shown) return; clock += dt; const fresh = clock > 0.22; if (fresh) { clock = 0; gather(); }
      const c = view.eye.cur, sign = [c.x.toFixed(3), c.z.toFixed(3), c.dist.toFixed(3), c.yaw.toFixed(4), innerWidth, innerHeight].join(); if (sign === was && !fresh) return; was = sign;
      for (const [id, s] of on) { const e = S.byId.get(id); if (!e || e.hp <= 0) { free(id); continue; } const p = place(e); s.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -100%)`; }
    },
  };
}
