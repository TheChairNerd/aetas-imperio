// A whole game type as a short text, so that a link can carry it. The part of an address after # is never sent anywhere: only whoever opens the link sees it.
const flow = async (bytes, by) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(by)).arrayBuffer()), MOST = 400000;
const say = (b) => { let s = ''; for (let i = 0; i < b.length; i += 4096) s += String.fromCharCode(...b.subarray(i, i + 4096)); return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, ''); };
const hear = (t) => Uint8Array.from(atob(t.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
/** z: squeezed, j: as it is, for browsers that cannot squeeze. */
export async function pack(doc) { const b = new TextEncoder().encode(JSON.stringify(doc)); return typeof CompressionStream === 'function' ? 'z' + say(await flow(b, new CompressionStream('deflate-raw'))) : 'j' + say(b); }
/** The document again, or null when the text is broken. What it holds is read by read() in src/sim/own.js like any other. */
export async function unpack(text) {
  try {
    const t = String(text).trim(); if (!/^[zj][\w-]+$/.test(t) || t.length > MOST) return null; let b = hear(t.slice(1));
    if (t[0] === 'z') { const r = new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), l = []; let n = 0; for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > MOST) { r.cancel(); return null; } l.push(value); } b = new Uint8Array(n); let i = 0; for (const q of l) { b.set(q, i); i += q.length; } } /* a small text could unpack into a huge one */
    const doc = JSON.parse(new TextDecoder().decode(b)); return doc && typeof doc === 'object' && !Array.isArray(doc) ? doc : null;
  } catch { return null; }
}
