// Plays computer against computer and prints how it went, with the time a step takes.
//   node tools/match.mjs [seed] [players] [minutes] [level]
import { createSim, step } from '../src/sim/sim.js';
import { REALMS, TPS, RES } from '../src/sim/data.js';
const [seed = 1, n = 2, minutes = 30, level = 'normal'] = process.argv.slice(2), ids = Object.keys(REALMS);
const S = createSim({ seed: +seed, players: Array.from({ length: +n }, (_, i) => ({ realm: ids[(+seed * 5 + i * 7) % 12], ai: level })) }), t0 = performance.now(); let worst = 0, slow = 0;
const say = () => console.log(`${(S.tick / TPS / 60).toFixed(0).padStart(3)} min  ` + S.players.map((p) => `${p.realm} C${p.charter} folk ${p.folk} troops ${S.ents.filter((e) => e.p === p.id && e.unit && e.cls !== 'folk').length} houses ${S.ents.filter((e) => e.p === p.id && !e.unit).length} [${p.res.map(Math.round)}] k${p.tally.killed}`).join('  |  '));
while (!S.over && S.tick < minutes * 60 * TPS) { const t = performance.now(); step(S); const d = performance.now() - t; worst = Math.max(worst, d); if (d > 12) slow++; if (S.tick % (4 * 60 * TPS) === 0) say(); }
say(); console.log(S.over ? `won by team ${S.over.team} (${S.players.find((p) => p.team === S.over.team)?.realm}) by ${S.over.how} after ${(S.tick / TPS / 60).toFixed(1)} min` : 'no winner', `| step ${((performance.now() - t0) / S.tick).toFixed(2)} ms average, ${worst.toFixed(0)} ms worst, ${slow} over 12 ms`);
