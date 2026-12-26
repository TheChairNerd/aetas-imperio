// Builds block models beside the game, one after the other.
import { make, goods } from './make.js';
self.onmessage = ({ data: { n, q } }) => { try { const m = make(q); self.postMessage({ n, m }, goods(m)); } catch (e) { self.postMessage({ n, wrong: String(e?.stack || e) }); } };
