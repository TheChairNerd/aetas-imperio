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
/** The page of whoever runs the place (it knows their password). It has opened this window; it alone is asked for a pass, and only it is believed. */
const CONSOLE = env.VITE_HM_CONSOLE || (env.DEV ? '*' : '');
export const askPass = () => new Promise((yes) => {
  const from = typeof window === 'undefined' ? null : window.opener; if (!CONSOLE || !from) { yes(null); return; } let t = 0; const hear = (e) => { if (e.source === from && (CONSOLE === '*' || e.origin === CONSOLE) && e.data?.t === 'aetas-pass') done({ exp: e.data.exp, sig: e.data.sig }); }, done = (v) => { clearTimeout(t); removeEventListener('message', hear); yes(v); };
  addEventListener('message', hear); t = setTimeout(done, 10000, null); from.postMessage({ t: 'aetas-pass?' }, CONSOLE);
});
const PIECE = 12000, DIRECT = 7000, ANSWER = 6000, POST = 200, QUIET = 16000, BETTER = [15000, 60000, 240000] /* when a line that goes the long way round looks for the direct one again */, now = () => performance.now(), name = () => Math.random().toString(36).slice(2, 12);

/** The pace of the long way round. The first word goes out at once; what is said in the next fifth of a second goes out together. All lines of a page keep the same step, so that one call can carry the notes for everybody. */
const steps = new Set(); let stepT = 0, stepped = -1e9;
function step() { clearTimeout(stepT); stepT = 0; stepped = now(); for (const f of [...steps]) if (f() !== false) steps.delete(f); if (steps.size) stepT = setTimeout(step, POST); }
function soonest(f) { steps.add(f); if (stepT) return; const left = POST - (now() - stepped); stepT = -1; if (left <= 0) queueMicrotask(() => { if (stepT === -1) step(); }); else stepT = setTimeout(step, left); }

/**
 * One line between two browsers. Behaves like a socket: send(text), close(), readyState, onopen, onmessage, onclose. Long messages go in pieces.
 * note(d): hands a note to the other side through the meeting place. first: this side calls. force: 'relay' never tries the direct way.
 */
