// Do the computer players know what a game type of somebody's own is about? (src/sim/drive.js, src/rules/trial.js)
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { createSim, step, addBuilding, soldier } from '../src/sim/sim.js';
import { read } from '../src/sim/own.js';
import { goalsOf } from '../src/sim/drive.js';
import { inspect, piece, verdict, check, passed, STEPS } from '../src/rules/trial.js';

const types = readdirSync('rules/types').map((f) => [f.replace('.json', ''), JSON.parse(readFileSync('rules/types/' + f, 'utf8'))]);
const goals = (d) => goalsOf(read({ name: 'x', ...d }).doc).map((g) => [g.do, g.of ?? g.place, g.n].filter((v) => v !== undefined).join(' ')).sort();
const run = (own, secs, more = {}) => { const S = createSim({ seed: 11, map: 'openmarch', own: { name: 'x', ...own }, players: [{ ai: 'hard' }, { ai: 'hard' }], ...more }); for (let i = 0; i < secs * 20 && !S.over; i++) step(S, []); return S; };
const count = (S, p, f) => S.ents.filter((e) => e.p === p && e.hp > 0 && f(e)).length, WIN = (c) => ({ usual: [], win: [{ if: [].concat(c) }] });

describe('goals nobody wrote down are worked out from the rules', () => {
  it('from what wins', () => {
    expect(goals(WIN({ what: 'goods', of: 'stone', n: 3000 }))).toEqual(['stock stone 3000']); expect(goals(WIN({ what: 'units', of: 'cavalry', n: 20 }))).toEqual(['train cavalry 20']); expect(goals(WIN({ what: 'buildings', of: 'tower', n: 6 }))).toEqual(['raise tower 6']); expect(goals(WIN({ what: 'kills', n: 50 }))).toEqual(['fight']); expect(goals(WIN({ what: 'razed', of: 'market', n: 2 }))).toEqual(['storm market']); expect(goals(WIN({ what: 'age', n: 5 }))).toEqual(['advance 5']); expect(goals(WIN({ what: 'relics', n: 3 }))).toEqual(['relics']); expect(goals(WIN({ any: [{ what: 'units', of: 'soldiers', who: 'foes', is: '=', n: 0 }, { what: 'age', n: 4 }] }))).toEqual(['advance 4', 'fight']); expect(goals({ usual: ['people'] })).toEqual(['fight']);
  });
  it('through counters, rules and buttons', () => {
    const places = [{ id: 'mill' }], counters = [{ id: 'c' }, { id: 'd' }], add = (more) => ({ do: 'add', counter: 'c', n: 1, ...more }), win = WIN({ what: 'counter', of: 'c', n: 10 }); expect(goals({ ...win, places, counters: [{ id: 'c', pace: 1, when: [{ what: 'holds', place: 'mill' }] }] })).toEqual(['hold mill']); expect(goals({ ...win, places, counters, rules: [{ on: 'every', secs: 1, do: [add({ n: { what: 'holds' } })] }] })).toEqual(['hold']); expect(goals({ ...win, counters, rules: [{ on: 'kill', do: [add()] }, { on: 'build', of: 'market', do: [add()] }, { on: 'lose', do: [add({ n: -1 })] }] })).toEqual(['fight', 'raise market 12']);
    expect(goals({ ...win, counters, rules: [{ on: 'every', secs: 5, if: [{ what: 'counter', of: 'd', n: 3 }], do: [add()] }, { on: 'relic', do: [{ do: 'add', counter: 'd', n: 1 }] }] })).toEqual(['relics']); expect(goals({ ...win, counters, rules: [{ on: 'every', secs: 5, if: [{ what: 'counter', of: 'c', n: 3 }], do: [add()] }] })).toEqual([]); expect(goals({ ...win, counters, screen: { buttons: [{ id: 'go', do: [add()] }] } })).toEqual(['press go']); expect(goals({ usual: ['halls'], lose: [{ if: [{ what: 'units', of: 'friar', is: '=', n: 0 }] }] })).toContain('train friar 2');
  });
  it('and what the author wrote comes first', () => { expect(goals({ ...WIN({ what: 'kills', n: 5 }), ai: { goals: [{ do: 'guard' }] } })).toEqual(['guard']); });
});

