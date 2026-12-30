// How the computer players differ. LEVELS: how well somebody plays. TEMPERS: what kind of player it is, at every level. Nobody gets free goods or works faster than the
// others: a good one thinks more often, has more people, and knows when to turn back. ai.js reads the numbers, the tables in the menus show the names and notes.
//   every: thinks every so many seconds · folk: so many workers · army: so many soldiers for the first march, grow: and more for each one after it · patience: no march before 3.5 minutes times this
//   crowd: goes to the next age with so much of the usual number of workers · simple: knows no great weapons, no railway, no Wonder · mild: for beginners, see below · near: builds a store when the work lies further from one than this (5)
//   stay: a march lasts so many seconds, then home, spare: or until it has killed so many · turn: turns back from a lost fight · sharp: chooses better what to train · arms: studies weapons first · mass: no march with fewer than the strongest rival has, times this
import { makeRng } from './rng.js';

export const LEVELS = {
  novice: { name: 'Beginner', note: 'For whoever plays for the first time. Never has many more soldiers than you, is never an age ahead for long, comes late and with few, and goes home again.', every: 5, folk: 18, army: 3, grow: 1, patience: 4, stay: 75, spare: 3, crowd: 0.4, most: 12, simple: true, mild: true },
  easy: { name: 'Gentle', note: 'Slow, with few people. The first soldiers come after ten minutes or so.', every: 4, folk: 24, army: 8, grow: 4, patience: 2.6, stay: 100, spare: 9, most: 36, crowd: 0.6, simple: true },
  normal: { name: 'Steady', note: 'Builds up in good order and comes in waves that grow.', every: 2, folk: 42, army: 16, grow: 7, patience: 1 },
  hard: { name: 'Fierce', note: 'Many workers, no idle moment, and big armies.', every: 1, folk: 58, army: 20, grow: 10, patience: 0.75, near: 3, turn: true },
  master: { name: 'Ruthless', note: 'Strikes where it hurts, and knows when to turn back. No free goods: it only plays better.', every: 1, folk: 66, army: 24, grow: 12, patience: 0.75, near: 3, turn: true, aim: 'soft', sharp: true, arms: true, mass: 1.25, stay: 120 },
};
//   folk, army, grow, patience, age (the workers for the next age), wonder (when it begins one): times the number of the level
//   want: more or fewer hands for food, wood, stone, gold · taste: 1 horses first · towers, keeps: so many more · market: at once · first: the next age before anything else, guard: with so many soldiers at home · aim: soft: fields and workers, foe: whoever hurt it · stay: a march lasts so many seconds, then home
export const TEMPERS = {
  commander: { name: 'Commander', note: 'A bit of everything, and marches in good order.' },
  raider: { name: 'Raider', note: 'Comes early and often, with few and on horseback. Goes for fields and workers, and is gone again.', folk: 0.95, army: 0.4, grow: 0.6, patience: 0.6, want: [0.03, 0, -0.03, 0.02], taste: 1, aim: 'soft', stay: 80 },
  builder: { name: 'Builder', note: 'Sits behind towers and castles, comes late with many, and dreams of a Wonder.', army: 1.35, patience: 1.6, want: [0, 0.02, 0.07, 0], towers: 2, keeps: 2, wonder: 0.75 },
  merchant: { name: 'Merchant', note: 'Gold first: an early market, and more workers than anybody. The army comes later, and it is well paid.', folk: 1.2, army: 1.15, patience: 1.3, want: [0, 0, 0, 0.06], market: true },
  scholar: { name: 'Scholar', note: 'Always first in the next age, with few soldiers to show for it at the start.', army: 0.9, patience: 1.25, age: 0.8, first: true, guard: 10, towers: 1, want: [0.02, 0, 0, 0.03] },
  avenger: { name: 'Avenger', note: 'In no hurry, until somebody hurts them. Then only that one counts.', patience: 1.25, aim: 'foe' },
};
/** Not a temper: one of them is drawn when the match begins, and you find out when you meet them. */
export const CHANCE = { name: 'By chance', note: 'You find out when you meet them.' };
const ways = Object.keys(TEMPERS);
/** The temper of a computer player: the one that was chosen, or by chance, the same on every device. Seats from before there were any play like the commander. */
export const temperOf = (t, seed, seat) => (Object.hasOwn(TEMPERS, t ?? '') ? t : t === 'chance' ? ways[makeRng((seed ^ 0x3c6ef372) + seat * 7919).int(ways.length)] : 'commander');
export const clever = (P) => !LEVELS[P.ai]?.simple;
const made = new Map();
/** The numbers of a level in the hands of a temper. */
export function suit(level, temper) {
  const l = Object.hasOwn(LEVELS, level ?? '') ? level : 'normal', t = Object.hasOwn(TEMPERS, temper ?? '') ? temper : 'commander', key = l + t; let o = made.get(key); if (o) return o; const L = LEVELS[l], T = TEMPERS[t], x = (k) => L[k] * (T[k] ?? 1);
  o = { ...L, T, folk: Math.round(x('folk')), army: Math.max(3, Math.round(x('army'))), grow: Math.max(1, Math.round(x('grow'))), patience: x('patience'), crowd: (L.crowd ?? 1) * (T.age ?? 1) }; made.set(key, o); return o;
}
