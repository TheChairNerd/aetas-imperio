// Plays a chapter of the campaign without a screen, doing at every step what "Show me" does.
import { createSim, step } from '../src/sim/sim.js';
import { createDirector } from '../src/campaign/director.js';
import { LINES } from '../src/campaign/script.js';
import { pack, unpack } from '../src/net/snap.js';

export function play(chapter, { minutes = 40, every = 60, reload = false, /* every so many steps the page is closed and opened again, in the middle of whatever is going on */ close = 0, log = null, setup = chapter.setup({ line: 'ws', name: 'Tester' }) } = {}) {
  let S = createSim(setup), todo = [], lost = '', won = false, saved = null; const heard = new Set(), marks = [], taken = []; let picked = new Set(), groups = [], form = 0, eye = { x: 10, z: 10, dist: 20, yaw: 0 };
  const send = (q) => todo.push(q), on = { say: (l) => l.forEach((k) => { if (!LINES[k]) throw new Error('No line ' + k); heard.add(k); }), look: (x, z) => { eye = { ...eye, x, z }; }, eye: () => ({ ...eye }), chosen: () => picked, choose: (ids) => { picked = new Set(ids); }, group: (i) => groups[i] || 0, setGroup: (i, n) => { groups[i] = n; }, form: () => form, setForm: (n) => { form = n; }, save: (at, vars) => { marks.push([chapter.steps[at].id, S.tick / 1200]); saved = { at, vars, S: pack(S) }; }, won: () => { won = true; }, lost: (t) => { lost = t; } };
  const start = (at, vars, mid = null) => createDirector({ S, chapter, send, step: at, vars, mid, on }); let D = start(0, null), done = 0, closed = 0;
  for (let i = 0; i < minutes * 1200 && !won && !lost; i++) {
    if (reload && D.at !== done) { done = D.at; S = unpack(saved.S, setup); todo = []; picked = new Set(); D = start(saved.at, saved.vars); }
    if (close && i % close === close - 1) { const m = D.memo(); if (m) { const text = JSON.stringify({ m, todo, state: pack(S) }), j = JSON.parse(text); S = unpack(j.state, setup); todo = j.todo; D = start(j.m.step, j.m.vars, j.m.mid); closed++; } }
    const c = S.tick % 2 ? [] : todo.splice(0), gift = c.some((q) => q.k === 'tale' && q.what === 'goods'), had = gift && S.players[0].res.slice(); step(S, JSON.parse(JSON.stringify(c))); if (gift && !c.some((q) => ['build', 'train', 'study', 'trade'].includes(q.k)) && S.players[0].res.some((v, n) => v < had[n] - 61)) taken.push([chapter.steps[D.at]?.id, had, S.players[0].res.slice()]); D.tick(S.events); if (i % every === every - 1) { D.show(); if (log && i % 1200 === 1199) log(D, S); }
  }
  return { S, D, won, lost, heard, marks, taken, closed, step: chapter.steps[D.at]?.id, minutes: S.tick / 1200, goals: D.over ? [] : D.goals.map((g) => `${g.ok ? '✓' : '·'} ${g.text} ${g.n || ''}`) };
}
