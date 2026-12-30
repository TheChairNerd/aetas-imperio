// The campaign, first half: every chapter can be won by doing what "Show me" does, also when the match is written down and read again at every step.
import { readFileSync, readdirSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { play } from './tale.js';
import { CAMPAIGNS } from '../src/campaign/index.js';
import { LINES, WHO } from '../src/campaign/script.js';
import { UNITS, BUILDINGS, TECHS } from '../src/sim/data.js';

const chapters = CAMPAIGNS[0].chapters;
describe('the chapters from 878 to 892', () => {
  for (const ch of chapters.slice(0, 5)) it(`${ch.n} · ${ch.title}`, () => { for (const reload of [false, true]) { const r = play(ch, { minutes: 45, reload }); expect([r.lost, r.step, r.goals]).toEqual(['', undefined, []]); expect(r.won).toBe(true); } }, 60000);
});

describe('what is said and shown', () => {
  const source = (ch) => ch.steps.map((s) => Object.values(s).map((v) => (typeof v === 'function' ? v.toString() : JSON.stringify(v, (_, q) => (typeof q === 'function' ? q.toString() : q)))).join(' ')).join(' ');
  const used = new Set(chapters.flatMap((ch) => [...ch.before, ...ch.after].flatMap((p) => p.say)));
  const text = chapters.map(source).join(' ') + chapters.map((c) => String(c.setup)).join(' ');
  it('has a line for everything, and uses every line', () => {
    for (const k of used) expect(LINES[k], k).toBeTruthy(); for (const ch of chapters) for (const s of ch.steps) for (const k of [...(s.say || []), ...(s.after || []), ...(s.nag ? [s.nag[0]] : [])]) { expect(LINES[k], k).toBeTruthy(); used.add(k); }
    const all = readdirSync('src/campaign/chapters').map((f) => readFileSync('src/campaign/chapters/' + f, 'utf8')).join('\n'), made = (k) => /^c(8_gate|9_radar)\d$/.test(k) || /^c3_(somerset|wiltshire|hampshire)$/.test(k); for (const k of Object.keys(LINES)) expect(used.has(k) || made(k) || all.includes(`'${k}'`), 'never said: ' + k).toBe(true);
    for (const [who, t] of Object.values(LINES)) { expect(WHO[who], who).toBeTruthy(); expect(t.length).toBeGreaterThan(1); }
  });
  it('speaks the same words to a finger and to a mouse', () => { for (const [k, [, t]] of Object.entries(LINES)) expect(/\b(tap|click|swipe|mouse|keyboard|screen edge)\b/i.test(t), k).toBe(false); });
  it('teaches something in every chapter, with a way to do it', () => { for (const ch of chapters) { expect(ch.teaches && ch.learned.length >= 4 && ch.before.length && ch.after.length, ch.id).toBeTruthy(); for (const s of ch.steps) { expect(s.show, ch.id + ' ' + s.id).toBeTypeOf('function'); for (const g of s.goals) expect(g.text, s.id).toBeTruthy(); } } });
  it('lets nobody build what does not exist', () => { for (const m of text.matchAll(/c\.may\(([^)]*)\)/g)) for (const [, id] of m[1].matchAll(/'([a-z_0-9]+)'/g)) expect(UNITS[id] || BUILDINGS[id] || TECHS[id] || ['charter', 'own', 'govern'].includes(id), id).toBeTruthy(); });
  it('has the ages in order, from the first to the last', () => { expect(chapters.map((c) => c.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]); expect(chapters[0].age).toBe(1); expect(chapters[9].age).toBe(8); for (let i = 1; i < 10; i++) expect(chapters[i].age).toBeGreaterThanOrEqual(chapters[i - 1].age); });
});
