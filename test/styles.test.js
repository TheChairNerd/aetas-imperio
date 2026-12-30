import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

describe('the style sheets', () => {
  const all = fs.readdirSync('src/ui').filter((f) => f.endsWith('.css')).map((f) => [f, fs.readFileSync('src/ui/' + f, 'utf8')]);
  it('there are some', () => expect(all.length).toBeGreaterThan(1));
  // The build shortens "border-image: none" to nothing at all, and the frame stays on: on phones every button of the bars had one.
  it.each(all)('%s takes a frame off in a way the build understands', (f, s) => expect(s).not.toMatch(/border-image:\s*none/));
  it.each(all)('%s closes every bracket it opens', (f, s) => { const t = s.replace(/\/\*[^]*?\*\//g, ''); expect((t.match(/{/g) || []).length).toBe((t.match(/}/g) || []).length); });
});
