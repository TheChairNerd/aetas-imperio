// The campaign, second half: from 1741 to 2878, the three governments of the last chapter, and what happens when somebody does press the button.
import { describe, it, expect } from 'vitest';
import { play } from './tale.js';
import { CAMPAIGNS } from '../src/campaign/index.js';
import { createSim } from '../src/sim/sim.js';

const chapters = CAMPAIGNS[0].chapters, won = (ch, o = {}) => { const r = play(ch, { minutes: 45, ...o }); expect([r.lost, r.step, r.goals]).toEqual(['', undefined, []]); expect(r.won).toBe(true); return r; };
describe('the chapters from 1741 to 2878', () => {
  for (const ch of chapters.slice(5)) it(`${ch.n} · ${ch.title}`, () => { won(ch); won(ch, { reload: true }); }, 60000);
  for (const line of ['fm', 'co']) it('the last one with the government ' + line, () => { const ch = chapters[9], r = won(ch, { setup: ch.setup({ line, name: 'Tester' }) }); expect(r.heard.has(line === 'fm' ? 'c10_fly' : 'c10_hide')).toBe(true); expect(r.heard.has('c10_kept')).toBe(true); }, 60000);
  it('keeps the government that was chosen in 1918', () => { expect(['fm', 'ws', 'co']).toContain(won(chapters[7]).D.c.v.line); }, 60000);
  it('goes back to the first age when the missile is launched, and is lost', () => {
    const nine = chapters[8], steps = nine.steps.map((s) => (s.id === 'wait' ? { ...s, show: (c) => { const b = c.tagged('silo')[0]; if (b?.armed && !c.v.dark) c.order({ k: 'launch', ids: [b.id], x: 105, y: 34 }); } } : s));
    const r = play({ ...nine, steps }, { minutes: 20 }); expect(r.won).toBe(false); expect(r.lost).toMatch(/first age/); expect(r.S.players[0].charter).toBe(1); expect(r.heard.has('c9_dark') && r.heard.has('c9_ash')).toBe(true);
  }, 60000);
  it('listens to the storyteller only in a tale', () => { const S = createSim({ seed: 3, players: [{ name: 'a' }, { name: 'b' }] }); expect(S.tale).toBe(null); });
});
