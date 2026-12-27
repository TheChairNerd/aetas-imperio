// Hands buildings and things made of code (src/blocks) to Blender, for the street behind the title: node tools/art/epochblocks.mjs <wishes.json> <out folder>
// wishes = [{ name, key, a, l, r, p, v, team, bare, part }]; every one becomes <name>.blk: a line of JSON, then corners, normals, paints and panes of all its triangles.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { block, BLOCKS } from '../../src/blocks/index.js';
import { prop, isProp } from '../../src/blocks/props.js';
import { Painted } from '../../src/blocks/livery.js';
import { THINGS } from '../../src/blocks/dress.js';
import { dice } from '../../src/blocks/homes.js';
const [, , list, out] = process.argv; mkdirSync(out, { recursive: true }); let n = 0;
for (const q of JSON.parse(readFileSync(list, 'utf8'))) {
  let b; if (q.thing) { const k = new Painted(q.team || '#2f5fae'); k.late = q.a > 5; k.era = { a: q.a, r: q.r || 'eu', l: q.l || 'fm', p: 0, v: q.v || 0 }; THINGS[q.thing][1](k, dice(q.v || 1, 3, 7), k.era); b = k.done(); } else b = isProp(q.key) ? prop(q) : block(q.key, q, q.team || '#2f5fae');
  const parts = ['solid', 'clear'].filter((k) => b[k]?.tris), head = { tris: parts.map((k) => b[k].tris), fumes: b.fumes || [], green: b.green || [], w: BLOCKS[q.key]?.[0] || 1 }, bufs = [Buffer.from(JSON.stringify(head) + '\n')];
  for (const k of parts) for (const f of ['pos', 'nor', 'col', 'pan']) { const a = b[k][f]; bufs.push(Buffer.from(a.buffer, a.byteOffset, a.byteLength)); }
  writeFileSync(`${out}/${q.name}.blk`, Buffer.concat(bufs)); n++;
}
console.log(n, 'blocks');
