// A table on the internet. The meeting place (server/meet.js) only brings the browsers together; the referee (server/referee.js) runs in the browser of
// whoever keeps the table, and everybody else holds one direct line to it (WebRTC). When a direct line cannot be had, its messages travel through the
// meeting place instead. When the keeper goes away, the first of the others takes the table over, with everything their device knows of the match.
import { createRoom } from '../../server/referee.js';
import { createNet } from './net.js';

const env = import.meta.env || {}, HERE = typeof location === 'undefined' ? null : location, dev = env.DEV && HERE?.protocol === 'http:' ? `ws://${HERE.hostname}:8795` : '';
/** Where the browsers meet, or '' when this version of the game was built without such a place. */
export const MEET = env.VITE_HM_MEET || dev;
/** Everybody at a table must run the very same rules. */
export const RULES = typeof __RULES__ === 'string' ? __RULES__ : 'home';
const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }]; try { const more = JSON.parse(env.VITE_HM_ICE || '[]'); if (Array.isArray(more)) ICE.push(...more); } catch { /* not valid JSON: ignored */ }
const PIECE = 12000, DIRECT = 7000, ANSWER = 6000, POST = 150, QUIET = 16000, now = () => performance.now(), name = () => Math.random().toString(36).slice(2, 12);

/**
 * One line between two browsers. Behaves like a socket: send(text), close(), readyState, onopen, onmessage, onclose. Long messages go in pieces.
 * note(d): hands a note to the other side through the meeting place. first: this side calls. force: 'relay' never tries the direct way.
 */
function createWire({ id, note, first, force = '', quiet = QUIET, slow = false, gone = () => {} }) {
  const w = { id, readyState: 0, way: '', onopen: null, onmessage: null, onclose: null, onerror: null }; let pc = null, ch = null, part = '', heard = now(), sent = now(), beat = now(), box = [], n = 0, want = 0, hole = 0, ice = [], iceT = 0, early = [], chain = Promise.resolve(), giveUp = 0, rest = 0; const late = new Map();
  const drop = () => { clearInterval(pulse); clearInterval(post); clearTimeout(giveUp); clearTimeout(iceT); if (ch) ch.onopen = ch.onclose = ch.onmessage = null; if (pc) { pc.onicecandidate = pc.onconnectionstatechange = null; const p = pc; pc = null; setTimeout(() => p.close(), 60); } gone(w); };
  const end = () => { if (w.readyState === 3) return; w.readyState = 3; drop(); w.onclose?.(); }, open = (way) => { if (w.readyState) return; w.way = way; w.readyState = 1; heard = now(); clearTimeout(giveUp); w.onopen?.(); };
  const raw = (f) => { sent = now(); if (w.way === 'direct') { try { ch.send(f); } catch { end(); } } else box.push(f); }, take = (f) => { heard = now(); if (typeof f !== 'string' || f === '~' || w.readyState !== 1) return; part += f.slice(1); if (f[0] === '.') { const data = part; part = ''; w.onmessage?.({ data }); } };
  /** The long way round: a few times a second everything that waits goes out as one numbered note, and is put in order again over there. */
  function flush() { if (w.readyState !== 1 || w.way !== 'relay' || (slow && ++rest % 3)) return; for (let i = 0; i < 6 && box.length; i++) { const f = [box.shift()]; let size = f[0].length; while (box.length && size + box[0].length < PIECE * 1.6) { size += box[0].length; f.push(box.shift()); } note({ k: 'post', id, n: n++, f }); } if (hole && now() - hole > 6000) end(); }
  /** The one who called asks for it, and it is open when the other side has answered. */
  const relay = () => { if (w.readyState || w.asked) return; w.asked = true; if (pc) { pc.onicecandidate = pc.onconnectionstatechange = ch.onopen = ch.onclose = null; pc.close(); pc = ch = null; } note({ k: 'relay', id, ...(slow ? { slow } : {}) }); if (!first) return open('relay'); clearTimeout(giveUp); giveUp = setTimeout(end, ANSWER); };
  function call() {
    pc = new RTCPeerConnection({ iceServers: ICE, bundlePolicy: 'max-bundle' }); ch = pc.createDataChannel('table', { negotiated: true, id: 0 }); ch.onopen = () => open('direct'); ch.onmessage = (e) => take(e.data); ch.onclose = () => end();
    pc.onicecandidate = (e) => { if (!e.candidate) return; ice.push(e.candidate.toJSON()); iceT ||= setTimeout(() => { iceT = 0; if (w.readyState < 3) note({ k: 'ice', id, c: ice.splice(0) }); }, 120); }; pc.onconnectionstatechange = () => { if (pc?.connectionState === 'failed') { if (w.readyState === 1) end(); else if (first) relay(); } };
  }
  const settle = async () => { for (const c of early.splice(0)) await pc?.addIceCandidate(c).catch(() => {}); };
  w.note = (d) => { if (w.readyState === 3) return; heard = now(); if (d.k === 'post') { if (!w.readyState) { if (first) open('relay'); else relay(); } late.set(d.n, d.f); while (late.has(want)) { const f = late.get(want); late.delete(want++); hole = 0; for (const x of Array.isArray(f) ? f : []) take(x); } hole = late.size ? hole || now() : 0; return; } if (d.k === 'relay') { if (d.slow) slow = true; return first ? w.asked && open('relay') : relay(); } if (d.k === 'bye') return end();
    chain = chain.then(async () => {
      if (w.readyState === 3) return; if (d.k === 'offer' && !first) { call(); await pc.setRemoteDescription({ type: 'offer', sdp: String(d.sdp) }); await pc.setLocalDescription(await pc.createAnswer()); note({ k: 'answer', id, sdp: pc.localDescription.sdp }); await settle(); }
      else if (d.k === 'answer' && first && pc?.signalingState === 'have-local-offer') { await pc.setRemoteDescription({ type: 'answer', sdp: String(d.sdp) }); await settle(); } else if (d.k === 'ice' && Array.isArray(d.c)) { early.push(...d.c.slice(0, 40)); if (pc?.remoteDescription) await settle(); }
    }).catch((e) => { if (w.readyState < 3) console.warn('line', e); }); };
  w.send = (s) => { if (w.readyState !== 1) return; for (let i = 0; i < s.length; i += PIECE) raw((i + PIECE < s.length ? '+' : '.') + s.slice(i, i + PIECE)); };
  w.close = () => { if (w.readyState === 3) return; flush(); w.readyState = 3; note({ k: 'bye', id }); drop(); }; w.end = end;
  const pulse = setInterval(() => { const t = now(); if (t - beat > 6000) heard = t; beat = t; /* this page itself was asleep */ if (w.readyState !== 1) return; if (t - sent > 4000) raw('~'); if (t - heard > quiet) end(); }, 1000), post = setInterval(flush, POST); giveUp = setTimeout(() => { if (!w.readyState) { if (first) relay(); else end(); } }, first ? DIRECT : DIRECT + 15000);
  if (first) { if (force === 'relay' || typeof RTCPeerConnection === 'undefined') setTimeout(relay, 0); else { call(); chain = chain.then(async () => { await pc.setLocalDescription(await pc.createOffer()); note({ k: 'offer', id, sdp: pc.localDescription.sdp }); }).catch(() => relay()); } }
  return w;
}

