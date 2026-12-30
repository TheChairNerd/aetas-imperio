// Writes what is said in every chapter of the campaign to a file for tale.py:  node tools/audio/lines.mjs <out.json> [es]
import { writeFileSync, readFileSync } from 'node:fs';
import { LINES } from '../../src/campaign/script.js';
import { CAMPAIGNS } from '../../src/campaign/index.js';
import { SPOKEN } from '../../src/words/es-tale.js';
const at = (id) => readFileSync(new URL(`../../src/campaign/chapters/${id}.js`, import.meta.url), 'utf8'), out = {};
for (const c of CAMPAIGNS) for (const ch of c.chapters) { const own = `c${ch.n}_`, others = new Set([...at(ch.id).matchAll(/'(c\d+_\w+)'/g)].map((m) => m[1]).filter((k) => LINES[k] && !k.startsWith(own))); out[ch.id] = Object.keys(LINES).filter((k) => k.startsWith(own) || others.has(k)); }
const told = new Set(Object.values(out).flat()), lost = Object.keys(LINES).filter((k) => !told.has(k)); if (lost.length) throw new Error('Told nowhere: ' + lost.join(' '));
const es = process.argv[3] === 'es', mute = es ? Object.keys(LINES).filter((k) => !SPOKEN[k]) : []; if (mute.length) throw new Error('Not in Spanish: ' + mute.join(' '));
writeFileSync(process.argv[2], JSON.stringify({ tongue: es ? 'es' : 'en', chapters: out, lines: es ? Object.fromEntries(Object.entries(LINES).map(([k, [who]]) => [k, [who, SPOKEN[k]]])) : LINES }, null, 1)); console.log(Object.entries(out).map(([k, l]) => k + ' ' + l.length).join(', '));
