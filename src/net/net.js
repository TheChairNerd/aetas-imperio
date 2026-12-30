// The line to the referee: finds the party on this network, joins it, comes back by itself when the connection drops,
// and hands the numbered turns to the match. A socket when the browser allows one, plain requests when it does not
// (some browsers refuse sockets to a home-made certificate).
import { pack, press } from './snap.js';
const NONE = [], wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** On the home network, or on the website, where no party can run beside the page? */
export const NEAR = typeof location !== 'undefined' && /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[|[^.]+$|.*\.local$)/.test(location.hostname);
/** Is there a party to join? { base, plain, safe, … } or null. */
export async function findParty() {
  const tries = [location.origin], safe = location.protocol === 'https:'; if (NEAR && !/:879[01]$/.test(location.host)) tries.push(`${location.protocol}//${location.hostname}:${safe ? 8791 : 8790}`);
  for (const base of tries) try { const c = new AbortController(), t = setTimeout(() => c.abort(), 2500), r = await fetch(base + '/api/party', { cache: 'no-store', signal: c.signal }); clearTimeout(t); const j = await r.json(); if (j.hearthmarch) return { ...j, base }; } catch { /* nobody there */ }
  return null;
}
/** who: { key, name, realm }. on.<message>(m) are the ears: room, go, say, news, still, bye, full, rtc, vox; on.lost(), on.back().
 * watch: come as a spectator. A table that is too old to know them is told apart by its answer.
 * kept: the picture of the match that this device wrote down before its page was closed ({ id, turn, era, data, tail }): with it only the turns since then are needed.
 * wire: how to reach a referee that is not a server but another player's browser (online.js): answers with something that behaves like a socket. */
