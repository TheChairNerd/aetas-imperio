// The meeting place for friends who are not on one network. Somebody opens a table and gets a code; whoever has the code finds the table. It then only passes
// notes between browsers, so that they can reach each other: the match itself, its referee and the voices run in the players' own browsers.
// Only when two devices cannot reach each other directly do their messages go through here.
// It also keeps the list of the matches that are being played, so that anybody can watch one: whoever keeps a table shows it here while a match runs. The list
// gives no code away, only a second word for each table (its eye), which is good for watching and for nothing else.
// Knows nothing about sockets or databases: send(id, message) answers false when somebody is gone, kv is a small table (memoryKv below, or server/aws/kv-ddb.mjs).
//   you say                       you hear
//   open { key, code? }           table { code, you, host, at }     you sit at a table; host: you keep it; at: whoever does
//   join { key, code }            no { why }                        there is no such table, or it is full
//   join { key, eye }             table { code: '', eye, … }        the same, only to watch
//   take { key, code }            host { at, taken }                somebody else keeps the table now
//   show { card } · hide                                            whoever keeps a table: a match is being played here · no more
//   list                          list { tables: [{ eye, … }] }     all of them, the most watched first
//   to { to, d }                  from { from, d }                  a note
//   here · ping · leave           here? · nohost { left } · gone { id }
//   adm { exp, sig, do, … }       adm { … }                       whoever runs the place: what is being played, a match off the list, no new tables for now,
//                                 god { id }                      the arbiter of the match they are watching (the keeper of the table is told), and
//                                 song { url, name, late }        a song for everybody at one table; no url: it is over
//   kinds { n, do, … }            kinds { n, … }                  the public list of game types that players have made: server/kinds.js
//   films { n, do, … }            films { n, … }                  the recordings of matches, for five days: server/films.js
import { createKinds } from './kinds.js'; import { createFilms } from './films.js';
const LETTERS = 'BCDFGHJKLMNPQRSTVWXZ', HOUR = 3600e3, LIFE = 6 * HOUR, PATIENCE = 2500, MOST = 28, KEPT = 8 /* places that are kept for friends with the code */, SHOWN = 110e3, SHOW = 40, CODE = /^[B-DF-HJ-NP-TV-XZ]{5}$/, EYE = /^[B-DF-HJ-NP-TV-XZ]{8}$/, KEY = (k) => typeof k === 'string' && k.length >= 8 && k.length <= 80;
export const tidy = (s) => String(s ?? '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5);

const text = (s, n) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n), whole = (v, most) => (Number.isInteger(v) && v >= 0 && v <= most ? v : 0), word = (s) => (/^[\w-]{1,48}$/.test(s) ? s : '');
/** What is told about a match: only what belongs there, and no more of it than fits. */
const cardOf = (c) => (c && Array.isArray(c.seats) && c.seats.length ? { rules: word(c.rules), map: word(c.map), mode: word(c.mode), size: word(c.size), own: !!c.own, secs: whole(c.secs, 1e6), eyes: whole(c.eyes, 99), seats: c.seats.slice(0, 8).map((s) => ({ name: text(s?.name, 18), realm: word(s?.realm), team: whole(s?.team, 7), ai: !!s?.ai })) } : null);

const SONG = /^[a-z0-9]{20}$/, SOUND = /^audio\/[\w.+-]{1,40}$/, LOUD = 25e6, LENGTH = 15 * 60;
/** Asks the server that knows who runs the place whether a signature is good. */
export const askAt = (url) => async (msg, sig) => { const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ msg, sig }), signal: AbortSignal.timeout(4000) }); if (!r.ok) throw new Error('HTTP ' + r.status); return (await r.json()).ok === true; };