describe('they really go for them', () => {
  it.each([
    ['hold', { places: [{ id: 'p', at: 'middle' }], ...WIN({ what: 'time', n: 9e3 }), ai: { goals: [{ do: 'hold', place: 'p' }] } }, 420, (S) => S.own.held[0][0] !== -1],
    ['train', { start: { goods: [900, 900, 300, 900], age: 2 }, ...WIN({ what: 'units', of: 'cavalry', n: 12 }) }, 900, (S) => !!S.over || Math.max(...[0, 1].map((p) => count(S, p, (e) => ['rider', 'heavy', 'mount'].includes(e.cls)))) > 6],
    ['raise', { start: { goods: [900, 2500, 1500, 300], age: 2 }, ...WIN({ what: 'buildings', of: 'tower', n: 5 }) }, 700, (S) => !!S.over],
    ['stock', { ...WIN({ what: 'goods', of: 'wood', n: 2500 }) }, 1500, (S) => !!S.over],
    ['study', { start: { goods: [2000, 2000, 900, 900], age: 2 }, ...WIN({ what: 'tech', of: 'Needle Points' }) }, 900, (S) => !!S.over],
    ['advance', { start: { goods: [2500, 2500, 900, 900] }, ...WIN({ what: 'age', n: 3 }) }, 900, (S) => !!S.over],
    ['press', { start: { goods: [0, 0, 0, 500] }, usual: ['halls'], screen: { buttons: [{ id: 'b', cost: { gold: 100 }, wait: 20, do: [{ do: 'units', of: 'hewer', n: 2 }] }] } }, 120, (S) => S.own.press.every((q) => q.b?.n > 1)],
    ['aim', { start: { goods: [0, 0, 0, 500] }, usual: ['halls'], screen: { buttons: [{ id: 'b', at: 'land', times: 1, do: [{ do: 'strike', kind: 'thermo', at: 'here' }] }] } }, 60, (S) => S.own.press.every((q) => q.b?.n === 1) && S.ents.some((e) => e.type === 'hall' && e.hp < 1500)],
    ['guard', { start: { goods: [900, 900, 900, 900] }, usual: ['halls'], ai: { goals: [{ do: 'guard' }] } }, 700, (S) => [0, 1].every((p) => S.ents.filter((e) => e.p === p && soldier(e) && e.type !== 'outrider').every((e) => Math.hypot(e.x - S.starts[p].x, e.y - S.starts[p].y) < 26))],
    ['storm', { start: { goods: [3000, 3000, 900, 900], age: 2 }, ...WIN({ what: 'razed', of: 'market', n: 1 }), usual: ['halls'] }, 1500, (S) => !!S.over],
  ])('%s', (_, own, secs, ok) => { expect(ok(run(own, secs))).toBe(true); }, 20000);
  it('a company without a home fights as well', () => { const S = run({ start: { hall: false, folk: 0, units: [{ of: 'warden', n: 12 }] }, usual: ['people'] }, 600); expect(S.over?.how).toBe('last'); });
});

describe('the automatic check', () => {
  const bad = (d) => inspect({ name: { en: 'x', es: 'y' }, ...d }).list.filter((e) => e.ok === 'bad').map((e) => e.text), warn = (d) => inspect({ name: { en: 'x', es: 'y' }, ...d }).list.filter((e) => e.ok === 'warn').map((e) => e.text);
  it('finds what can never work', () => {
    expect(bad({ usual: [] })[0]).toMatch(/Nobody can ever win/); expect(bad({ counters: [{ id: 'c', name: 'Gems' }], ...WIN({ what: 'counter', of: 'c', n: 5 }) })[0]).toMatch(/Gems/); expect(bad({ counters: [{ id: 'c', pace: 1, most: 4 }], ...WIN({ what: 'counter', of: 'c', n: 5 }) })[0]).toMatch(/at most 4/); expect(bad({ bans: ['cavalry'], ...WIN({ what: 'units', of: 'ironrider', n: 5 }) })[0]).toMatch(/banned/); expect(bad({ start: { last: 3 }, ...WIN({ what: 'age', n: 5 }) })[0]).toMatch(/age/); expect(bad({ start: { hall: false, folk: 0 } })[0]).toMatch(/Nobody has anything/); expect(bad({ usual: ['halls'] })).toEqual([]); expect(bad({ bans: ['cavalry'], rules: [{ on: 'at', secs: 60, do: [{ do: 'allow', of: 'cavalry' }] }], ...WIN({ what: 'units', of: 'ironrider', n: 5 }) })).toEqual([]);
  });
  it('and says what is odd', () => { expect(warn({ places: [{ id: 'p' }] })[0]).toMatch(/means nothing/); expect(warn({ counters: [{ id: 'c', show: 'hide' }] }).join()).toMatch(/neither seen nor used/); expect(warn({ start: { together: true }, usual: ['wonder'] })[0]).toMatch(/one side/); expect(warn({ note: 'only English' })[0]).toMatch(/one language/); });
  it('stops before the matches when something is wrong, and tells of a fault in the engine', () => { const r = check({ name: 'x', usual: [] }); expect([r.ok, r.plays.length]).toEqual([false, 0]); expect(passed(verdict(read({ name: 'x' }).doc, { twin: true, plays: [], error: 'boom' }))).toBe(false); expect(piece({ v: 1, name: 'x', rules: [{ on: 'never' }] }, 0).error).toMatch(/rules/); });
  it.each(types.filter(([f]) => ['last-company', 'headhunters'].includes(f)))('%s passes one match of it', (f, t) => { const r = check(t, { few: 1, minutes: 30 }); expect(r.list.filter((e) => e.ok === 'bad')).toEqual([]); expect(new Set(r.list.map((e) => e.step)).size).toBe(STEPS.length); expect(r.plays[0].over).toBeTruthy(); }, 30000);
  it.each(types)('%s says nothing odd without being played', (f, t) => { expect(inspect(t).list.filter((e) => e.ok !== 'good')).toEqual([]); });
});
