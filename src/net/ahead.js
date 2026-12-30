// The helper that plays a recording ahead of the page (reel.js), as fast as this device can: a picture of the match every minute, and what is worth a mark on the time bar.
import { step, fingerprint } from '../sim/sim.js';
import { pack, press, unpack, open } from './snap.js';
import { createTidings } from '../ui/tidings.js';
import { readTape, begin } from './reel.js';
const EVERY = 600, rest = () => new Promise((r) => setTimeout(r, 0));

/** out(m): what it has to tell. Also used by the tests. */
export async function ahead(t, out, every = EVERY) {
  const tape = readTape(t), sums = new Map(t.sums); let S = await begin(t, tape), hear = createTidings(S), taken = null, last = S.tick / 2, odd = false, rested = Date.now(), marks = [];
  for (;;) {
    if (Date.now() - rested > 120) { out({ at: S.tick >> 1, ...(marks.length ? { marks } : {}) }); marks = []; await rest(); rested = Date.now(); }
    const there = S.tick % 2 || tape.has(S.tick / 2), r = tape.root(S.tick), to = r && r !== taken ? r : there ? null : tape.after(S.tick); if (!there && !to) break; if (to) { S = unpack(await open(to.data), t.setup); hear = createTidings(S); taken = to; last = S.tick / 2; continue; }
    const n = S.tick / 2, text = S.tick % 2 ? null : tape.line(n), c = text ? JSON.parse(text) : []; if (!odd && sums.has(S.tick) && sums.get(S.tick) !== fingerprint(S)) { odd = true; out({ odd: n }); }
    if (c.length && n - last >= every && c.some((q) => q.k === 'look')) { last = n; out({ picture: { turn: n, data: await press(pack(S)) } }); } /* only there is it exact: at that moment everybody forgets the ways they remember */
    step(S, c); for (const m of hear(S.events)) if (m.big) marks.push({ turn: n | 0, ic: m.ic || 'star', p: m.p, text: m.text, bad: !!m.bad }); if (S.over && S.events.some((e) => e.k === 'over')) marks.push({ turn: n | 0, ic: 'trophy', p: -1, text: 'The match is over', bad: false });
  }
  out({ at: S.tick >> 1, marks, done: true }); return S;
}
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) onmessage = ({ data }) => { ahead(data, (m) => postMessage(m)); };