/**
 * The matches that are being played at this moment, for anybody to watch: asks the meeting place again and again. on(list): [{ eye, map, mode, size, own, secs, eyes, seats }],
 * the most watched first; null: the meeting place does not answer. older: how many there are that play by the rules of another version. Answers with a function that ends it.
 */
export function browse(on, { url = MEET, every = 6000, socket = (u) => new WebSocket(u), rules = RULES } = {}) {
  let ws = null, over = false, tries = 0, again = 0; const ask = () => { if (ws?.readyState === 1 && !document.hidden) ws.send('{"t":"list"}'); };
  const dial = () => { const s = ws = socket(url); s.onopen = () => { tries = 0; ask(); }; s.onerror = () => {}; s.onmessage = (e) => { const m = JSON.parse(e.data); if (m.t === 'list' && s === ws && !over && Array.isArray(m.tables)) { const fit = m.tables.filter((c) => c.rules === rules); on(fit, m.tables.length - fit.length); } }; s.onclose = () => { if (s !== ws || over) return; ws = null; if (tries) on(null, 0); again = setTimeout(dial, Math.min(15000, 700 * 2 ** tries++)); }; };
  const t = setInterval(ask, every), wake = () => { if (!document.hidden) ask(); }; document.addEventListener('visibilitychange', wake); dial(); return () => { over = true; clearInterval(t); clearTimeout(again); document.removeEventListener('visibilitychange', wake); const s = ws; ws = null; if (s) { s.onclose = s.onmessage = null; s.close(); } };
}

