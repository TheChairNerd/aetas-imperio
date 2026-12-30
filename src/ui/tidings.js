// What is worth telling somebody who watches a match: battles and raids, towns that fall, new ages, missiles, who is ahead.
// Looks only at the match and at what happened in its last step, and draws nothing: the screen of a spectator (watch.js) shows what comes out.
import { UNITS, BUILDINGS, CHARTERS, RES, TPS } from '../sim/data.js';
import { soldier, score, nameOf } from '../sim/sim.js';
import { lineName } from '../sim/state.js';

const NEAR = 13, GREAT = 25, TOWN = new Set(['hall', 'keep', 'beacon', 'missiles']), WORKS = new Set(['plant', 'airfield', 'lab', 'abbey', 'college', 'workyard']), WALLS = new Set(['wall', 'gate', 'palisade', 'picket']);
const vowel = (w) => /^[AEIOU]/.test(w), dist2 = (a, b) => (a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y);

/** What everybody reads when whoever runs the place has stepped in. on: for work that goes faster or as usual again. */
export function heavenly(e, name) {
  switch (e.what) {
    case 'goods': return `The heavens smile on ${name}: goods from above`; case 'units': return `Help from above: fresh troops for ${name}`; case 'heal': return `A gentle rain heals everybody of ${name}`; case 'finish': return `Overnight, all buildings of ${name} are finished`; case 'age': return `${name} had a dream, and wakes up an age later`;
    case 'quick': return e.on ? `The people of ${name} have found a second wind` : `The people of ${name} work as usual again`; case 'strike': return e.type === 'nuke' ? 'The heavens are angry: a nuke is falling!' : 'The heavens are angry: a thermobaric bomb is falling!'; case 'out': return `The arbiter has taken ${name} out of the match`; case 'win': return `The arbiter has decided: ${name} wins`; default: return ''; }
}
/**
 * Gives back a function that takes what happened in a step and answers with the news of it:
 * { text, big: nobody should miss it, at: where, p: whose colour, ic, bad, good, ms, ui: a sound, act: there is something to see there }
 */
