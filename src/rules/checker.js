// The automatic check on the page: what can be said at once, then trial matches in several helpers at the same time.
import { inspect, verdict, passed, MATCHES } from './trial.js';
const make = () => new Worker(new URL('./work.js', import.meta.url), { type: 'module' });
/** A few helpers that take one piece of work after another. Answers with { ask(job, onshare) -> Promise, end() }. */
export function helpers(most = 4) {
  const n = Math.max(1, Math.min(most, (navigator.hardwareConcurrency || 2) - 1)), all = [], wait = [], busy = new Map(); let id = 0, over = false;
  const give = () => { if (over) return; while (wait.length) { let w = all.find((q) => !busy.has(q)); if (!w) { if (all.length >= n) return; w = make(); w.onmessage = ({ data }) => { const j = busy.get(w); if (!j || j.id !== data.id) return; if (data.done) { busy.delete(w); j.yes(data.done); give(); } else j.on?.(data.share); }; w.onerror = (e) => { const j = busy.get(w); busy.delete(w); w.terminate(); all.splice(all.indexOf(w), 1); j?.yes({ error: String(e.message || 'the helper stopped') }); give(); }; all.push(w); } const j = wait.shift(); busy.set(w, j); w.postMessage({ id: j.id, ...j.job }); } };
  return { ask: (job, on = null) => new Promise((yes) => { wait.push({ id: ++id, job, on, yes }); give(); }), end() { over = true; for (const w of all) w.terminate(); wait.length = 0; } };
}
/** Runs the whole check. on({ list, share }): how far it is. Answers with { ok, doc, list, plays }, or null when it was stopped. */
export function startCheck(raw, on, minutes = 45) {
  const { doc, list } = inspect(raw); if (!doc || !passed(list)) return { stop() {}, done: Promise.resolve({ ok: false, doc, list, plays: [] }) };
  const team = helpers(4), jobs = ['twins', ...Array.from({ length: MATCHES }, (_, i) => i)], share = jobs.map(() => 0); let stopped = false, halt; const gone = new Promise((yes) => { halt = yes; }), tell = () => on?.({ list, share: share.reduce((a, b) => a + b, 0) / share.length }); tell();
  const work = Promise.all(jobs.map((what, i) => team.ask({ doc, what, minutes }, (s) => { share[i] = s; tell(); }).then((r) => { share[i] = 1; tell(); return r; }))).then((all) => { team.end(); const twin = all[0].twin, plays = all.slice(1).map((r) => r.play).filter(Boolean), error = all.find((r) => r.error)?.error, out = [...list, ...verdict(doc, { twin, plays, error }, minutes)]; return { ok: passed(out), doc, list: out, plays }; });
  return { stop() { if (stopped) return; stopped = true; team.end(); halt(null); }, done: Promise.race([work, gone]) };
}
