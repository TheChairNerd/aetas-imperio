// The referee: keeps the waiting room, and once a match runs, numbers its turns. It never simulates anything.
// Every device plays the same numbered turns, so everybody sees the same match; nobody has to wait for a slow device.
// Knows nothing about sockets: people are { id, send(message) }, so it runs in Node, in a test, and in the browser of whoever keeps a table on the internet.
// When that browser goes away, another one takes over: `resume` is what a player's device knows of the table and the match, and the referee goes on from there.
const TURN = 100, AWAY = 20000, EMPTY = 10 * 60000, MODES = /^[a-z]{3,16}$/, clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n), int = (v, a, b, d) => (Number.isInteger(v) && v >= a && v <= b ? v : d), AI = ['easy', 'normal', 'hard'];
const BOTS = ['Hroald', 'Sister Mirel', 'Old Castor', 'Vey the Quiet', 'Lady Ansa', 'Brother Tolk', 'Iron Petra'];

/** What everybody may know of somebody's secret key: enough to recognise them, not enough to pretend. */
const sealOf = (key) => { let a = 0xdeadbeef, b = 0x41c6ce57; for (const c of String(key)) { const n = c.charCodeAt(0); a = Math.imul(a ^ n, 2654435761); b = Math.imul(b ^ n, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); };

export function createRoom({ code = 'party', now = () => Date.now(), realms = ['aldermark'], onempty = () => {}, resume = null } = {}) {
  const r = { code, map: 'twinbanks', size: 'medium', mode: 'conquest', seed: Math.floor(Math.random() * 33554432), land: null, limit: 150, age: 1, last: 8, winter: null, cheats: false, seats: [], match: null }, people = new Map(); let next = 1, timer = null, emptyAt = 0;
  const live = () => r.seats.filter((s) => s.who), boss = () => live().find((s) => !s.away) || live()[0], all = (m) => { for (const p of people.values()) p.send(m); }, freeTeam = () => { const used = new Set(r.seats.map((s) => s.team)); let t = 0; while (used.has(t)) t++; return Math.min(t, 7); };
  /** Two friends may bring the same name: the second one gets a number, so that everybody can be told apart. */
  const called = (name, s = null) => { const base = clean(name, 18); if (!base) return ''; const taken = (n) => r.seats.some((q) => q !== s && q.name.toLowerCase() === n.toLowerCase()); let n = base; for (let i = 2; taken(n); i++) n = base.slice(0, 15) + ' ' + i; return n; };
  const view = (you) => ({ t: 'room', code, map: r.map, size: r.size, mode: r.mode, seed: r.seed, land: r.land, limit: r.limit, age: r.age, last: r.last, winter: r.winter, cheats: r.cheats, playing: !!r.match, you: you.pid, boss: boss()?.pid === you.pid, seats: r.seats.map((s) => ({ pid: s.pid, name: s.name, realm: s.realm, team: s.team, ai: s.ai, away: !!s.away, kept: !!s.kept, ...(s.who ? { seal: s.lost ? s.seal : sealOf(s.who) } : {}), boss: boss() === s, me: s === you })) });
  const tell = () => { for (const s of live()) people.get(s.pid)?.send(view(s)); }, line = (n) => { const m = r.match; return m.log.filter(([k]) => k >= n); };

  function beat() { const m = r.match; if (!m || m.still) return; const t = now(); if (t < m.at) return; m.young = false; if (!people.size) { emptyAt ||= t; m.at = t; if (t - emptyAt > EMPTY) finish(); return; } emptyAt = 0; if (t - m.at > 1500) m.at = t - TURN; while (t - m.at >= TURN) { m.at += TURN; for (const s of live()) if (s.away && !s.kept && t - s.away > AWAY) { s.kept = true; m.box.push({ k: 'seat', p: s.seat, ai: 'normal' }); all({ t: 'news', text: `${s.name} is away: a computer keeps the seat` }); } const c = m.box; m.box = []; if (c.length) m.log.push([m.turn, c]); all(c.length ? { t: 'turn', n: m.turn, c } : { t: 'turn', n: m.turn }); m.turn++; } }
  function finish() { clearInterval(timer); timer = null; r.match = null; r.seats = r.seats.filter((s) => s.ai || people.has(s.pid)); for (const s of r.seats) { s.seat = undefined; s.kept = false; } tell(); if (!people.size) onempty(r); }
  const enter = (s, from = 0) => people.get(s.pid)?.send({ t: 'go', era: r.match.era || 0, setup: r.match.setup, seat: s.seat, turn: r.match.turn, from, log: line(from), still: r.match.still, id: r.match.id });

  /** The turns that a player already has and this new referee does not. */
  function learn(have, tail) { const m = r.match, more = new Map((Array.isArray(tail) ? tail : []).filter((q) => Array.isArray(q) && Array.isArray(q[1]))); for (; m.turn < have && have - m.turn < 400; m.turn++) { const c = more.get(m.turn); if (c) m.log.push([m.turn, c]); all(c ? { t: 'turn', n: m.turn, c } : { t: 'turn', n: m.turn }); } m.split = m.turn; }
  if (resume?.view) {
    const v = resume.view, M = resume.match; for (const k of ['map', 'size', 'mode', 'seed', 'land', 'limit', 'age', 'last', 'winter', 'cheats']) r[k] = v[k]; next = Math.max(0, ...v.seats.map((s) => s.pid)) + 1; const t = now();
    r.seats = v.seats.map((s, i) => ({ pid: s.pid, name: s.name, realm: s.realm, team: s.team, ai: s.ai, ...(s.ai ? {} : { who: s.me ? resume.key : '?' + s.pid, seal: s.seal, lost: !s.me, away: t, kept: !!s.kept }), ...(M ? { seat: i } : {}) }));
    if (M) { r.match = { id: M.id, setup: M.setup, turn: M.turn, split: M.turn, era: (M.era || 0) + 1, young: true, log: [...M.log], box: [], at: t + 2500, still: M.still || null, sums: new Map(), odd: 0, done: new Set() }; timer = setInterval(beat, 25); timer.unref?.(); } else setTimeout(() => { if (r.match) return; r.seats = r.seats.filter((s) => !s.lost); tell(); }, 12000).unref?.();
  }

  return {
    room: r, people, tell, beat, get empty() { return !people.size; },
    /** Somebody arrives, or comes back (same key). Answers with their public number. */
    join({ key, name, realm, send, have = -1, id = null, tail = null, era = 0 }) {
      let s = r.seats.find((q) => q.who === key); if (!s && (s = r.seats.find((q) => q.lost && q.seal === sealOf(key)))) { s.who = key; s.lost = false; } const fresh = !s; if (!s) { if (r.match || r.seats.length >= 8) { send({ t: 'full', why: r.match ? 'A match is being played. Come back when it is over.' : 'All eight seats are taken.' }); return null; } s = { pid: next++, who: key, name: called(name) || called('Guest'), realm: realms.includes(realm) ? realm : realms[0], team: freeTeam(), ai: null }; r.seats.push(s); }
      people.get(s.pid)?.send({ t: 'bye', why: 'You joined from another window.' }); people.set(s.pid, { send }); s.away = 0; if (!fresh && name) s.name = called(name, s) || s.name; if (s.kept) { s.kept = false; r.match?.box.push({ k: 'seat', p: s.seat, ai: null }); if (r.match) all({ t: 'news', text: `${s.name} is back` }); } tell(); if (r.match) { const m = r.match, same = id === m.id && have >= 0; if (same && have > m.turn && m.young) learn(have, tail); enter(s, same && have <= m.turn && !(era < (m.era || 0) && have > m.split) ? have : 0); } return s.pid;
    },
    /** The connection is gone. In the waiting room the seat goes too; in a match it is kept. */
    leave(pid, send = null) { const p = people.get(pid); if (!p || (send && p.send !== send)) return; people.delete(pid); const s = r.seats.find((q) => q.pid === pid); if (!s) return; if (r.match) s.away = now(); else r.seats.splice(r.seats.indexOf(s), 1); tell(); if (!people.size && !r.match) onempty(r); },
    hear(pid, m) {
      const s = r.seats.find((q) => q.pid === pid); if (!s || !m || typeof m.t !== 'string') return; const top = boss() === s;
      if (m.t === 'cmd') { const c = m.c; if (r.match && c && typeof c === 'object' && typeof c.k === 'string' && c.k !== 'seat' && r.match.box.length < 400) r.match.box.push({ ...c, p: s.seat }); return; }
      if (m.t === 'say') { const text = clean(m.text, 200), side = m.to === 'team'; if (text) for (const [q, p] of people) { const o = r.seats.find((x) => x.pid === q); if (!side || o?.team === s.team) p.send({ t: 'say', from: pid, name: s.name, text, side, seat: s.seat }); } return; }
      if (m.t === 'rtc' || m.t === 'vox') { const to = Array.isArray(m.to) ? m.to.slice(0, 8) : [m.to]; for (const q of to) if (q !== pid) people.get(q)?.send({ t: m.t, from: pid, d: m.d }); return; }
      if (m.t === 'ping') { people.get(pid)?.send({ t: 'pong', at: m.at }); return; } if (m.t === 'quit') { const send = people.get(pid)?.send; send?.({ t: 'bye' }); this.leave(pid); if (r.match) { s.away = 1; } return; }
      if (r.match) {
        const k = r.match; if (m.t === 'still') { k.still = m.on ? s.name : null; k.at = now(); all({ t: 'still', by: k.still }); }
        else if (m.t === 'sum' && Number.isInteger(m.tick)) { const row = k.sums.get(m.tick) || new Map(); row.set(pid, m.h); k.sums.set(m.tick, row); if (k.sums.size > 40) k.sums.delete(k.sums.keys().next().value); const n = new Map(); for (const h of row.values()) n.set(h, (n.get(h) || 0) + 1); if (n.size > 1 && row.size >= Math.max(2, people.size)) { const best = [...n].sort((a, b) => b[1] - a[1])[0][0]; for (const [q, h] of row) if (h !== best) { const o = r.seats.find((x) => x.pid === q); if (o && !(o.mended && now() - o.mended < 30000)) { o.mended = now(); enter(o, 0); } } k.odd++; k.sums.delete(m.tick); } }
        else if (m.t === 'over') { k.done.add(pid); if (k.done.size * 2 > people.size || k.done.size > 1) finish(); } return;
      }
      if (m.t === 'seat') { const q = m.pid == null ? s : r.seats.find((x) => x.pid === m.pid); if (!q || (q !== s && !(top && (q.ai || Object.keys(m.set || {}).every((k) => k === 'team'))))) return; const v = m.set || {}; if (realms.includes(v.realm)) q.realm = v.realm; if (int(v.team, 0, 7, null) != null) q.team = v.team; if (q.ai && AI.includes(v.ai)) q.ai = v.ai; if (q === s && v.name) q.name = called(v.name, q) || q.name; tell(); return; }
      if (!top) return;
      if (m.t === 'set') { const v = m.set || {}; if (typeof v.map === 'string' && MODES.test(v.map)) r.map = v.map; if (['small', 'medium', 'large'].includes(v.size)) r.size = v.size; if (typeof v.mode === 'string' && MODES.test(v.mode)) r.mode = v.mode; r.seed = int(v.seed, 0, 33554431, r.seed); if ([75, 100, 150, 200].includes(v.limit)) r.limit = v.limit; r.age = int(v.age, 1, 8, r.age); r.last = Math.max(r.age, int(v.last, 4, 8, r.last)); if (v.winter === null || ['mild', 'harsh'].includes(v.winter)) r.winter = v.winter; if (typeof v.cheats === 'boolean') r.cheats = v.cheats; if (v.land === null) r.land = null; else if (v.land && v.land.v === 1 && JSON.stringify(v.land).length < 200000) r.land = v.land; tell(); }
      else if (m.t === 'add' && r.seats.length < 8) { r.seats.push({ pid: next++, name: BOTS.find((b) => !r.seats.some((q) => q.name === b)) || 'Nameless', realm: realms[Math.floor(Math.random() * realms.length)], team: freeTeam(), ai: AI.includes(m.ai) ? m.ai : 'normal' }); tell(); }
      else if (m.t === 'drop') { const q = r.seats.find((x) => x.pid === m.pid); if (q && q !== s) { r.seats.splice(r.seats.indexOf(q), 1); people.get(q.pid)?.send({ t: 'bye', why: 'The host has removed you.' }); people.delete(q.pid); tell(); } }
      else if (m.t === 'start') {
        if (r.seats.length < 2 || new Set(r.seats.map((q) => q.team)).size < 2 || (r.land && r.seats.length > r.land.starts.length)) return; r.seats.forEach((q, i) => { q.seat = i; q.away = 0; q.kept = false; });
        r.match = { id: next++ + '-' + r.seed, era: 0, split: 0, setup: { seed: r.seed, size: r.size, map: r.map, mode: r.mode, land: r.land, limit: r.limit, age: r.age, last: r.last, winter: r.winter, cheats: r.cheats, players: r.seats.map((q) => ({ name: q.name, realm: q.realm, team: q.team, ai: q.ai })) }, turn: 0, log: [], box: [], at: now() + 2500, still: null, sums: new Map(), odd: 0, done: new Set() }; tell(); for (const q of live()) enter(q); timer = setInterval(beat, 25); timer.unref?.();
      }
    },
    close() { clearInterval(timer); },
  };
}