/** verify(text, signature): is this pass really from whoever runs the place? Without it nobody has these powers. */
export function createMeet({ kv, send, now = Date.now, random = Math.random, verify = null, songs = null /* where songs lie for a day: put(id, type, size), get(id) → addresses that are good for a while */, bins = null /* where recordings lie: server/films.js */ }) {
  const ttl = () => Math.floor((now() + LIFE) / 1000), alive = (it) => it && (!it.ttl || it.ttl * 1000 > now()), newCode = (n = 5) => Array.from({ length: n }, () => LETTERS[Math.floor(random() * LETTERS.length)]).join('');
  const conn = async (id) => { const it = await kv.get('C', id); return alive(it) ? it.data : null; }, sit = (id, code) => kv.put('C', id, { data: { code }, ttl: ttl() });
  /** Read, change, write only if nobody else wrote in between, otherwise do it again. fn answers false to leave everything as it is. */
  async function change(code, fn) { for (let i = 0; i < 12; i++) { const it = await kv.get('T', code); if (!alive(it)) return null; const t = it.data; if ((await fn(t)) === false) return t; if (await kv.put('T', code, { v: it.v + 1, data: t, ttl: ttl() }, it.v)) return t; } throw new Error('too busy'); }
  const tell = (list, m) => Promise.all(list.map((id) => send(id, m))), seat = (id, t) => send(id, { t: 'table', code: t.code, you: id, host: t.host === id, at: t.host, left: !!t.left, many: true /* it can hand round several notes in one call */ }).then(() => sing(id, t));
  const kinds = createKinds({ kv, now, newCode }), films = bins ? createFilms({ kv, now, newCode, bins }) : null;
  /** The song that this table hears at the moment, for somebody who comes in the middle of it. */
  const sing = async (id, t) => { const s = t.song, late = s ? (now() - s.at) / 1000 : 0; if (s && songs && late < s.secs - 3) await send(id, { t: 'song', url: await songs.get(s.id), name: s.name, late: Math.round(late) }); };

  /** The list of matches, in one place: read, change, write, like a table. It is thrown away when nobody has shown anything for a while. */
  async function shelf(fn) { for (let i = 0; i < 12; i++) { const it = await kv.get('L', 'now'), was = alive(it) ? it.data.list : [], list = fn(was.filter((c) => now() - c.at < SHOWN)); if (!list) return; if (await kv.put('L', 'now', { v: (it?.v || 0) + 1, data: { list: list.slice(-150) }, ttl: Math.floor((now() + 6 * SHOWN) / 1000) }, it ? it.v : 0)) { read = null; return; } } throw new Error('too busy'); }
  let read = null;
  async function list(id) { const { off = {} } = await house(); if (!read || now() - read.at > 2500) { const it = await kv.get('L', 'now'); read = { at: now(), list: alive(it) ? it.data.list : [] }; } const t = now(); await send(id, { t: 'list', tables: read.list.filter((c) => t - c.at < SHOWN && !off[c.eye]).sort((a, b) => b.eyes - a.eyes || b.at - a.at).slice(0, SHOW).map(({ at, code, ...c }) => ({ ...c, secs: c.secs + Math.round((t - at) / 1000) })) }); }
  async function show(id, m) {
    const c = await conn(id), card = cardOf(m.card); if (!c || !card) return; let lit = false; const t = await change(c.code, (q) => { lit = false; if (q.host !== id) return false; const at = now(); if (q.eye && at - (q.lit || 0) < 2 * HOUR) return false; q.eye ||= newCode(8); q.lit = at; lit = true; }); if (!t || t.host !== id) return;
    if (lit) await kv.put('E', t.eye, { data: { code: t.code }, ttl: ttl() }); await shelf((l) => [...l.filter((x) => x.code !== t.code), { ...card, code: t.code, eye: t.eye, at: now() }]);
  }
  const hide = (code) => shelf((l) => (l.some((x) => x.code === code) ? l.filter((x) => x.code !== code) : null));

  // ── whoever runs the place ── their pass is a line of text with an end time, signed elsewhere; good ones are remembered until they run out, and after many bad ones no new one is looked at for a while
  const good = new Map(); let bad = [], set = null;
  async function house() { if (!set || now() - set.at > 10000) set = { at: now(), h: (await kv.get('Z', 'house'))?.data || {} }; return set.h; }
  async function pass({ exp, sig }) {
    const t = now(); if (!verify) return 'Este servidor todavía no acepta órdenes.'; if (!Number.isInteger(exp) || typeof sig !== 'string' || !sig || sig.length > 64 || exp <= t || exp > t + HOUR / 2) return 'El pase ya no vale.'; if (good.has(exp + sig)) return ''; bad = bad.filter((x) => t - x < 600000); if (bad.length >= 15) return 'Demasiados pases malos. Espera unos minutos.';
    let ok; try { ok = await verify(`juego-adm|aetas|${exp}`, sig); } catch { return 'El servidor de cuentas no respondió: no pude comprobar el pase.'; } if (ok !== true) { bad.push(t); return 'El pase no es válido.'; } for (const [k, e] of good) if (e <= t) good.delete(k); good.set(exp + sig, exp); return '';
  }
  async function adm(id, m) {
    const reply = (d) => send(id, { t: 'adm', do: m.do, n: m.n, ...d }), no = await pass(m); if (no) return reply({ err: no }); const t = now(), h = { ...((await kv.get('Z', 'house'))?.data || {}) }; h.off = Object.fromEntries(Object.entries(h.off || {}).filter(([, at]) => t - at < 12 * HOUR));
    const keep = async () => { await kv.put('Z', 'house', { data: h }); set = { at: t, h }; };
    if (m.do === 'kinds') return reply({ ok: true, now: t, kinds: await kinds.rule(m) }); if (m.do === 'films') return reply(films ? await films.rule(m).catch((e) => { console.error(e); return { err: 'No se pudo. Prueba otra vez.' }; }) : { err: 'Este servidor todavía no guarda partidas.' }); if (m.do === 'house') { h.closed = !!m.closed; await keep(); } else if (m.do === 'off' && EYE.test(m.eye || '')) { if (m.on) delete h.off[m.eye]; else h.off[m.eye] = t; await keep(); }
    else if (m.do === 'god') { const c = await conn(id), q = c && await kv.get('T', c.code); return reply(alive(q) && q.data.host && (await send(q.data.host, { t: 'god', id })) ? { ok: true } : { err: 'Nadie lleva esa mesa en este momento.' }); }
    else if (['upload', 'song', 'hush'].includes(m.do)) {
      if (!songs) return reply({ err: 'Este servidor todavía no guarda canciones.' }); const by = EYE.test(m.eye || '') ? await kv.get('E', m.eye) : null; if (!alive(by)) return reply({ err: 'Esa partida ya no está.' });
      if (m.do === 'upload') { if (!SOUND.test(m.type || '') || !Number.isInteger(m.size) || m.size < 1 || m.size > LOUD) return reply({ err: 'Tiene que ser un audio de 25 MB como máximo.' }); const song = Array.from({ length: 20 }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(random() * 36)]).join(''); return reply({ ok: true, song, put: await songs.put(song, m.type, m.size) }); }
      if (m.do === 'song' && !SONG.test(m.song || '')) return reply({ err: 'No conozco esa canción.' }); const q = await change(by.data.code, (v) => { v.song = m.do === 'hush' ? null : { id: m.song, name: text(m.name, 60), secs: Math.max(5, Math.min(LENGTH, +m.secs || 0)), at: t }; }); if (!q) return reply({ err: 'Esa partida ya no está.' });
      const there = [q.host, ...q.guests].filter(Boolean), to = q.song ? { t: 'song', url: await songs.get(q.song.id), name: q.song.name, late: 0 } : { t: 'song', url: '' }; return reply({ ok: true, heard: (await tell(there, to)).filter(Boolean).length });
    } else if (m.do !== 'state') return reply({ err: 'No conozco esa orden.' });
    const it = await kv.get('L', 'now'), all = (alive(it) ? it.data.list : []).filter((c) => t - c.at < SHOWN); return reply({ ok: true, now: t, house: { closed: !!h.closed }, matches: all.map(({ code, at, ...c }) => ({ ...c, secs: c.secs + Math.round((t - at) / 1000), off: !!h.off[c.eye] })) });
  }

  /** Somebody gets up. left: on purpose, so the others need not wait. */
  async function up(id, left = false) {
    const c = await conn(id); if (!c) return; await kv.del('C', id); let was = false; const t = await change(c.code, (q) => { was = q.host === id; if (was) { q.host = null; q.gone = now(); q.left = left; } else { const n = q.guests.length; q.guests = q.guests.filter((g) => g !== id); if (q.guests.length === n) return false; } }); if (!t) return;
    if (was) { if (t.eye) await hide(t.code); /* whoever takes the table over shows it again */ await tell(t.guests, { t: 'nohost', left }); } else if (t.host) await send(t.host, { t: 'gone', id });
  }
  async function open(id, m) {
    if (!KEY(m.key)) return; const old = await conn(id); if (old && old.code !== m.code) await up(id, true);
    if (CODE.test(m.code || '')) {      // back at a table that this player keeps, or kept
      const t = await change(m.code, (q) => { if (q.key !== m.key) return false; q.host = id; q.gone = 0; q.left = false; q.guests = q.guests.filter((g) => g !== id); }); if (t && t.key !== m.key) return join(id, m); if (t) { await sit(id, t.code); await seat(id, t); await tell(t.guests, { t: 'host', at: id }); return; }
    }
    if (!CODE.test(m.code || '') && (await house()).closed) return send(id, { t: 'no', why: 'line' });      // no new tables for now: the game says that the meeting place does not answer. Whoever comes back to a table may
    for (let i = 0; i < 8; i++) { const code = !i && CODE.test(m.code || '') ? m.code : newCode(), t = { code, key: m.key, host: id, gone: 0, left: false, ask: 0, seen: 0, guests: [] }, it = await kv.get('T', code); if (alive(it)) continue; if (await kv.put('T', code, { v: (it?.v || 0) + 1, data: t, ttl: ttl() }, it ? it.v : 0)) { await sit(id, code); await seat(id, t); return; } }
    await send(id, { t: 'no', why: 'busy' });
  }
  async function join(id, m) {
    const eye = EYE.test(m.eye || '') ? m.eye : '', by = eye ? await kv.get('E', eye) : null, code = eye ? (alive(by) ? by.data.code : '') : tidy(m.code), old = await conn(id); if (old && old.code !== code) await up(id, true); let full = false; const t = CODE.test(code) ? await change(code, (q) => { if (q.host === id || q.guests.includes(id)) return false; if (q.guests.length >= MOST - (eye ? KEPT : 0)) { full = true; return false; } q.guests.push(id); }) : null;
    if (!t || full) return send(id, { t: 'no', why: full ? 'full' : 'none' }); await sit(id, code); if (eye) await send(id, { t: 'table', code: '', eye, you: id, host: false, at: t.host, left: !!t.left, many: true }).then(() => sing(id, t)); else await seat(id, t);
  }
  /** Nobody answers for the table any more: the first who asks may keep it, after a moment in which the old host can still say that they are here. */
  async function take(id, m) {
    if (!KEY(m.key) || !CODE.test(m.code || '')) return; let won = false, ask = null; const t = await change(m.code, (q) => {
      won = false; ask = null; if (q.host === id) { won = true; return false; } const at = now(); if (!q.host) won = true; else if (!q.ask || at - q.ask > 15000) { q.ask = at; ask = q.host; } else if (q.seen >= q.ask) { q.ask = 0; } else if (at - q.ask >= PATIENCE) won = true; else return false;
      if (won) { q.host = id; q.key = m.key; q.gone = q.ask = 0; q.left = false; q.guests = q.guests.filter((g) => g !== id); }
    }); if (!t) return send(id, { t: 'no', why: 'none' }); if (ask) await send(ask, { t: 'here?' }); if (won) { await sit(id, t.code); await seat(id, t); await tell(t.guests, { t: 'host', at: id, taken: true }); }
  }
  /** A note for somebody at the same table. Whoever knows the name of a socket got it from this table: the names cannot be guessed. */
  const relay = async (id, m) => { if (m && typeof m.to === 'string' && m.to !== id && m.d && !(await send(m.to, { t: 'from', from: id, d: m.d }))) await send(id, { t: 'gone', id: m.to }); };
  return {
    drop: (id) => up(id),
    async hear(id, m) {
      if (!m || typeof m.t !== 'string') return;
      if (m.t === 'to') await relay(id, m); else if (m.t === 'many') { if (Array.isArray(m.list)) await Promise.all(m.list.slice(0, 40).map((q) => relay(id, q))); }
      else if (m.t === 'open') await open(id, m); else if (m.t === 'join') await join(id, m); else if (m.t === 'take') await take(id, m); else if (m.t === 'leave') await up(id, true); else if (m.t === 'list') await list(id); else if (m.t === 'adm') await adm(id, m); else if (m.t === 'show') await show(id, m); else if (m.t === 'kinds') await send(id, { t: 'kinds', n: whole(m.n, 1e9), ...(await kinds.hear(m).catch((e) => { console.error(e); return { err: 'busy' }; })) });
      else if (m.t === 'films') await send(id, { t: 'films', n: whole(m.n, 1e9), ...(films ? await films.hear(m).catch((e) => { console.error(e); return { err: 'busy' }; }) : { err: 'none' }) });
      else if (m.t === 'hide') { const c = await conn(id), it = c && await kv.get('T', c.code); if (alive(it) && it.data.host === id) await hide(c.code); }
      else if (m.t === 'here') { const c = await conn(id); if (c) await change(c.code, (q) => { if (q.host !== id) return false; q.seen = now(); }); } else if (m.t === 'ping') { const c = await conn(id); if (c) { await sit(id, c.code); await change(c.code, () => {}); } }
    },
  };
}

/** The table in memory: for one computer, and for tests. get, put (only if nobody wrote since version ifV), del. */
export function memoryKv() {
  const m = new Map(), k = (pk, sk) => pk + '\u0000' + sk, copy = (x) => JSON.parse(JSON.stringify(x));
  return { rows: m, async get(pk, sk) { const it = m.get(k(pk, sk)); return it ? { v: 0, ...copy(it) } : null; }, async put(pk, sk, item, ifV) { const cur = m.get(k(pk, sk)); if (ifV !== undefined && (ifV === 0 ? !!cur : !cur || (cur.v || 0) !== ifV)) return false; m.set(k(pk, sk), copy(item)); return true; }, async del(pk, sk) { m.delete(k(pk, sk)); } };
}
