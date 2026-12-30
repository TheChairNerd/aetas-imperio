// Plays a recording: hands the match its turns as net.js does for a match at a table, but at any speed, and from any moment on. The match itself does not know the difference.
// So that the time bar can jump, a helper beside the page (ahead.js) plays the whole recording as fast as it can and keeps a picture of the match every minute.
import { unpack, open as unpress } from './snap.js';
import { createSim } from '../sim/sim.js';
const NONE = [];

/** What is recorded, ready to be asked for: line(n): the orders of a turn as text, has(n): is that turn there?, root(tick): the picture that belongs to this moment, after(tick): the next one. */
export function readTape(t) {
  const lines = new Map(JSON.parse(t.log).map(([n, c]) => [n, JSON.stringify(c)])), roots = [...t.roots].sort((a, b) => a.tick - b.tick), spans = t.spans;
  return { lines, roots, spans, /** Where it begins. */ first: spans[0][0], last: spans.at(-1)[1], line: (n) => lines.get(n), has: (n) => spans.some(([a, b]) => n >= a && n < b), root: (tick) => roots.find((r) => r.tick === tick) || null, after: (tick) => roots.find((r) => r.tick > tick) || null };
}
/** The match as the recording begins. */
export async function begin(t, tape = readTape(t)) { const r = tape.first > 0 || tape.roots[0]?.tick === 0 ? tape.roots[0] : null; return r ? unpack(await unpress(r.data), t.setup) : createSim(t.setup); }

/** The link for createMatch (see link.js). */
export function reelLink(t) {
  const tape = readTape(t); let at = tape.first, goal = -1, taken = null; const link = {
    alone: true, tape, recording: t, /** The clock of the player who watches: menu, button. */ paused: false, still: false, speed: 1, /** A picture is being opened. */ hold: false, ended: false,
    get at() { return at; }, get goal() { return goal; }, set goal(v) { goal = v > at ? v : -1; }, send() {}, waiting: [],
    /** The picture with which the recording goes on at this moment, because it was gone for a while or came back from the shelf; null: just go on. */
    due(tick) { if (link.hold) return null; const r = tape.root(tick); if (r && r !== taken) return r; if (tick % 2 || tape.has(tick / 2)) return null; return tape.after(tick) || null; },
    /** The match stands there now. */ seek(tick, r = null) { at = Math.ceil(tick / 2); taken = r; link.ended = false; if (goal <= at) goal = -1; },
    next(n) { if (link.hold || (goal < 0 && (link.paused || link.still))) return null; if (!tape.has(n)) { link.ended = true; goal = -1; return null; } at = n + 1; if (goal <= at) goal = -1; const q = tape.line(n); return q ? JSON.parse(q) : NONE; },
    behind: () => (goal > at ? goal - at : 0), pace: () => (goal > at ? 12 : link.speed),
  }; return link;
}

/** The helper that runs ahead. on(): it has got further. Answers with { pictures: [{ turn, data }], marks: [{ turn, ic, p, text }], ready: the turn it has come to, stop() }. */
export function runAhead(t, on = () => {}) {
  const a = { pictures: [], marks: [], ready: 0, done: false, stop() { w?.terminate(); w = null; } }; let w = null; try { w = new Worker(new URL('./ahead.js', import.meta.url), { type: 'module' }); } catch (e) { console.warn('nobody runs ahead', e); return a; }
  w.onmessage = ({ data: m }) => { if (m.picture) a.pictures.push(m.picture); if (m.marks) a.marks.push(...m.marks); if (m.at != null) a.ready = Math.max(a.ready, m.at); if (m.odd != null) console.warn('This recording goes another way from turn', m.odd); if (m.done) { a.done = true; a.stop(); } on(m); }; w.onerror = (e) => { console.warn('ran ahead and fell:', e.message); a.done = true; a.stop(); };
  w.postMessage({ setup: t.setup, log: t.log, spans: t.spans, roots: t.roots, sums: t.sums }); return a;
}