export function createNet(base, who, { wire = null, more = () => ({}), ice = [], watch: only = false, kept = null } = {}) {
  const on = {}; let ws = null, stream = null, quiet = false, up = false, done = false, tries = 0, seen = 0, turns = [], next = 0, id = null, want = 1.6, box = [], posting = false, still = false, hist = [], era = 0, view = null, by = null, setup0 = null, redo = 0, looking = only, root = null /* the last picture of the match that this device has: { turn, data } */, held = 0 /* while a match is being opened nobody takes turns away */, leapt = -1e9;
  const hello = () => ({ t: 'hello', key: who.key, name: who.name, realm: who.realm, have: id ? next : kept?.data ? kept.turn : -1, id: id || kept?.id || null, ...(wire ? { era: id ? era : kept?.era || 0, tail: id ? hist.filter(([n]) => n >= next - 300) : kept?.tail || null } : {}), ...(looking ? { watch: true } : {}), ...more() });
  function fill(m) { if (!m.from || m.snap) { hist = []; root = m.snap ? { turn: m.from, data: m.snap } : null; } for (const q of m.log) if (q[0] >= m.from) hist.push(q); if (id && era !== (m.era || 0)) on.era?.(); /* somebody else is the referee now */ era = m.era || 0; const log = new Map(m.log); for (let n = m.from; n < m.turn; n++) turns.push(log.get(n) || NONE); next = m.turn; still = !!m.still; }
  function hear(m) {
    seen = performance.now(); if (m.t === 'turn') { if (!id) return; /* on the way in: the picture of the match is still coming, and brings these turns along */ if (m.n === next) { turns.push(m.c || NONE); if (m.c) hist.push([m.n, m.c]); next++; if (typeof document !== 'undefined' && document.hidden && !held) on.drift?.(); } else if (m.n > next) again(); return; }
    if (m.t === 'go') { if (!id && kept && m.id === kept.id && m.from === kept.turn && !m.snap) m.snap = kept.data; kept = null; if (m.id === id && m.from === next && !m.snap) { fill(m); if (m.kept) on.kept?.(m.kept); on.still?.({ by: m.still, firm: !!m.firm }); return; } id = m.id; turns = []; next = 0; setup0 = m.setup; fill(m); const wait = on.go?.(m); if (wait?.then) { const mine = held = ++goes, free = () => { if (held === mine) held = 0; }; wait.then(free, free); } on.still?.({ by: m.still, firm: !!m.firm }); return; }
    if (m.t === 'still') { still = !!m.by; by = m.by; } if (m.t === 'room') { if (looking && !m.watchers) m = { t: 'full', why: 'This table was opened with an older version of the game, which knows no spectators. Your friends have to load the page again.' }; else { looking = !!m.watching; view = structuredClone(m); if (m.code) on.code?.(m.code); } } if (m.t === 'full' || m.t === 'bye') { done = true; shut(); } on[m.t]?.(m);
  }
  let goes = 0; const opened = () => { up = true; seen = performance.now(); if (tries) on.back?.(); tries = 0; };
  function shut() { up = false; if (ws) { const w = ws; ws = null; w.onclose = w.onmessage = w.onerror = null; try { w.close(); } catch { /* gone */ } } if (stream) { const s = stream; stream = null; s.abort(); } }
  /** Drops the line and calls again, asking only for the turns that are missing. */
  function again() { if (done) return; const was = up; shut(); if (was || !tries) on.lost?.(); clearTimeout(redo); redo = setTimeout(() => { if (!done && !up) dial(); }, Math.min(3000, 250 * ++tries)); }
  function dial() { if (quiet) return listen(); let ok = false; const w = ws = wire ? wire() : new WebSocket(base.replace(/^http/, 'ws') + '/ws'), t = setTimeout(() => { if (!ok && ws === w) { quiet = !wire && base.startsWith('https') && tries < 3; again(); } }, wire ? 25000 : 5000); w.onopen = () => { ok = true; clearTimeout(t); w.send(JSON.stringify(hello())); opened(); }; w.onmessage = (e) => { if (ws === w) hear(JSON.parse(e.data)); }; w.onclose = w.onerror = () => { clearTimeout(t); if (ws !== w) return; if (!wire && !ok && base.startsWith('https')) quiet = !quiet; again(); }; }
  async function listen() { const c = stream = new AbortController(); try { const r = await fetch(base + '/api/listen', { method: 'POST', body: JSON.stringify(hello()), signal: c.signal, cache: 'no-store' }); if (!r.ok || !r.body) throw new Error('no line'); opened(); const d = new TextDecoder(), rd = r.body.getReader(); let rest = ''; for (;;) { const { value, done: end } = await rd.read(); if (end) break; const parts = (rest + d.decode(value, { stream: true })).split('\n'); rest = parts.pop(); for (const p of parts) if (p && stream === c) hear(JSON.parse(p)); } } catch { /* below */ } if (stream === c) { if (!up) quiet = false; again(); } }
  async function post() { if (posting) return; posting = true; while (box.length && up && quiet) { const list = box.splice(0, 100); try { const r = await fetch(base + '/api/tell', { method: 'POST', body: JSON.stringify({ key: who.key, list }) }); if (r.status === 410) again(); } catch { box = [...list, ...box].slice(0, 200); await wait(400); } await wait(15); } posting = false; }
  const watch = setInterval(() => { const dt = performance.now() - seen; if (up && id && !still && dt > (wire ? 4500 : 7000) && !document.hidden) { id && again(); } }, 1000), look = () => { if (!document.hidden && up) { const at = seen; api.send({ t: 'ping', at: Date.now() }); setTimeout(() => { if (up && seen === at) again(); }, 2500); } }; document.addEventListener('visibilitychange', look);
  const api = {
    on, base, ice, /** Is this device only looking on? */ get watching() { return looking; }, /** What this device knows of the table and the match, for a new referee. */ story: () => ({ key: who.key, view, match: id && view?.playing ? { id, setup: setup0, turn: next, log: hist, root, era, still: still ? by : null } : null }),
    /** Calls again at once. fresh: from the very first turn, because this device may have gone its own way. */ redial(fresh = false) { if (done) return; if (fresh) { id = null; turns = []; next = 0; hist = []; root = null; } tries = 0; again(); },
    get up() { return up; }, get quiet() { return quiet; }, get still() { return still; }, open: dial,
    send(m) { if (!up) return false; if (quiet) { box.push(m); post(); } else if (ws?.readyState === 1) ws.send(JSON.stringify(m)); return true; },
    /** The match is over for this device: the next one starts from a clean page. */
    forget() { id = null; turns = []; next = 0; hist = []; root = null; held = 0; },
    close() { if (done && !up) return; api.send({ t: 'quit' }); done = true; clearInterval(watch); document.removeEventListener('visibilitychange', look); setTimeout(shut, 120); },
    /** What the match needs: turns, a little patience when they come unevenly, and a gentle hurry when too many wait. */
    link: { alone: false, /** Whoever runs the place may step in (server/meet.js): helps, strikes, stops the clock. */ get god() { return !!view?.god; }, rule(c) { api.send({ t: 'god', c }); }, get halted() { return still; }, halt(on) { api.send({ t: 'still', on }); }, send(c) { api.send({ t: 'cmd', c }); }, next() { if (held) return null; const c = turns.shift(); if (!c) { if (!still) want = Math.min(4, want + 0.35); return null; } want = Math.max(1.2, want - 0.002); return c; }, behind: () => (held ? 0 : turns.length), pace: () => (still ? 1 : turns.length > want + 8 ? 2.5 : turns.length > want + 3 ? 1.3 : turns.length > want + 1 ? 1.06 : turns.length < want - 1 ? 0.94 : 1), check(tick, h) { api.send({ t: 'sum', tick, h }); },
      /** Every twenty seconds all devices forget the ways they remember at the same turn: a picture taken there is exact. This device keeps it, and with it all it needs of the past. */
      mark(S) { const turn = S.tick / 2, of = id, e = era; if (looking || next - turn > 80) return; try { const text = pack(S); press(text).then((data) => { if (id !== of || (root && root.turn >= turn)) return; root = { turn, data }; const tail = hist.filter(([n]) => n >= turn - 300 && n < turn); hist = hist.filter(([n]) => n >= turn); on.mark?.({ id: of, turn, era: e, data, tail }); }, () => {}); } catch (x) { console.warn('not kept', x); } },
      /** Far behind, because the page slept: asks for a picture of where the others are. */
      leap() { const t = performance.now(); if (t - leapt < 11000) return; leapt = t; api.send({ t: 'leap' }); },
      /** A picture of the match as it stands now, for somebody who comes to watch: the referee has asked this device for it. */
      look(S) { const turn = S.tick / 2, of = id; if (next - turn > 80) { api.send({ t: 'snap', id: of, turn, none: true }); return; } try { press(pack(S)).then((data) => { if (id === of) api.send({ t: 'snap', id: of, turn, data }); }, () => {}); } catch (e) { console.warn('no picture', e); } } },
  };
  return api;
}