function createWire({ id, note, first, force = '', quiet = QUIET, slow = false, gone = () => {} }) {
  const w = { id, readyState: 0, way: '', onopen: null, onmessage: null, onclose: null, onerror: null }; let pc = null, ch = null, part = '', heard = now(), sent = now(), beat = now(), box = [], n = 0, want = 0, hole = 0, ice = [], iceT = 0, early = [], chain = Promise.resolve(), giveUp = 0, rest = 0, tried = 0, betterT = 0, ahead = null, strays = [], change = -1; const late = new Map(), held = [];
  const drop = () => { clearInterval(pulse); steps.delete(flush); clearTimeout(betterT); lose(ahead); clearTimeout(giveUp); clearTimeout(iceT); if (ch) ch.onopen = ch.onclose = ch.onmessage = null; if (pc) { pc.onicecandidate = pc.onconnectionstatechange = null; const p = pc; pc = null; setTimeout(() => p.close(), 60); } gone(w); };
  const end = () => { if (w.readyState === 3) return; w.readyState = 3; drop(); w.onclose?.(); }, open = (way) => { if (w.readyState) return; w.way = way; w.readyState = 1; heard = now(); clearTimeout(giveUp); if (way === 'relay' && first && !force && !slow) better(); w.onopen?.(); };
  const raw = (f) => { sent = now(); if (w.way === 'direct') { try { ch.send(f); } catch { end(); } } else { box.push(f); soonest(flush); } }, take = (f) => { heard = now(); if (typeof f !== 'string' || f === '~' || w.readyState !== 1) return; part += f.slice(1); if (f[0] === '.') { const data = part; part = ''; w.onmessage?.({ data }); } };
  /** The long way round: a few times a second everything that waits goes out as one numbered note, and is put in order again over there. */
  function flush() { if (w.readyState !== 1 || w.way !== 'relay') return true; if (slow && ++rest % 3) return false; for (let i = 0; i < 6 && box.length; i++) post(); return !box.length; }
  const post = () => { const f = [box.shift()]; let size = f[0].length; while (box.length && size + box[0].length < PIECE * 1.6) { size += box[0].length; f.push(box.shift()); } note({ k: 'post', id, n: n++, f }); };
  /** The one who called asks for it, and it is open when the other side has answered. */
  const relay = () => { if (w.readyState || w.asked) return; w.asked = true; if (pc) { pc.onicecandidate = pc.onconnectionstatechange = ch.onopen = ch.onclose = null; pc.close(); pc = ch = null; } note({ k: 'relay', id, ...(slow ? { slow } : {}) }); if (!first) return open('relay'); clearTimeout(giveUp); giveUp = setTimeout(end, ANSWER); };
  function call() {
    pc = new RTCPeerConnection({ iceServers: ICE, bundlePolicy: 'max-bundle' }); ch = pc.createDataChannel('table', { negotiated: true, id: 0 }); ch.onopen = () => open('direct'); ch.onmessage = (e) => take(e.data); ch.onclose = () => end();
    pc.onicecandidate = (e) => { if (!e.candidate) return; ice.push(e.candidate.toJSON()); iceT ||= setTimeout(() => { iceT = 0; if (w.readyState < 3) note({ k: 'ice', id, c: ice.splice(0) }); }, 120); }; pc.onconnectionstatechange = () => { if (pc?.connectionState === 'failed') { if (w.readyState === 1) end(); else if (first) relay(); } };
  }
  // The long way round is slower and costs whoever runs the place. So such a line looks for the direct way again now and then, beside the game, and changes over
  // without losing a word: the last note that went the long way is named in the first word that goes the direct one ('^' + its number), and what follows waits for it.
  const lose = (a, again = false) => { if (!a) return; if (ahead === a) ahead = null; clearTimeout(a.t); clearTimeout(a.iceT); a.ch.onopen = a.ch.onmessage = a.ch.onclose = a.pc.onicecandidate = a.pc.onconnectionstatechange = null; a.pc.close(); if (again && first) better(); };
  const cross = (a) => { if (ahead !== a || w.readyState !== 1) return; ahead = null; clearTimeout(a.t); while (box.length) post(); pc = a.pc; ch = a.ch; w.way = 'direct'; raw('^' + n); };
  const direct = (f) => { heard = now(); if (typeof f === 'string' && f[0] === '^') { change = +f.slice(1); if (want < change) hole ||= now(); } else if (want < change) held.push(f); else take(f); };
  function seek(n) {
    lose(ahead); const p = new RTCPeerConnection({ iceServers: ICE, bundlePolicy: 'max-bundle' }), c = p.createDataChannel('table', { negotiated: true, id: 0 }), a = ahead = { n, pc: p, ch: c, ice: [], iceT: 0, t: 0 }; a.t = setTimeout(() => lose(a, true), 12000); const off = () => (pc === p ? end() : lose(a, true));
    c.onopen = () => cross(a); c.onmessage = (e) => direct(e.data); c.onclose = off; p.onconnectionstatechange = () => { if (p.connectionState === 'failed') off(); }; p.onicecandidate = (e) => { if (!e.candidate) return; a.ice.push(e.candidate.toJSON()); a.iceT ||= setTimeout(() => { a.iceT = 0; if (w.readyState < 3) note({ k: 'up', id, n, c: a.ice.splice(0) }); }, 120); }; return a;
  }
  function better() { if (tried < BETTER.length) betterT = setTimeout(() => { if (w.readyState !== 1 || w.way !== 'relay' || typeof RTCPeerConnection === 'undefined') return; const a = seek(tried); chain = chain.then(async () => { await a.pc.setLocalDescription(await a.pc.createOffer()); note({ k: 'up', id, n: a.n, sdp: a.pc.localDescription.sdp }); }).catch(() => lose(a, true)); }, BETTER[tried++]); }
  const climb = async (d) => { // a word about that search from the other side
    if (Array.isArray(d.c)) strays.push(...d.c.slice(0, 40).map((c) => [d.n, c])); if (d.sdp && !first && w.readyState === 1 && w.way === 'relay') { const a = seek(d.n); await a.pc.setRemoteDescription({ type: 'offer', sdp: String(d.sdp) }); await a.pc.setLocalDescription(await a.pc.createAnswer()); note({ k: 'up', id, n: a.n, sdp: a.pc.localDescription.sdp }); } else if (d.sdp && first && ahead?.n === d.n) await ahead.pc.setRemoteDescription({ type: 'answer', sdp: String(d.sdp) });
    const p = ahead?.pc || pc; if (p?.remoteDescription) for (const [k, c] of strays.splice(0)) if (k === (ahead?.n ?? d.n)) await p.addIceCandidate(c).catch(() => {});
  };
  const settle = async () => { for (const c of early.splice(0)) await pc?.addIceCandidate(c).catch(() => {}); };
  w.note = (d) => { if (w.readyState === 3) return; heard = now(); if (d.k === 'post') { if (!w.readyState) { if (first) open('relay'); else relay(); } late.set(d.n, d.f); while (late.has(want)) { const f = late.get(want); late.delete(want++); hole = 0; for (const x of Array.isArray(f) ? f : []) take(x); } if (want >= change) for (const x of held.splice(0)) take(x); hole = late.size || want < change ? hole || now() : 0; return; } if (d.k === 'relay') { if (d.slow) slow = true; return first ? w.asked && open('relay') : relay(); } if (d.k === 'bye') return end();
    chain = chain.then(async () => {
      if (w.readyState === 3) return; if (d.k === 'up') return climb(d); if (d.k === 'offer' && !first) { call(); await pc.setRemoteDescription({ type: 'offer', sdp: String(d.sdp) }); await pc.setLocalDescription(await pc.createAnswer()); note({ k: 'answer', id, sdp: pc.localDescription.sdp }); await settle(); }
      else if (d.k === 'answer' && first && pc?.signalingState === 'have-local-offer') { await pc.setRemoteDescription({ type: 'answer', sdp: String(d.sdp) }); await settle(); } else if (d.k === 'ice' && Array.isArray(d.c)) { early.push(...d.c.slice(0, 40)); if (pc?.remoteDescription) await settle(); }
    }).catch((e) => { if (w.readyState < 3) console.warn('line', e); }); };
  w.send = (s) => { if (w.readyState !== 1) return; for (let i = 0; i < s.length; i += PIECE) raw((i + PIECE < s.length ? '+' : '.') + s.slice(i, i + PIECE)); };
  w.close = () => { if (w.readyState === 3) return; if (w.way === 'relay') for (let i = 0; i < 6 && box.length; i++) post(); w.readyState = 3; note({ k: 'bye', id }); drop(); }; w.end = end;
  const pulse = setInterval(() => { const t = now(); if (t - beat > 6000) heard = t; beat = t; /* this page itself was asleep */ if (w.readyState !== 1) return; if (t - sent > 4000) raw('~'); if (t - heard > quiet || (hole && t - hole > 6000)) end(); }, 1000); giveUp = setTimeout(() => { if (!w.readyState) { if (first) relay(); else end(); } }, first ? DIRECT : DIRECT + 15000);
  if (first) { if (force === 'relay' || typeof RTCPeerConnection === 'undefined') setTimeout(relay, 0); else { call(); chain = chain.then(async () => { await pc.setLocalDescription(await pc.createOffer()); note({ k: 'offer', id, sdp: pc.localDescription.sdp }); }).catch(() => relay()); } }
  return w;
}

