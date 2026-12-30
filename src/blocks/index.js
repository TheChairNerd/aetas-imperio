// Every building of the plan as a block model: which function builds it, how many tiles it takes, and in which ages it looks new.
// o = { a: age 1–8, r: region eu am as me, p: which of its two peoples 0 1, l: politics fm ws co, v: which house of several }.
import { Painted, WEAR } from './livery.js'; import * as old from './old.js'; import * as homes from './homes.js'; import * as steam from './steam.js'; import * as late from './late.js'; import * as pol from './politics.js'; import { wonder } from './wonders.js'; import { relic } from './regimes.js'; import { rail, bridge } from './rail.js'; import { barbed } from './wire.js'; import { TEAM } from './teams.js'; import { dress, climb } from './dress.js'; import { tile } from './pieces.js'; import { ship, FLEET } from './ships.js'; import { hides, platform, rim, pit, leaf } from './bunker.js';
export { shatter, ribs, heap } from './ruin.js';
/** Regions up to the fourth age, regions once more in the Steam Age, politics after that. */
const three = (one, two, three) => (k, o) => (o.a < 5 ? one : o.a < 6 ? two : three)(k, o);
/** A building everybody has, in the clothes of the line: its colours, its walls, and what it puts on the roof and in the yard. */
const own = (key, fn) => (k, o) => { const q = o.a > 5 ? { ...o, s: o.l, key } : o; late.suit(q); fn(k, q); late.dress(k, q); };
const from = (a, one, two) => (k, o) => (o.a < a ? one : two)(k, o), span = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
/** key: [tiles wide, ages, builder, tiles deep, what it follows: region up to the age given, politics from the sixth on] */
export const BLOCKS = {
  hall: [4, span(1, 8), from(6, old.hall, pol.hall)], cottage: [2, span(1, 8), from(6, homes.cottage, pol.cottage)], market: [4, span(2, 8), from(6, old.market, pol.market)], abbey: [3, span(3, 8), from(6, old.abbey, pol.abbey)], keep: [4, span(3, 8), from(6, old.keep, pol.keep)],
  college: [4, span(3, 8), three(old.college, steam.college, own('college', (k, o) => (o.a < 8 ? late.campus : late.college8)(k, o)))], beacon: [5, [4, 6, 7, 8], (k, o) => { old.beacon(k, { ...o, v: o.p }); if (o.a > 5) wonder(k, o, o.r + (o.p || 0)); }],
  rail: [5, span(5, 8), rail, 1], railbridge: [5, span(5, 8), bridge, 1],
  granary: [2, span(1, 8), three(old.granary, steam.granary, own('granary', late.silo))], sawpit: [2, span(1, 8), three(old.sawpit, steam.sawpit, own('sawpit', late.sawmill))], delving: [2, span(1, 8), three(old.delving, steam.delving, own('delving', late.mine))], field: [3, span(1, 8), three(old.field, steam.field, own('field', (k, o) => (o.a < 7 ? late.farm : late.glass)(k, o)))], harbour: [3, span(1, 8), three(old.harbour, steam.harbour, own('harbour', late.shipyard))], fishtrap: [1, [2, 7, 8], from(7, old.fishtrap, own('fishtrap', late.fishfarm))],
  steel: [4, span(5, 8), from(6, steam.steel, own('steel', late.steel))], oil: [3, span(6, 8), own('oil', late.oil)], chips: [4, [7, 8], own('chips', late.chips)], plant: [3, span(5, 8), from(6, steam.plant, own('plant', late.plant))], lab: [3, [7, 8], own('lab', late.lab)],
  yard: [3, span(1, 8), three(old.yard, steam.yard, own('yard', late.yard))], butts: [3, span(2, 8), three(old.butts, steam.butts, own('butts', late.range))], stable: [3, span(2, 8), three(old.stable, steam.stable, own('stable', late.motor))], forge: [3, span(2, 8), three(old.forge, steam.forge, own('forge', late.arms))], workyard: [4, span(3, 8), three(old.workyard, steam.workyard, own('workyard', late.works))], airfield: [4, span(6, 8), own('airfield', late.airfield)], missiles: [4, [7, 8], own('missiles', late.missiles)], silo: [5, [8], own('silo', late.doomsday)],
  outpost: [1, span(1, 8), three(old.outpost, steam.outpost, own('outpost', late.outpost))], tower: [1, [2, 3, 4, 6, 7, 8], (k, o) => { old.tower(k, o.a > 5 ? { ...o, a: 4 } : o); if (o.a > 5) relic(k, o); }], guntower: [1, span(4, 8), three(old.guntower, steam.guntower, own('guntower', late.battery))], palisade: [3, [1], old.palisade, 1], picket: [3, [1], old.picket, 1], wall: [3, span(2, 8), three(old.wallRow, steam.wallRow, own('wall', late.wallRow)), 1], gate: [3, span(2, 8), three(old.gate, steam.gate, own('gate', late.gate)), 1],
};
export const AFLOAT = ['harbour', 'fishtrap'];
/** Builds one: { solid, clear, tris }. */
export function block(key, o, team = TEAM[0]) {
  const k = new Painted(team, key === 'field', key === 'cottage' ? o.v || 0 : 0), q = { v: 0, p: 0, r: 'eu', l: 'fm', ...o }, [w, , fn, d = w] = BLOCKS[key]; k.late = q.a > 5; k.era = q; if (flies(key, q)) return fly(k, key, q, w, d); if (q.part && q.part !== 'up') { q.part === 'rim' ? rim(k, key, w, d) : q.part === 'pit' ? pit(k, w, d) : leaf(k, key, w, d, q.part === 'leafb', q.v); return k.done(); }
  if (key === 'cottage' && q.v % 4 > 1 && !(q.l === 'co' && q.a > 5)) k.swap(); fn(k, q); k.straight(); if (!q.bare && q.m === undefined) climb(k, key, q); k.finish(); WEAR[key]?.(k, q.a, q.r, q.l); const n0 = k.pos.length; if (q.l === 'co' && q.a > 5) barbed(k, key, q.a, w, d); const n1 = k.pos.length; if (q.m !== undefined) tile(k, key, q, q.m); else if (!q.bare) dress(k, key, q, w, d); if (q.part === 'up') { without(k, n0, n1); platform(k, w, d); } return k.done();
}
/** Takes out again what was only there to keep the ground free. */
function without(k, a, b) { k.pos.splice(a, b - a); k.nor.splice(a, b - a); k.col.splice(a / 3 * 4, (b - a) / 3 * 4); k.pan.splice(a / 3 * 4, (b - a) / 3 * 4); }
/** A building that is a ship: whole, or one of its parts. The pad is dressed as if the ship stood on it, and then the ship is taken away. */
function fly(k, key, q, w, d) { ship(k, key, q, w); if (!q.part || q.part === 'ship') k.finish(); if (!q.bare && (!q.part || q.part === 'pad')) dress(k, key, q, w, d); if (k.past) without(k, 0, k.past); return Object.assign(k.done(), { jets: k.jets || [], gear: k.gear }); }
/** What a building of the Space Age can do for itself: 'fly', 'mend', 'hide' or nothing. The Wonder, the old tower and the Doomsday Silo can do nothing, whoever owns them. */
export const powerOf = ({ key, a, l }) => (a !== 8 || ['beacon', 'tower', 'silo', 'rail', 'railbridge'].includes(key) ? '' : l === 'ws' ? 'mend' : l === 'fm' ? (FLEET.includes(key) ? 'fly' : '') : hides(key) ? 'hide' : '');
/** The free market in the Space Age: its buildings are ships. */
export const flies = (key, { a, l }) => a === 8 && l === 'fm' && FLEET.includes(key);
/** The look of a building in an age that has none of its own: the last one before it, or else the first. */
export const ageOf = (key, a) => { const all = BLOCKS[key][1]; return all.filter((q) => q <= a).pop() || all[0]; };
/** What changes the look of a building in this age: 'region', 'line', 'both' or nothing. */
export const follows = (key, a) => (key === 'rail' || key === 'railbridge' ? '' : a < 6 ? 'region' : key === 'beacon' || key === 'tower' ? 'both' : 'line');
