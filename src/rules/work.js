// One helper of the workshop page: plays trial matches beside the page, so that it never stutters. Several of them work at the same time.
import { piece } from './trial.js';
import { createSim } from '../sim/sim.js';
import { tryout } from './tryout.js';
/** The land of a type for a small picture: how wide it is, where everybody begins, and where the places have come to lie. */
function land(doc, seats = 4, map = 'openmarch', seed = 11) { const S = createSim({ seed, map, own: doc, players: Array.from({ length: seats }, () => ({ ai: null })) }); return { N: S.N, seed, map, starts: S.starts.map((s) => ({ x: s.x, y: s.y })), spots: S.rule.spots }; }
const live = tryout((m) => postMessage(m)); onmessage = ({ data }) => { if (data.live) { live.hear(data); return; } const { id, doc, what, minutes, seats, map, seed } = data; let last = 0; try { postMessage({ id, done: what === 'land' ? land(doc, seats, map, seed) : piece(doc, what, minutes, (share) => { if (share - last > 0.01) postMessage({ id, share: (last = share) }); }) }); } catch (e) { postMessage({ id, done: { error: String(e?.message || e).slice(0, 160) } }); } };