/** The word by which a table in the list says which rules it plays by, whether it still waits for players, and how many seats it has (the list itself shows eight at most). */
const tagOf = (card, rules) => `${rules}${card.wait ? '-open' : ''}-${card.full}`, readTag = (c) => { const m = /^(.*?)(-open)?-(\d{1,2})$/.exec(c.rules) || [0, c.rules, '', c.seats.length]; return { ...c, rules: m[1], wait: !!m[2], full: +m[3] }; };
/**
 * The tables that wait for players and the matches that are being played at this moment, for anybody to join or to watch: asks the meeting place again and again.
 * on(list): [{ eye, wait, full, map, mode, size, own, secs, eyes, seats }], the most watched first; null: the meeting place does not answer. older: how many there are that play by the rules of another version. Answers with a function that ends it.
 */
export function browse(on, { url = MEET, every = 6000, socket = (u) => new WebSocket(u), rules = RULES } = {}) {
  let ws = null, over = false, tries = 0, again = 0, looks = 0; const ask = () => { if (ws?.readyState === 1 && !document.hidden) ws.send('{"t":"list"}'); };
  const dial = () => { const s = ws = socket(url); s.onopen = () => { tries = 0; ask(); }; s.onerror = () => {}; s.onmessage = (e) => { const m = JSON.parse(e.data); if (m.t === 'list' && s === ws && !over && Array.isArray(m.tables)) { const all = m.tables.map(readTag), fit = all.filter((c) => c.rules === rules); on(fit, all.filter((c) => c.rules !== rules && !c.wait).length); } }; s.onclose = () => { if (s !== ws || over) return; ws = null; if (tries) on(null, 0); again = setTimeout(dial, Math.min(15000, 700 * 2 ** tries++)); }; };
  const t = setInterval(() => { if (looks++ < 10 || looks % 2) ask(); /* after a minute half as often */ }, every), wake = () => { if (!document.hidden) { looks = 0; ask(); } }; document.addEventListener('visibilitychange', wake); dial(); return () => { over = true; clearInterval(t); clearTimeout(again); document.removeEventListener('visibilitychange', wake); const s = ws; ws = null; if (s) { s.onclose = s.onmessage = null; s.close(); } };
}

