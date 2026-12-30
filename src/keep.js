// The last moment of a match that somebody plays alone, kept on this device: a chapter of the campaign (slot 'tale') or a match against computers ('solo').
// It is written every ten seconds, when the game goes out of sight, and when it is left; so whoever closes the page, or gets a new version, goes on where they were.
import { pack, unpack, press, open } from './net/snap.js';
import { step } from './sim/sim.js';

const RULES = typeof __RULES__ === 'undefined' ? 'dev' : __RULES__, keyOf = (slot) => 'hm-now-' + slot, LONG = 60 * 86400e3; const shelf = () => { try { return localStorage; } catch { return null; } };
const read = (slot) => { try { const j = JSON.parse(shelf()?.getItem(keyOf(slot)) || 'null'); return j?.data && j.setup && Date.now() - j.at < LONG ? j : null; } catch { return null; } };
export const forget = (slot) => { try { shelf()?.removeItem(keyOf(slot)); } catch { /* nothing was kept */ } };
/** What is kept, without opening it: { at, chapter, title, tick, … } or null. */
export const peek = (slot) => { const j = read(slot); if (!j) return null; const { data, setup, ...head } = j; return head; };

/** Whether a match that was written by an older version runs with these rules: a few seconds of it are played on a copy. */
export function runs(text, setup) { try { const T = unpack(text, setup, true); for (let i = 0; i < 60; i++) step(T, []); const ok = Number.isFinite; return T.ents.length > 0 && T.ents.every((e) => ok(e.x) && ok(e.y) && ok(e.hp)) && T.players.every((p) => p.res.every(ok) && ok(p.pop)); } catch { return false; } }
/** The match again: { state, setup, orders, screen, tale, … }, or null when there is none that can go on. */
export async function take(slot) {
  const j = read(slot); if (!j) return null; try { const text = await open(j.data), old = j.rules !== RULES; if (old && !runs(text, j.setup)) return null; const { data, ...head } = j; return { ...head, state: unpack(text, j.setup, old) }; } catch { return null; }
}

/** What was written in a hurry is pressed small afterwards. */
async function tidy(slot) { const j = read(slot); if (j?.data[0] !== '0') return; const data = await press(j.data.slice(1)); if (read(slot)?.at === j.at) try { shelf().setItem(keyOf(slot), JSON.stringify({ ...j, data })); } catch { /* it stays as it is */ } }
/** Keeps a match while it is played. head(): what else belongs to it. ends(): true when there is nothing to keep any more. full(): this device has no room. */
export function createKeeper(slot, match, { setup, head = () => ({}), ends = () => false, full = () => {}, every = 10000 }) {
  let done = false, count = 0, wrote = 0, told = false, last = -1; const put = (n, q, data) => { if (done || n < wrote) return; try { const s = shelf(); if (!s) throw new Error('no room'); s.setItem(keyOf(slot), JSON.stringify({ ...q, data })); wrote = n; } catch { if (!told) { told = true; full(); } } };
  /** at once: the page may be gone in a moment, there is no time to press it small. */
  function keep(atOnce = false) {
    if (done) return; if (match.S.over || ends()) { drop(); return; } if (match.stopped || (match.S.tick === last && !atOnce)) return; last = match.S.tick; const n = ++count; let q, text; try { q = { rules: RULES, at: Date.now(), tick: match.S.tick, setup, ...head(), ...match.memo() }; text = pack(match.S); } catch (e) { console.warn('not kept', e); return; }
    if (atOnce) put(n, q, '0' + text); else press(text).then((data) => put(n, q, data), () => put(n, q, '0' + text));
  }
  const hidden = () => { if (document.hidden) keep(true); }, away = () => keep(true), clock = setInterval(() => { if (!match.paused) keep(); }, every); document.addEventListener('visibilitychange', hidden); addEventListener('pagehide', away);
  const off = () => { clearInterval(clock); document.removeEventListener('visibilitychange', hidden); removeEventListener('pagehide', away); };
  /** Nothing is kept any more, and what there was is gone. */
  function drop() { if (done) return; done = true; off(); forget(slot); }
  keep(); return { keep, drop, /** The match is left, but it can go on another day. */ stop() { if (done) return; keep(true); done = true; off(); tidy(slot); } };
}
