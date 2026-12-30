// The words of the rules that players write (own.js) and of the code they write (script.js, library.js): what things are called, what can be looked at, when something happens
// and what can be done. The workshop page, its manual and its check are made from these tables.
import { UNITS, BUILDINGS, TECHS } from './data.js';

export const GOODS = ['food', 'wood', 'stone', 'gold'], SEASONS = ['spring', 'summer', 'autumn', 'winter'], WILD = 98, HORDE = -2;
export const LIMITS = { bytes: 60000, rules: 60, counters: 16, places: 8, spots: 12, buttons: 8, changes: 80, bans: 120, ifs: 10, dos: 12, ends: 8, units: 60, given: 12, secs: 14400, big: 1e6 };

// ── what things are called ──────────────────────────────────────────────────────────────────────
const FOOT = ['foot', 'guard'], SHOT = ['bow', 'skirm', 'gun'], RIDE = ['rider', 'heavy', 'mount', 'camel', 'raid'], LATER = ['rifle', 'grenade', 'sharp'], CIVIL = ['folk', 'beast', 'cart', 'boat', 'friar', 'crown'];
/** Whole kinds of things at once: [what it is, which units or buildings belong to it]. */
export const GROUPS = {
  units: ['everybody', (d, k) => k in UNITS && d.cls !== 'beast'], soldiers: ['every fighter', (d, k) => k in UNITS && !CIVIL.includes(d.cls)], villagers: ['those who gather and build', (d) => d.cls === 'folk'], infantry: ['on foot with sword or spear, and the soldiers of the later ages', (d) => FOOT.includes(d.cls) || LATER.includes(d.cls)],
  archers: ['bows, crossbows and hand guns', (d) => SHOT.includes(d.cls)], cavalry: ['on horse, camel or motorcycle', (d) => RIDE.includes(d.cls)], siege: ['rams, catapults, cannons and field guns', (d, k) => k in UNITS && !!d.engine && !d.sea && !d.air && !RIDE.includes(d.cls) && !['armour', 'carrier'].includes(d.cls)], tanks: ['tanks and armoured cars', (d) => ['armour', 'carrier'].includes(d.cls)],
  ships: ['everything that swims', (d, k) => k in UNITS && !!d.sea], aircraft: ['everything that flies', (d, k) => k in UNITS && !!d.air], monks: ['monks, chaplains and medics', (d) => d.cls === 'friar'], traders: ['trade carts and trade ships', (d) => d.cls === 'cart'], unique: ['the special unit of each people', (d) => !!d.ownOf], heroes: ['the heroes of the campaign', (d) => !!d.hero], animals: ['sheep, deer and boars', (d) => d.cls === 'beast'],
  buildings: ['everything that is built', (d, k) => k in BUILDINGS && !d.track], towers: ['towers and outposts', (d, k) => ['tower', 'guntower', 'outpost'].includes(k)], walls: ['walls, palisades and gates', (d, k) => k in BUILDINGS && !!(d.wall || d.gate)], farms: ['farms and fish traps', (d, k) => ['field', 'fishtrap'].includes(k)], camps: ['where goods are brought', (d, k) => k in BUILDINGS && !!d.drop && k !== 'hall'], military: ['where soldiers are trained', (d, k) => k in BUILDINGS && (d.trains || []).some((t) => t === 'own' || (UNITS[t] && !CIVIL.includes(UNITS[t].cls)))],
};
const member = new Map(); /** All ids a group stands for. */
export function members(g) { let l = member.get(g); if (!l) { const f = GROUPS[g]?.[1]; l = f ? [...Object.keys(UNITS), ...Object.keys(BUILDINGS)].filter((k) => f(UNITS[k] || BUILDINGS[k], k)) : []; member.set(g, l); } return l; }
export const plainly = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, ''); let byName = null;
/** The id that somebody means: ids, groups, or the names the game shows. null: there is no such thing. */
export function idOf(word) {
  if (typeof word !== 'string') return null; if (Object.hasOwn(UNITS, word) || Object.hasOwn(BUILDINGS, word) || Object.hasOwn(TECHS, word) || Object.hasOwn(GROUPS, word)) return word;
  if (!byName) { byName = new Map(); const put = (n, k) => { const q = plainly(n); if (q && !byName.has(q)) byName.set(q, k); }; for (const L of [GROUPS, UNITS, BUILDINGS, TECHS]) for (const k of Object.keys(L)) put(k, k); for (const L of [UNITS, BUILDINGS, TECHS]) for (const [k, d] of Object.entries(L)) if (!d.ownOf) { put(d.name, k); if (d.name) put(d.name + 's', k); } for (const L of [UNITS, BUILDINGS]) for (const [k, d] of Object.entries(L)) for (const n of d.names || []) { put(n, k); put(n + 's', k); } }
  return byName.get(plainly(word)) || null;
}
export const isUnit = (k) => (k in UNITS) || (k in GROUPS && members(k).some((m) => m in UNITS)), isHouse = (k) => (k in BUILDINGS) || (k in GROUPS && members(k).some((m) => m in BUILDINGS));