/** Ticks also while the page lies in the background, where ordinary timers sleep. */
function ticker(f) { try { const url = URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 50)'], { type: 'text/javascript' })), w = new Worker(url); w.onmessage = f; w.onerror = () => {}; return () => { w.terminate(); URL.revokeObjectURL(url); }; } catch { const t = setInterval(f, 50); return () => clearInterval(t); } }

/**
 * who: { key, name, realm }. code: the table to join; none: open a new one. Resolves with the line to the referee (as createNet gives it) once there is a table;
 * eye: the word of a table from the list (browse above): good for watching a match, or for sitting down at a table that waits for anybody, without the code.
 * watch: only to look on: such a guest never takes the table over, because their device does not know the whole match. After `forsaken` without anybody, on.bye().
 * host, story, calm: back at a table after a change to a new version of the game: the keeper brings what the table was, the others give them so many milliseconds before they take it.
 * kept: what this device has written down of the match at this table (net/kept.js); its story brings a table back that nobody keeps any more.
 * pass: asks for the pass of whoever runs the place: then this spectator becomes the arbiter of the match. net.on.song(m): a song for everybody at the table.
 * it carries `table`: { code, host }. on.table() when that changes, on.away(is) when nobody keeps the table for the moment.
 */
export function goOnline({ who, code = '', eye = '', realms, url = MEET, force = '', watch = !!eye, patience = 45000, forsaken = 45000, soon = undefined, quiet = QUIET, socket = (u) => new WebSocket(u), rules = RULES, host = false, story = null, calm = 0, kept = null, pass = null }) {
  story ||= watch ? null : kept?.story || null; return new Promise((yes, no) => {
    let ws = null, up = false, over = false, tries = 0, at = null, room = null, stop = null, left = false, since = 0, asked = 0, known = false, mine = null, pending = null, shown = { at: -1e9, text: '' }; const T = { code, eye, host: host && !!code && !watch, away: false, /** Until when nobody takes the table over. */ calm: calm ? now() + calm : 0, /** Somebody came with another version of the game. */ strange: null }, tale = () => { const s = net.story(); return s.view || !story ? s : { ...story, key: who.key }; }, wires = new Map(), notes = [], crowns = new Map() /* spectators whom the meeting place has named arbiters, and when */, say = (m) => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); }, on = {};
    const fail = (why) => { over = true; quit(); no(Object.assign(new Error(why), { why })); };
    /** Notes to several people at the table go out in one call, where the meeting place knows how to hand them round. */
    let pile = []; const mail = () => { const l = pile; pile = []; while (l.length) { const part = [l.shift()], of = (q) => (q.d.f || []).reduce((a, x) => a + x.length, q.d.f ? 0 : 3000); let size = of(part[0]); while (l.length && size + of(l[0]) < PIECE * 1.6) { size += of(l[0]); part.push(l.shift()); } say(part.length > 1 ? { t: 'many', list: part } : { t: 'to', ...part[0] }); } };
    const note = (to) => (d) => { if (!T.many) { say({ t: 'to', to, d }); return; } if (!pile.length) queueMicrotask(mail); pile.push({ to, d }); };

    // ── the line to the meeting place ──
    function dial() {
      const s = ws = socket(url); s.onopen = () => { say(T.eye ? { t: 'join', key: who.key, eye: T.eye } : T.code && !T.host ? { t: 'join', key: who.key, code: T.code } : { t: 'open', key: who.key, ...(T.code ? { code: T.code } : {}) }); }; s.onmessage = (e) => { if (s === ws) hear(JSON.parse(e.data)); }; s.onerror = () => {};
      s.onclose = () => { if (s !== ws) return; ws = null; up = false; for (const w of [...wires.values(), ...(mine ? [mine] : [])]) if (w.way === 'relay') w.end(); if (over) return; if (!known && tries >= 2) return fail('line'); setTimeout(() => { if (!over && !ws) dial(); }, Math.min(15000, 400 * 2 ** tries++) * (0.7 + Math.random() * 0.6)); };
    }
    function hear(m) {
      if (m.t === 'table') { up = true; T.many = !!m.many; tries = 0; const was = T.host; T.code = m.code; T.host = m.host; at = m.at; left = m.left; shown.at = -1e9; if (at) away(false); else away(true); if (m.host && !room) keep(known ? tale() : story); else if (!m.host && room) unkeep(); if (!known) { known = true; yes(net); } else if (was !== m.host) net.redial(was); on.table?.(T); connect(); }
      else if (m.t === 'no') { if (!known && m.why === 'none' && T.code && !T.host && kept?.story) { T.host = true; say({ t: 'open', key: who.key, code: T.code }); return; } if (!known) return fail(m.why); if (net.watching) return forsake(); if (m.why === 'none' && T.code) { T.host = true; say({ t: 'open', key: who.key, code: T.code }); } }      // the meeting place has forgotten this table: open it again
      else if (m.t === 'host') { if (at === m.at) return; at = m.at; left = false; away(false); if (mine && (m.taken || mine.way !== 'direct')) mine.end(); connect(); } else if (m.t === 'nohost') { at = null; left = !!m.left; away(true); if (left && mine) mine.end(); } else if (m.t === 'here?') say({ t: 'here' }); else if (m.t === 'song') { T.song = { ...m, at: now() }; net.on.song?.(T.song); }
      else if (m.t === 'god') { if (!room) return; crowns.set(m.id, now()); for (const w of wires.values()) if (w.to === m.id && w.pid != null) room.crown(w.pid); } else if (m.t === 'adm') { if (m.err) net.on.deny?.(m.err); }
      else if (m.t === 'gone') { for (const w of [...wires.values()]) if (w.to === m.id && w.way !== 'direct') w.end(); if (mine && at === m.id && mine.way !== 'direct') mine.end(); } else if (m.t === 'from') read(m.from, m.d);
    }
    const away = (is) => { if (is && !T.away) since = now(); T.away = is; on.away?.(is && !net.up); };

    // ── a guest: one line to whoever keeps the table ──
    function connect() { if (T.host || !pending || !at) return; const p = pending; pending = null; if (p.readyState === 3) return; const w = createWire({ id: name(), note: note(at), first: true, force, quiet, slow: watch, gone: (x) => { if (mine === x) mine = null; } }); mine = w; w.onopen = () => { p.readyState = 1; p.onopen?.(); claim(); }; w.onmessage = (e) => p.onmessage?.(e); w.onclose = () => { p.readyState = 3; p.onclose?.(); }; p.w = w; }
    let asks = 0; const claim = async () => { if (!pass) return; const q = await pass(); if (q && !over && !T.host) say({ t: 'adm', n: ++asks, exp: q.exp, sig: q.sig, do: 'god' }); else if (!q && !over) net.on.deny?.(''); };
    const reach = () => { const p = pending = { readyState: 0, send: (s) => p.w?.send(s), close() { p.readyState = 3; if (pending === p) pending = null; p.w?.close(); } }; setTimeout(connect, 0); return p; };
    // ── the keeper: the referee, and a line to every guest ──
    function admit(s) { let pid = null; const send = (m) => { if (s.readyState === 1) s.send(JSON.stringify(m)); }; s.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } if (!room) return; if (pid != null) return room.hear(pid, m); if (m.t !== 'hello' || typeof m.key !== 'string' || m.key.length < 8) return; if (m.rules !== rules) { T.strange?.(); return send({ t: 'full', old: true, why: 'You and your friend have different versions of the game. Load the page again, both of you, and it will fit.' }); } s.pid = pid = room.join({ ...m, send }); if (pid != null && now() - (crowns.get(s.to) ?? -1e9) < 60000) room.crown(pid); }; s.onclose = () => { if (pid != null) room?.leave(pid, send); }; }
    function keep(story) { room = createRoom({ code: T.code, realms, resume: story, soon, guarded: true }); stop = ticker(() => { room?.beat(); display(); }); }
    /** While a match runs, or while the table waits for anybody who likes to play, everybody can find it in the list. */
    function display() { const t = now(); if (!up || t - shown.at < 6000) return; const card = room?.card(), text = card ? JSON.stringify([card.eyes, card.seats, card.wait && [card.map, card.mode, card.size, card.own, card.full]]) : ''; if (text ? text === shown.text && t - shown.at < 45000 : !shown.text) return; shown = { at: t, text }; say(card ? { t: 'show', card: { ...card, rules: tagOf(card, rules) } } : { t: 'hide' }); } function unkeep() { const list = [...wires.values()]; room?.close(); room = null; stop?.(); stop = null; for (const w of list) w.close(); }
    /** The keeper's own seat: a line that never leaves the page. */
    const inside = () => { const a = { readyState: 0, send: (s) => queueMicrotask(() => b.onmessage?.({ data: s })), close() { if (a.readyState === 3) return; a.readyState = b.readyState = 3; b.onclose?.(); } }, b = { readyState: 1, send: (s) => queueMicrotask(() => { if (a.readyState === 1) a.onmessage?.({ data: s }); }) }; admit(b); setTimeout(() => { if (a.readyState) return; a.readyState = 1; a.onopen?.(); }, 0); return a; };
    function read(from, d) {
      if (!d || typeof d.id !== 'string') return; if (mine?.id === d.id) return mine.note(d); let w = wires.get(d.id); if (!room) return;
      if (!w && (d.k === 'offer' || d.k === 'relay')) { if (wires.size > 32) return; w = createWire({ id: d.id, note: note(from), first: false, quiet, gone: () => wires.delete(d.id) }); w.to = from; wires.set(d.id, w); admit(w); for (const q of notes.splice(0)) if (q.d.id === d.id) w.note(q.d); else if (now() - q.t < 10000) notes.push(q); }
      if (w) w.note(d); else if (d.k !== 'bye' && notes.length < 60) notes.push({ d, t: now() });      // an address that has overtaken its call
    }

    const net = createNet('', who, { wire: () => (T.host && room ? inside() : reach()), more: () => ({ rules, code: T.code }), ice: ICE, watch, kept: watch ? null : kept }), shut = net.close; net.table = T; net.around = on; /* whoever came from the list learns the code once they sit at the table */ net.on.code = (c) => { if (!T.host && T.eye) { T.code = c; T.eye = ''; } }; net.way = () => (T.host ? 'host' : mine?.way || '');
    // nobody keeps the table: after a while, ask for it. In a match soon, at the table later, because the keeper may only be sending the code to somebody
    const forsake = () => { if (over) return; quit(); net.on.bye?.({ t: 'bye', why: 'The players have left, and the table is closed.' }); }, guard = setInterval(() => { if (over || T.host || !up || net.up) { if (net.up) since = 0; return; } since ||= now(); if (net.watching) { if (now() - since > forsaken) forsake(); return; } const wait = left ? 0 : net.link && (net.story().match || kept?.story) ? Math.min(4000, patience) : patience; if (now() < T.calm) return; if (now() - since > wait && now() - asked > 3000 + Math.random() * 700) { asked = now(); say({ t: 'take', key: who.key, code: T.code }); } }, 400), life = setInterval(() => say({ t: 'ping' }), 4 * 60e3);
    function quit() { over = true; clearInterval(guard); clearInterval(life); unkeep(); mail(); say({ t: 'leave' }); const s = ws; ws = null; if (s) { s.onclose = s.onmessage = null; setTimeout(() => s.close(), 50); } if (typeof removeEventListener === 'function') { removeEventListener('pagehide', bye); document.removeEventListener('visibilitychange', wake); } }
    net.close = () => { shut(); setTimeout(quit, 200); }; const bye = (e) => { if (!e.persisted) say({ t: 'leave' }); }, wake = () => { if (!document.hidden && !ws && !over) { tries = 0; dial(); } }; if (typeof addEventListener === 'function') { addEventListener('pagehide', bye); document.addEventListener('visibilitychange', wake); }
    dial();
  });
}
