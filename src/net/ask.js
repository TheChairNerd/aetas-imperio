// Questions to the meeting place that have nothing to do with a table: one line for all of one kind, opened when it is needed and closed after a quiet minute.
import { MEET } from './where.js';
import { me } from '../store.js';
/** kind: what the meeting place calls it (server/meet.js). why: { word: what it means }, with `busy` for no answer. Gives ask(what, more), which fails with an Error that has the word in .why. */
export function asker(kind, why, { url = MEET, socket = (u) => new WebSocket(u), key = () => me.key } = {}) {
  let line = null, n = 0, rest = 0; const waits = new Map(), bad = (w) => Object.assign(new Error(why[w] || why.busy), { why: w }), late = () => { for (const [k, w] of waits) { waits.delete(k); clearTimeout(w.t); w.no(bad('busy')); } };
  function dial() {
    if (line && line.s.readyState < 2) return line.up; const s = socket(url), l = line = { s, up: null }; l.up = new Promise((yes, no) => { s.onopen = yes; s.onerror = () => no(bad('busy')); setTimeout(() => no(bad('busy')), 8000); }); l.up.catch(() => { if (line === l) line = null; s.close(); });
    s.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } const w = m.t === kind && waits.get(m.n); if (!w) return; waits.delete(m.n); clearTimeout(w.t); if (m.err) w.no(bad(m.err)); else w.yes(m); }; s.onclose = () => { if (line !== l) return; line = null; late(); }; return l.up;
  }
  return async function ask(what, more = {}) { if (!url) throw bad('busy'); clearTimeout(rest); await dial(); const k = ++n; return new Promise((yes, no) => { waits.set(k, { yes, no, t: setTimeout(() => { waits.delete(k); no(bad('busy')); }, 9000) }); line.s.send(JSON.stringify({ t: kind, n: k, do: what, key: key(), ...more })); }).finally(() => { clearTimeout(rest); rest = setTimeout(() => line?.s.close(), 60000); }); };
}
