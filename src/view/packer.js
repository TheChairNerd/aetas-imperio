// The helper beside the game: puts pictures together (sheets.js) and packs them (squeeze.js). It says when it is ready, so that nothing is lost where helpers do not start.
import { squeeze } from './squeeze.js';
import { cook } from './sheets.js';
onmessage = async ({ data: { id, order, job } }) => {
  try { if (order) { const list = await cook(order); postMessage({ id, out: list }, [...new Set(list.flatMap((q) => q.parts.map((p) => p.buffer)))]); } else { const mips = squeeze(job); postMessage({ id, out: mips }, mips.map((m) => m.data.buffer)); } } catch (e) { postMessage({ id, error: String(e?.message || e), job }, job ? [job.px.buffer] : []); }
};
postMessage({ ready: true });
