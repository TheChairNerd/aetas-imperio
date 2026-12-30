// What the sound does may never end a match: every season of every land has its birds.
import { describe, it, expect } from 'vitest';
import { birdsOf } from '../src/audio/sound.js';

describe('the birds', () => {
  it('sing in every season, also where no winter comes', () => { for (const winter of ['full', 'gentle', 'none', null, undefined]) for (let s = 0; s < 4; s++) expect(birdsOf(s, winter).length, `${s} ${winter}`).toBeGreaterThan(1); });
  it('leave the winter to crow and owl, but not where there is none', () => { expect(birdsOf(3, 'full')).toEqual(['crow', 'owl']); expect(birdsOf(3, 'none')).not.toContain('owl'); });
});