export function createTidings(S) {
  const last = new Map(), seldom = (k, s) => { if (S.tick - (last.get(k) ?? -1e9) < s * TPS) return false; last.set(k, S.tick); return true; }, nm = (p) => S.players[p]?.name || 'Somebody', team = (p) => S.players[p]?.team;
  const lost = (p, w) => (vowel(w) ? `${nm(p)} has lost an ${w}` : `${nm(p)} has lost a ${w}`), built = (p, w) => (vowel(w) ? `${nm(p)} has built an ${w}` : `${nm(p)} has built a ${w}`);
  let fights = [], raids = new Map(), ahead = null, checked = 0;
  /** Soldiers of every player around a place. */
  const around = (at, r = NEAR) => { const n = new Map(); for (const e of S.ents) if (e.p >= 0 && e.hp > 0 && soldier(e) && dist2(e, at) < r * r) n.set(e.p, (n.get(e.p) || 0) + 1); return n; };
  /** Who does this to them: the enemy with the most soldiers there, or -1. */
  const culprit = (p, at) => { let best = -1, most = 0; for (const [q, n] of around(at)) if (team(q) !== team(p) && n > most) { most = n; best = q; } return best; };
  const owner = (at, r) => { let best = -1, low = r * r; for (const e of S.ents) if (e.p >= 0 && e.hp > 0) { const d = dist2(e, at); if (d < low) { low = d; best = e.p; } } return best; };
  const sidesIn = (f) => { const all = new Set(f.lost.keys()); for (const [q, n] of around(f)) if (n > 2) all.add(q); if (new Set([...all].map(team)).size < 2) for (const e of S.ents) if (!e.unit && e.p >= 0 && e.hp > 0 && dist2(e, f) < NEAR * NEAR) all.add(e.p); const by = new Map(); for (const q of [...all].sort((a, b) => a - b)) by.set(team(q), [...(by.get(team(q)) || []), q]); return [...by.values()]; }, names = (l) => l.map(nm).join(' + ');
  /** The battle around a place, if there is one. */
  const fightAt = (at) => fights.find((f) => dist2(f, at) < NEAR * NEAR);

  return function hear(events) {
    const out = [], say = (text, more = {}) => out.push({ text, big: false, p: -1, at: null, ...more }), blast = { n: 0, b: 0 }, code = events.some((e) => e.k === 'cheat' || (e.k === 'god' && ['out', 'win'].includes(e.what)));
    for (const e of events) {
      const at = e.x != null ? { x: e.x, y: e.y } : null, p = e.p; switch (e.k) {
        case 'attacked': if (p >= 0 && !fightAt(at)?.told && seldom('a' + p, 25)) { const q = culprit(p, at); say(q >= 0 ? `${nm(q)} attacks ${nm(p)}` : `${nm(p)} is under attack`, { at, ic: 'sword', p: q >= 0 ? q : p, act: true }); } break;
        case 'die': {
          if (e.blast) { blast.n++; break; } if (!(p >= 0) || !S.players[p].alive || code) break; const cls = UNITS[e.type]?.cls;
          if (cls === 'folk') { const l = (raids.get(p) || []).filter((q) => S.tick - q.t < 20 * TPS && dist2(q, at) < 400); l.push({ t: S.tick, ...at }); raids.set(p, l); if (l.length > 2 && seldom('r' + p, 30)) { raids.set(p, []); say(`${nm(p)} is losing villagers`, { at, ic: 'folk', p, bad: true, act: true }); } break; }
          if (!soldier({ unit: true, cls })) break; let f = fightAt(at); if (!f) fights.push(f = { ...at, n: 0, lost: new Map(), told: 0 }); f.n++; f.last = S.tick; f.lost.set(p, (f.lost.get(p) || 0) + 1); const w = 1 / Math.min(8, f.n); f.x += (e.x - f.x) * w; f.y += (e.y - f.y) * w;
          if (!f.told && f.n > 2) { const l = sidesIn(f); if (l.length > 1) { f.told = 1; say(l.length === 2 ? `Battle: ${names(l[0])} against ${names(l[1])}` : `Battle of ${l.length} sides: ${names(l.flat())}`, { big: true, at: { x: f.x, y: f.y }, ic: 'sword', p: l[0][0], bad: true, ui: 'alarm', act: true, ms: 9000 }); } }
          else if (f.told === 1 && f.n >= GREAT) { f.told = 2; say(`A great battle: ${f.n} have fallen, and it goes on`, { big: true, at: { x: f.x, y: f.y }, ic: 'sword', bad: true, act: true, ms: 9000 }); } break;
        }
        case 'fall': {
          if (e.blast) { blast.b++; break; } if (!(p >= 0) || !S.players[p].alive || code) break; const what = BUILDINGS[e.type] && nameOf(S, p, e.type);
          if (TOWN.has(e.type)) say(lost(p, what), { big: true, at, p, ic: 'raze', bad: true, ui: 'bell', act: true, ms: 9000 }); else if (WORKS.has(e.type) && seldom('w' + p + e.type, 15)) say(lost(p, what), { at, p, ic: 'raze', bad: true, act: true }); else if (WALLS.has(e.type) && seldom('b' + p, 60)) say(`The walls of ${nm(p)} are breached`, { at, p, ic: 'raze', act: true }); break;
        }
        case 'built': if (p >= 0 && !code && e.type !== 'beacon' && (TOWN.has(e.type) || ['plant', 'airfield', 'lab'].includes(e.type))) say(built(p, nameOf(S, p, e.type)), { at, p, ic: 'build', big: e.type === 'missiles' }); break;
        case 'charter': say(`${nm(p)} has reached the ${CHARTERS[e.charter].name}`, { big: true, ic: 'star', p, at, ui: 'grand' }); break;
        case 'beacon': say(`${nm(p)} has raised a Wonder: one year to hold it`, { big: true, at, ic: 'star', p, ms: 12000, ui: 'bell' }); break;
        case 'blessed': say(`Every relic is with ${names(S.players.filter((q) => q.team === e.team).map((q) => q.id))}`, { big: true, ic: 'star', ms: 12000, ui: 'bell' }); break;
        case 'relic': if (e.home) say(`${nm(p)} has brought home a relic`, { at, ic: 'star', p }); else if (seldom('m' + p, 30)) say(`A monk of ${nm(p)} carries a relic`, { at, ic: 'star', p }); break;
        case 'won': if (e.from >= 0 && p >= 0 && seldom('c' + p, 12)) say(`${nameOf(S, e.from, e.type)} of ${nm(e.from)} now serves ${nm(p)}`, { at, ic: 'book', p }); break;
        case 'gift': if (e.from >= 0 && seldom('g' + e.from, 20)) say(`${nm(e.from)} sends ${nm(p)}: ${e.n} ${RES[e.res]}`, { ic: RES[e.res], p: e.from }); break;
        case 'govern': if (S.ents.length && S.players[p].charter > 4) say(`${nm(p)} chose ${lineName(e.line, S.players[p].charter)}`, { ic: 'scales', p }); break;
        case 'revolt': say(`Revolution in the realm of ${nm(p)}`, { big: true, ic: 'scales', p, ui: 'bell' }); break;
        case 'count': say(`${nm(p)} has begun a countdown: ten seconds to the launch`, { big: true, at, ic: 'nuke', p, bad: true, ui: 'alarm', ms: 9000, act: true }); break;
        case 'halted': say(`${nm(p)} has cancelled the launch`, { big: true, at, ic: 'nuke', p }); break;
        case 'rail': if (seldom('rail' + p, 30)) say(`${nm(p)} has opened a railway`, { at, ic: 'rail', p, act: true }); break;
        case 'derail': say(`A freight train of ${nm(p)} has been destroyed`, { big: true, at, ic: 'rail', p, bad: true, act: true, ui: 'alarm' }); break;
        case 'sonar': if (seldom('u' + p, 40)) say(`A submarine of ${nm(p)} has been detected`, { at, ic: 'anchor', p }); break;
        case 'armed': say(e.sub ? `A submarine of ${nm(p)} has nukes on board` : `${nm(p)} has a missile ready`, { big: true, at, ic: 'nuke', p, bad: true, ui: 'alarm', ms: 9000 }); break;
        case 'launch': { const q = owner(at, (e.r || 7) + 4); say(e.n ? (q >= 0 && team(q) !== team(p) ? `${nm(p)} has launched six small nukes at ${nm(q)}!` : `${nm(p)} has launched six small nukes!`) : q >= 0 && team(q) !== team(p) ? `${nm(p)} has launched a missile at ${nm(q)}!` : `${nm(p)} has launched a missile!`, { big: true, bad: true, at, ic: 'nuke', p, ms: 9000, ui: 'alarm', act: true }); break; }
        case 'nuke': blast.at = at; blast.p = p; break;
        case 'poison': if (seldom('poison', 60)) say('The ground there is poisoned', { at, ic: 'skull', bad: true }); break;
        case 'allclear': say('The danger is over', { ic: 'ok' }); break;
        case 'shut': if (seldom('s' + p, 60)) say(`The buildings of ${nm(p)} go underground`, { at, ic: 'bunker', p }); break;
        case 'lift': if (seldom('l' + p, 60)) say(`The buildings of ${nm(p)} take off`, { at, ic: 'lift', p }); break;
        case 'drown': if (p >= 0 && seldom('d' + p, 20)) say(`People of ${nm(p)} are drowning`, { at, ic: 'anchor', p, bad: true, act: true }); break;
        case 'god': { const text = heavenly(e, nm(p)); if (text) say(text, { ic: e.what === 'strike' ? 'nuke' : 'scales', p: p >= 0 ? p : -1, at, big: true, bad: e.what === 'strike', ms: 7000, ui: 'bell' }); break; }
        case 'cheat': if (e.what === 'strike') say(e.type === 'nuke' ? `${nm(p)} calls down a nuke` : `${nm(p)} calls down a thermobaric bomb`, { ic: 'nuke', p, at, bad: true, big: true }); else say(`${nm(p)} used a code: ${e.what}${e.n ? ' ' + e.n : ''}`, { ic: 'star', p, ms: 3000 }); break;
        case 'peace': say(e.secs === 60 && S.tick > 40 ? 'The truce ends in one minute' : `Truce: nobody can attack for the first ${Math.round(e.secs / 60)} minutes`, { big: true, ic: 'dove', ui: 'bell' }); break;
        case 'truce': say('The truce is over', { big: true, bad: true, ic: 'sword', ui: 'bell' }); break;
        case 'freezing': say('Winter in ten seconds', { ic: 'winter' }); break;
        case 'freeze': say('The rivers are frozen: troops can cross', { ic: 'winter' }); break;
        case 'thawing': say('The ice breaks in ten seconds! Off the rivers!', { ic: 'winter', bad: true }); break;
        case 'afk': say(e.way === 2 ? `${nm(p)} is AFK: a computer plays for them` : e.way ? `${nm(p)} is AFK: their realm stands still` : `${nm(p)} is back`, { ic: e.way === 1 ? 'clock' : 'folk', p, ms: 6000 }); break;
        case 'last': { const one = S.ents.find((q) => q.p === p && q.hp > 0 && q.cls === 'folk') || S.ents.find((q) => q.p === p && q.hp > 0); say(e.why === 'hall' ? `${nm(p)} has lost the last Town Center: two minutes to raise a new one` : `${nm(p)} has no villagers left: two minutes to find food for one`, { big: true, at: one && { x: one.x, y: one.y }, ic: 'clock', p, bad: true, ui: 'alarm', act: true, ms: 12000 }); break; }
        case 'risen': say(`The realm of ${nm(p)} stands again`, { big: true, ic: 'home', p, ui: 'grand' }); break;
        case 'economy': if (e.now === 'super') say(`${nm(p)} has become a Super Economy`, { ic: 'gold', p, big: true }); else if (e.now === 'bomb') say(`Fiscal Bomb! The economy of ${nm(p)} is collapsing under its debts`, { ic: 'gold', p, big: true, bad: true, ui: 'bell' }); break;
        case 'loan': if (e.from < 0 || e.to < 0) break; if (e.what === 'signed') say(`${nm(e.from)} lends ${e.n} gold to ${nm(e.to)}`, { ic: 'gold', p: e.from }); else if (e.what === 'late' && seldom('late' + e.to, 60)) say(`${nm(e.to)} cannot pay a debt to ${nm(e.from)}`, { ic: 'gold', p: e.to, bad: true }); break;
        case 'defeat': say(e.resigned && !code ? `${nm(p)} has resigned` : `${nm(p)} has fallen`, { big: true, bad: true, ic: 'rally', p, ms: 9000, ui: 'bell' }); break;
      }
    }
    if (blast.at) say(blast.n + blast.b ? `The missile has struck: ${blast.n} dead, ${blast.b} buildings gone` : 'The missile has struck empty ground', { big: true, at: blast.at, ic: 'nuke', p: blast.p, bad: true, act: true, ms: 9000 });
    if (S.tick % 20 === 0) for (const f of fights.filter((q) => S.tick - q.last > 12 * TPS)) { fights = fights.filter((q) => q !== f); if (f.told && f.n > 7) say(`The battle is over. Fallen: ${[...f.lost].sort((a, b) => b[1] - a[1]).map(([q, n]) => `${nm(q)} ${n}`).join(', ')}`, { at: { x: f.x, y: f.y }, ic: 'sword', ms: 9000 }); }
    if (S.tick - checked >= 5 * TPS) { checked = S.tick; const by = new Map(); for (const q of S.players) if (q.alive) by.set(q.team, (by.get(q.team) || 0) + score(S, q.id)); const [a, b] = [...by].sort((x, y) => y[1] - x[1]); if (S.tick > 180 * TPS && !S.over && a && b && a[1] > b[1] * 1.08 && a[0] !== ahead) { const l = S.players.filter((q) => q.team === a[0]).map((q) => q.id), first = ahead === null; ahead = a[0]; if (!first && seldom('ahead', 45)) say(`In the lead: ${names(l)}`, { ic: 'trophy', p: l[0] }); } }
    return out;
  };
}
