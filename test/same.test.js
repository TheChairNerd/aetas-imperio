import { it, expect } from 'vitest';
import fs from 'node:fs';
import { createSim, step, fingerprint } from '../src/sim/sim.js';

it('two devices with the same orders stay in the same match', () => {
  const o = { seed: 21, players: [{ realm: 'oyuun', ai: 'hard' }, { realm: 'tirrash', ai: 'hard' }] }, A = createSim(o), B = createSim(o);
  for (let i = 0; i < 6000; i++) { step(A); step(B); if (i % 200 === 0) expect(fingerprint(A), 'step ' + i).toBe(fingerprint(B)); }
}, 60000);
it('the simulation uses nothing that differs between browsers', () => {
  for (const f of fs.readdirSync('src/sim')) { const text = fs.readFileSync('src/sim/' + f, 'utf8').replace(/\/\/.*$/gm, ''); expect(text.match(/Math\.(random|sin|cos|tan|atan2?|exp|log|pow|hypot|cbrt)|Date\.|performance\.|from 'three/), f).toBeNull(); }
});