// ── the language ────────────────────────────────────────────────────────────────────────────────
// What a part takes. good: one of the four goods, or all. units, houses, things, techs: ids or groups, one or several. unit, house: a single id. n: a number, or a measure. ?: may be missing.
export const WHO = { me: 'the player the rule runs for', side: 'their whole side, with themselves', allies: 'their side, without themselves', foes: 'all their enemies together', foe: 'the one enemy that is furthest ahead', rival: 'the other one of the event: who was killed, who fell', all: 'everybody', horde: 'the horde, which belongs to nobody' };
/** What can be looked at. how: what several players make together, their sum or the best of them. match: it is the same for everybody. */
export const MEASURES = {
  goods: { say: 'goods in store', of: 'good' }, gathered: { say: 'goods gathered since the beginning' }, units: { say: 'living units', of: 'units?', place: 'place?' }, buildings: { say: 'finished buildings', of: 'houses?', place: 'place?' },
  kills: { say: 'enemy units killed', of: 'units?' }, razed: { say: 'enemy buildings destroyed', of: 'houses?' }, lost: { say: 'own units and buildings lost', of: 'things?' }, age: { say: 'the age, 1 to 8', how: 'max' }, tech: { say: '1 when a study is known', of: 'techs', how: 'max' }, techs: { say: 'how many studies are known' },
  relics: { say: 'relics brought home' }, score: { say: 'the score of the list of players' }, holds: { say: 'places held by the side', place: 'place?', side: true }, counter: { say: 'a counter of this game type', of: 'counter' }, alive: { say: 'players still in the match' },
  income: { say: 'gold and goods brought in during the last season', credit: true }, debt: { say: 'gold owed to others', credit: true }, lent: { say: 'gold others owe', credit: true },
  time: { say: 'seconds since the beginning', match: true }, year: { say: 'the year, 1 for the first', match: true }, season: { say: 'the season: 1 spring, 2 summer, 3 autumn, 4 winter', match: true }, chance: { say: 'happens in n of a hundred cases', match: true },
};
export const SIGNS = { '>=': 'at least', '>': 'more than', '<=': 'at most', '<': 'less than', '=': 'exactly', '!=': 'not' };
/** For whom a rule runs. */
export const FORS = { player: 'for every player, who is then “me”', side: 'once for every side; “me” is then the first of them who is still in the match', match: 'once for the whole match, without a “me”' };
/** When something happens. */
export const TRIGGERS = {
  start: { say: 'when the match begins' }, every: { say: 'again and again', secs: 'secs' }, at: { say: 'once, at a time', secs: 'secs' }, true: { say: 'when the conditions become true' },
  kill: { say: 'when I kill a unit', of: 'units?', rival: true }, raze: { say: 'when I destroy a building', of: 'houses?', rival: true }, lose: { say: 'when I lose a unit or a building', of: 'things?', rival: true },
  train: { say: 'when I train a unit', of: 'units?' }, build: { say: 'when I finish a building', of: 'houses?' }, study: { say: 'when I learn a study', of: 'techs?' }, age: { say: 'when I reach a new age' }, season: { say: 'when a season begins', of: 'season?' },
  fall: { say: 'when an enemy is out of the match', rival: true }, relic: { say: 'when I bring a relic home' }, take: { say: 'when my side takes a place', place: 'place?' }, leave: { say: 'when my side loses a place', place: 'place?' },
};
export const KEYS = { hp: 'health', atk: 'attack', speed: 'speed', range: 'range', rate: 'seconds between two blows', melee: 'armour against blows', pierce: 'armour against shots', sight: 'sight', cost: 'price (only mul)', time: 'seconds to train or build (only mul)' };
/** The whole economy of a realm: [what it is, the number of the simulation it stands for]. */
export const TRADES = { food: ['how fast food comes in', 'grain'], wood: ['how fast wood comes in', 'timber'], stone: ['how fast stone comes in', 'stone'], gold: ['how fast gold comes in', 'silver'], build: ['how fast is built', 'build'], study: ['how fast is studied', 'study'], train: ['how fast soldiers are trained', 'train'], villagers: ['how fast villagers are trained', 'settler'] };
/** Where something happens. */
export const SPOTS = { home: 'at the Town Center of the player, or where they began', here: 'where the button was used, or where the event happened', middle: 'in the middle of the land', edge: 'somewhere at the edge of the land, from where one can walk to the player', foe: 'at the home of the enemy that is furthest ahead' };
export const ACTIONS = {
  add: { say: 'add to a counter', counter: 'counter', n: 'n', who: 'who?' }, set: { say: 'set a counter', counter: 'counter', n: 'n', who: 'who?' }, goods: { say: 'give goods, or take them', food: 'n?', wood: 'n?', stone: 'n?', gold: 'n?', who: 'who?' },
  units: { say: 'let units appear', of: 'unit', n: 'n?', at: 'at?', who: 'who?', march: 'flag?' }, house: { say: 'let a finished building appear', of: 'house', n: 'n?', at: 'at?', who: 'who?' }, age: { say: 'one age further, or to age n', n: 'n?', who: 'who?' }, tech: { say: 'give studies', of: 'techs', who: 'who?' },
  say: { say: 'tell the players something', text: 'text', who: 'who?', mood: 'mood?' }, boost: { say: 'make things stronger or weaker, for a time or for good', of: 'boost', key: 'key', mul: 'number?', add: 'number?', secs: 'secs?', who: 'who?' }, heal: { say: 'heal units and buildings', of: 'things?', part: 'number?', who: 'who?' },
  strike: { say: 'a bomb out of the sky', kind: 'kind?', at: 'at?' }, reveal: { say: 'show the whole land for a time', secs: 'secs', who: 'who?' }, truce: { say: 'begin or end a truce', on: 'flag' }, ban: { say: 'take something away', of: 'any', who: 'who?' }, allow: { say: 'allow something again', of: 'any', who: 'who?' }, fall: { say: 'this player has lost', who: 'who?' }, win: { say: 'this side has won', who: 'who?', how: 'text?' },
};
/** What stays of the usual ways to win and to lose. */
export const USUAL = { halls: 'whoever loses the last Town Center has two minutes to raise another, or is out', people: 'whoever has neither units nor buildings is out', wonder: 'a Wonder that stands for a year wins', relics: 'all relics under one roof for two years win', king: 'every realm has a King; whoever loses theirs is out' };
export const LOOKS = { fire: 'a great fire', flag: 'a flag in the colour of whoever holds it', ring: 'only a ring on the ground', none: 'nothing to see' };
/** What a computer player can go for (drive.js). */
export const AIMS = { hold: { say: 'go to a place and stay there', place: 'place?' }, train: { say: 'have so many units', of: 'units' }, raise: { say: 'have so many buildings', of: 'houses' }, stock: { say: 'heap up goods', of: 'good' }, fight: { say: 'kill, wherever enemies are' }, storm: { say: 'destroy buildings', of: 'houses?' }, study: { say: 'learn', of: 'techs' }, advance: { say: 'reach age n' }, relics: { say: 'bring relics home' }, press: { say: 'use a button as soon as it can', of: 'button' }, guard: { say: 'stay at home and defend it' } };
