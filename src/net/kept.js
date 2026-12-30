// What this device keeps of a match at a table with friends, so that whoever closes the page, or whose phone closes it for them, is back at once:
// every twenty seconds a picture of the match (net.js, link.mark), and, for the only player at a table that lives in their own browser, the very last moment too.
const RULES = typeof __RULES__ === 'undefined' ? 'dev' : __RULES__, HEAD = 'hm-table-match', NOW = 'hm-table-now', LAST = 'hm-table-last', LONG = 2 * 3600e3;
const shelf = () => { try { return localStorage; } catch { return null; } }, put = (k, v) => { try { shelf().setItem(k, JSON.stringify(v)); return true; } catch { return false; } }, get = (k) => { try { return JSON.parse(shelf()?.getItem(k) || 'null'); } catch { return null; } };
/** The table without its land, which may be large and is in the setup as well. */
const light = (view) => (view ? { ...view, land: view.land ? 1 : null } : null);

export function dropTable() { for (const k of [HEAD, NOW, LAST]) try { shelf()?.removeItem(k); } catch { /* nothing was kept */ } }
/** A match begins, or this device has come into it. */
export function openTable({ id, code, setup, seat }) { const was = get(HEAD); if (was?.id !== id) dropTable(); put(HEAD, { id, code, setup, seat, rules: RULES }); }
/** q: { id, turn, era, data, tail }, view: what the table looks like. last: a moment that only this device knows. */
export function keepTable(q, view, last = false) { if (get(HEAD)?.id === q.id && !put(last ? LAST : NOW, { ...q, view: light(view), at: Date.now() })) try { shelf()?.removeItem(last ? LAST : NOW); } catch { /* no room */ } }
/** What there is of the table with this code: { id, turn, era, data, tail, story }, or null. story: enough for keeping the table oneself, when nobody else is there any more. */
export function readTable(code) {
  const h = get(HEAD), q = get(NOW), l = get(LAST), ok = (v) => v?.id === h.id && v.data && v.view && Date.now() - v.at < LONG; if (!h || h.rules !== RULES || h.code !== code) return null; const now = ok(q) ? q : null, last = ok(l) ? l : null, best = last && (!now || last.turn >= now.turn) ? last : now; if (!best) return null;
  return { id: h.id, turn: now ? now.turn : -1, era: now?.era || 0, data: now?.data || null, tail: now?.tail || null, story: { view: { ...best.view, land: best.view.land ? h.setup.land : null }, match: { id: h.id, setup: h.setup, turn: best.turn, log: [], root: { turn: best.turn, data: best.data }, era: best.era || 0, still: null } } };
}
