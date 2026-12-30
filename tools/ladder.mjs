// Lets computer players of two kinds play against each other, and tells who wins and what a match with them is like.
//   node tools/ladder.mjs normal hard [matches=24] [minutes=45]        levels, or level:temper, like  normal:raider normal:commander
import { Worker, isMainThread, parentPort } from 'node:worker_threads'; import os from 'node:os';
import { createSim, step } from '../src/sim/sim.js'; import { REALMS, TPS } from '../src/sim/data.js'; import { gap, soldier, score } from '../src/sim/sim.js';
import { LEVELS, TEMPERS } from '../src/sim/temper.js';
/* for trying something out:  LEVELS='{"hard":{"halls":2}}' node tools/ladder.mjs … */ for (const [T, t] of [[LEVELS, 'LEVELS'], [TEMPERS, 'TEMPERS']]) for (const [k, v] of Object.entries(JSON.parse(process.env[t] || '{}'))) T[k] = { ...T[k], ...v };
const ids = Object.keys(REALMS), maps = ['openmarch', 'twinbanks', 'highmoor', 'goldhill', 'deepwood', 'meres'], MIN = 60 * TPS;
if (!isMainThread) parentPort.on('message', (j) => {
  try {
    const S = createSim({ seed: j.seed, map: j.map, players: j.sides.map((s, i) => { const [ai, temper] = s.split(':'); return { realm: j.realms[i], ai, temper }; }) }), out = { first: [0, 0], raids: [0, 0], ages: [[], []], army: [[], []], folk: [[], []] }; let last = [-9e9, -9e9];
    while (!S.over && S.tick < j.minutes * MIN) {
      step(S); if (S.tick % 40 === 0) for (const p of [0, 1]) { const homes = S.ents.filter((e) => !e.unit && e.p === 1 - p && e.type === 'hall'); if (S.ents.some((e) => e.unit && e.p === p && !e.sea && soldier(e) && e.type !== 'outrider' && homes.some((h) => gap(e, h) < 14))) { if (S.tick - last[p] > MIN) { out.raids[p]++; out.first[p] ||= S.tick / MIN; } last[p] = S.tick; } }
      if (S.tick % (5 * MIN) === 0) for (const p of [0, 1]) { out.ages[p].push(S.players[p].charter); out.army[p].push(S.ents.filter((e) => e.unit && e.p === p && soldier(e)).length); out.folk[p].push(S.players[p].folk); }
    }
    parentPort.postMessage({ ...j, ...out, score: S.players.map((p) => score(S, p.id)), killed: S.players.map((p) => p.tally.killed), lost: S.players.map((p) => p.tally.lost), min: S.tick / MIN, how: S.over?.how || 'open', win: S.over ? S.players.findIndex((p) => p.team === S.over.team) : -1 });
  } catch (e) { parentPort.postMessage({ error: e.stack }); }
}); else {
  const [a = 'normal', b = 'hard', n = 24, minutes = 45] = process.argv.slice(2), jobs = Array.from({ length: +n }, (_, i) => ({ seed: 100 + (i >> 1), map: maps[(i >> 1) % maps.length], flip: i & 1, sides: i & 1 ? [b, a] : [a, b], realms: i & 1 ? [ids[(i * 5 + 3) % 12], ids[((i >> 1) * 7) % 12]] : [ids[((i >> 1) * 7) % 12], ids[((i + 1) * 5 + 3) % 12]], minutes: +minutes })), out = [];
  await Promise.all(Array.from({ length: Math.min(+n, +process.env.HANDS || Math.max(2, os.cpus().length >> 1)) }, () => new Promise((done) => { const w = new Worker(new URL(import.meta.url)), next = () => { const j = jobs.shift(); if (j) w.postMessage(j); else w.terminate().then(done); }; w.on('message', (r) => { if (r.error) console.log(r.error); else out.push(r); next(); }); w.on('error', (e) => { console.log(String(e)); done(); }); next(); })));
  const mid = (l) => { const s = l.filter((v) => v).sort((x, y) => x - y); return s.length ? s[s.length >> 1].toFixed(1) : '-'; }, avg = (l) => (l.length ? (l.reduce((x, y) => x + y, 0) / l.length).toFixed(1) : '-'), of = (k, side) => out.map((r) => r[k][side ^ r.flip]), row = (k, side) => [0, 1, 2, 3, 4, 5].map((i) => avg(of(k, side).map((l) => l[i]).filter((v) => v !== undefined))).join(' ');
  const wins = [0, 1].map((s) => out.filter((r) => r.win >= 0 && (r.win ^ r.flip) === s).length); const lead = [0, 1].map((s) => out.filter((r) => (r.win >= 0 ? r.win : +(r.score[1] > r.score[0])) === (s ^ r.flip)).length); /* open ones go to whoever is ahead */ console.log(`${a} ${wins[0]} : ${wins[1]} ${b}   with the open ones ${lead[0]} : ${lead[1]}   open ${out.filter((r) => r.win < 0).length}   half over by ${mid(out.filter((r) => r.win >= 0).map((r) => r.min))} min   ${JSON.stringify(out.reduce((o, r) => ({ ...o, [r.how]: (o[r.how] || 0) + 1 }), {}))}`);
  for (const [s, k] of [a, b].entries()) console.log('  ' + k.padEnd(18), 'first at the door', mid(of('first', s)), 'min, visits', avg(of('raids', s)), '| killed', avg(of('killed', s)), 'lost', avg(of('lost', s)), '| every 5 min: age', row('ages', s), '| army', row('army', s), '| folk', row('folk', s));
}