/** Ticks also while the page lies in the background, where ordinary timers sleep. */
function ticker(f) { try { const url = URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 50)'], { type: 'text/javascript' })), w = new Worker(url); w.onmessage = f; w.onerror = () => {}; return () => { w.terminate(); URL.revokeObjectURL(url); }; } catch { const t = setInterval(f, 50); return () => clearInterval(t); } }

/**
 * who: { key, name, realm }. code: the table to join; none: open a new one. Resolves with the line to the referee (as createNet gives it) once there is a table;
 * eye: the word of a running match from the list (browse below): good for watching it, without the code.
 * watch: only to look on: such a guest never takes the table over, because their device does not know the whole match. After `forsaken` without anybody, on.bye().
 * it carries `table`: { code, host }. on.table() when that changes, on.away(is) when nobody keeps the table for the moment.
 */
export function goOnline({ who, code = '', eye = '', realms, url = MEET, force = '', watch = !!eye, patience = 45000, forsaken = 45000, soon = undefined, quiet = QUIET, socket = (u) => new WebSocket(u), rules = RULES }) {
  return new Promise((yes, no) => {
    let ws = null, up = false, over = false, tries = 0, at = null, room = null, stop = null, left = false, since = 0, asked = 0, known = false, mine = null, pending = null, shown = { at: -1e9, text: '' }; const T = { code, eye, host: false, away: false }, wires = new Map(), notes = [], say = (m) => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); }, on = {};
    const fail = (why) => { over = true; quit(); no(Object.assign(new Error(why), { why })); }, note = (to) => (d) => say({ t: 'to', to, d });

    // ── the line to the meeting place ──
    function dial() {
      const s = ws = socket(url); s.onopen = () => { say(T.eye ? { t: 'join', key: who.key, eye: T.eye } : T.code && !T.host ? { t: 'join', key: who.key, code: T.code } : { t: 'open', key: who.key, ...(T.code ? { code: T.code } : {}) }); }; s.onmessage = (e) => { if (s === ws) hear(JSON.parse(e.data)); }; s.onerror = () => {};
      s.onclose = () => { if (s !== ws) return; ws = null; up = false; for (const w of [...wires.values(), ...(mine ? [mine] : [])]) if (w.way === 'relay') w.end(); if (over) return; if (!known && tries >= 2) return fail('line'); setTimeout(() => { if (!over && !ws) dial(); }, Math.min(15000, 400 * 2 ** tries++) * (0.7 + Math.random() * 0.6)); };
    }
    function hear(m) {
      if (m.t === 'table') { up = true; tries = 0; const was = T.host; T.code = m.code; T.host = m.host; at = m.at; left = m.left; shown.at = -1e9; if (at) away(false); else away(true); if (m.host && !room) keep(known ? net.story() : null); else if (!m.host && room) unkeep(); if (!known) { known = true; yes(net); } else if (was !== m.host) net.redial(was); on.table?.(T); connect(); }
      else if (m.t === 'no') { if (!known) return fail(m.why); if (net.watching) return forsake(); if (m.why === 'none' && T.code) { T.host = true; say({ t: 'open', key: who.key, code: T.code }); } }      // the meeting place has forgotten this table: open it again
      else if (m.t === 'host') { if (at === m.at) return; at = m.at; left = false; away(false); if (mine && (m.taken || mine.way !== 'direct')) mine.end(); connect(); } else if (m.t === 'nohost') { at = null; left = !!m.left; away(true); if (left && mine) mine.end(); } else if (m.t === 'here?') say({ t: 'here' });
      else if (m.t === 'gone') { for (const w of [...wires.values()]) if (w.to === m.id && w.way !== 'direct') w.end(); if (mine && at === m.id && mine.way !== 'direct') mine.end(); } else if (m.t === 'from') read(m.from, m.d);
    }
    const away = (is) => { if (is && !T.away) since = now(); T.away = is; on.away?.(is && !net.up); };

    // ── a guest: one line to whoever keeps the table ──
    function connect() { if (T.host || !pending || !at) return; const p = pending; pending = null; if (p.readyState === 3) return; const w = createWire({ id: name(), note: note(at), first: true, force, quiet, slow: watch, gone: (x) => { if (mine === x) mine = null; } }); mine = w; w.onopen = () => { p.readyState = 1; p.onopen?.(); }; w.onmessage = (e) => p.onmessage?.(e); w.onclose = () => { p.readyState = 3; p.onclose?.(); }; p.w = w; }
    const reach = () => { const p = pending = { readyState: 0, send: (s) => p.w?.send(s), close() { p.readyState = 3; if (pending === p) pending = null; p.w?.close(); } }; setTimeout(connect, 0); return p; };
    // ── the keeper: the referee, and a line to every guest ──
    function admit(s) { let pid = null; const send = (m) => { if (s.readyState === 1) s.send(JSON.stringify(m)); }; s.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } if (!room) return; if (pid != null) return room.hear(pid, m); if (m.t !== 'hello' || typeof m.key !== 'string' || m.key.length < 8) return; if (m.rules !== rules) return send({ t: 'full', why: 'You and your friend have different versions of the game. Load the page again, both of you, and it will fit.' }); pid = room.join({ ...m, send }); }; s.onclose = () => { if (pid != null) room?.leave(pid, send); }; }
    function keep(story) { room = createRoom({ code: T.code, realms, resume: story, soon, guarded: true }); stop = ticker(() => { room?.beat(); display(); }); }
    /** While a match runs, everybody can find it in the list. */
    function display() { const t = now(); if (!up || t - shown.at < 6000) return; const card = room?.card(), text = card ? JSON.stringify([card.eyes, card.seats]) : ''; if (text ? text === shown.text && t - shown.at < 45000 : !shown.text) return; shown = { at: t, text }; say(card ? { t: 'show', card: { ...card, rules } } : { t: 'hide' }); } function unkeep() { const list = [...wires.values()]; room?.close(); room = null; stop?.(); stop = null; for (const w of list) w.close(); }
    /** The keeper's own seat: a line that never leaves the page. */
    const inside = () => { const a = { readyState: 0, send: (s) => queueMicrotask(() => b.onmessage?.({ data: s })), close() { if (a.readyState === 3) return; a.readyState = b.readyState = 3; b.onclose?.(); } }, b = { readyState: 1, send: (s) => queueMicrotask(() => { if (a.readyState === 1) a.onmessage?.({ data: s }); }) }; admit(b); setTimeout(() => { if (a.readyState) return; a.readyState = 1; a.onopen?.(); }, 0); return a; };
    function read(from, d) {
      if (!d || typeof d.id !== 'string') return; if (mine?.id === d.id) return mine.note(d); let w = wires.get(d.id); if (!room) return;
      if (!w && (d.k === 'offer' || d.k === 'relay')) { if (wires.size > 32) return; w = createWire({ id: d.id, note: note(from), first: false, quiet, gone: () => wires.delete(d.id) }); w.to = from; wires.set(d.id, w); admit(w); for (const q of notes.splice(0)) if (q.d.id === d.id) w.note(q.d); else if (now() - q.t < 10000) notes.push(q); }
      if (w) w.note(d); else if (d.k !== 'bye' && notes.length < 60) notes.push({ d, t: now() });      // an address that has overtaken its call
    }

    const net = createNet('', who, { wire: () => (T.host && room ? inside() : reach()), more: () => ({ rules, code: T.code }), ice: ICE, watch }), shut = net.close; net.table = T; net.around = on; net.way = () => (T.host ? 'host' : mine?.way || '');
    // nobody keeps the table: after a while, ask for it. In a match soon, at the table later, because the keeper may only be sending the code to somebody
    const forsake = () => { if (over) return; quit(); net.on.bye?.({ t: 'bye', why: 'The players have left, and the table is closed.' }); }, guard = setInterval(() => { if (over || T.host || !up || net.up) { if (net.up) since = 0; return; } since ||= now(); if (net.watching) { if (now() - since > forsaken) forsake(); return; } const wait = left ? 0 : net.link && net.story().match ? Math.min(4000, patience) : patience; if (now() - since > wait && now() - asked > 3000 + Math.random() * 700) { asked = now(); say({ t: 'take', key: who.key, code: T.code }); } }, 400), life = setInterval(() => say({ t: 'ping' }), 4 * 60e3);
    function quit() { over = true; clearInterval(guard); clearInterval(life); unkeep(); say({ t: 'leave' }); const s = ws; ws = null; if (s) { s.onclose = s.onmessage = null; setTimeout(() => s.close(), 50); } if (typeof removeEventListener === 'function') { removeEventListener('pagehide', bye); document.removeEventListener('visibilitychange', wake); } }
    net.close = () => { shut(); setTimeout(quit, 200); }; const bye = (e) => { if (!e.persisted) say({ t: 'leave' }); }, wake = () => { if (!document.hidden && !ws && !over) { tries = 0; dial(); } }; if (typeof addEventListener === 'function') { addEventListener('pagehide', bye); document.addEventListener('visibilitychange', wake); }
    dial();
  });
}
