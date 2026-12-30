// The game speaks more than one language. All of it is written in English, and nothing else in the code knows about this file: whoever plays in Spanish has every text
// exchanged in the moment it appears on the page. The words are in src/words/. A text that is missing there stays English, and test/tongue.test.js finds it.
import { me, save } from '../store.js';

export const TONGUES = { en: 'English', es: 'Español' };
const WORDS = { es: async () => { const m = await import('../words/es.js'); for (const f of further.es || []) m.more((await f()).default); return m; } }, ATTRS = ['title', 'aria-label', 'placeholder', 'alt'], LETTERS = /\p{L}{2}/u;
/** Words that only one page of the game needs: further.es.push(() => import(…)), before the language is chosen. */ export const further = { es: [] };
let words = null, now = 'en', cache = new Map(), eyes = null; const told = new Set(); export const missing = new Set();
export const tongue = () => now;
/** What the address asks for (?lang=es), what the player chose, or else what their device speaks. */
export const wanted = () => { const q = typeof location !== 'undefined' && new URLSearchParams(location.search).get('lang'); return TONGUES[q] ? q : (TONGUES[me.tongue] ? me.tongue : typeof navigator !== 'undefined' && /^es\b/i.test(navigator.language || '') ? 'es' : 'en'); };

/**
 * The table of a language: lines `English|other`. {} on the English side stands for anything (a name, a number, another text of the table), {1} {2} … on the other side say
 * where it goes. The first line that fits counts. and: how a list ends.
 */
export function table(text, and = ', ') {
  const exact = new Map(), forms = []; for (const line of text.split('\n')) {
    if (!line.trim() || line.startsWith('##')) continue; const i = line.indexOf('|'); if (i < 0) throw new Error('No | in: ' + line); const a = line.slice(0, i), b = line.slice(i + 1);
    if (!a.includes('{}')) { if (!exact.has(a)) exact.set(a, b); continue; } forms.push([new RegExp('^' + a.split('{}').map((q) => q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('([^·]+?)') + '$'), b, a]);
  }
  forms.sort((p, q) => q[2].length - q[2].split('{}').length * 2 - (p[2].length - p[2].split('{}').length * 2));      // the more it says, the surer it is
  return { exact, forms, and };
}
/** One text without spaces around it. null: not in the table. */
function whole(t, W, miss) {
  const hit = W.exact.get(t); if (hit !== undefined) return hit;
  for (const [re, to] of W.forms) { const m = re.exec(t); if (m && !m.slice(1).some((q) => /[.!?] \p{Lu}/u.test(q))) return to.replace(/\{(\d)\}/g, (_, i) => part(m[i], W, miss)); }
  return null;
}
/** What stood in the place of {}: a text of the table, a list of them, or a name that stays as it is. */
function part(t, W, miss) { const o = whole(t, W, miss) ?? row(t, W); if (o == null && /\p{L} \p{Ll}+ \p{L}/u.test(t)) miss?.add(t); return o ?? t; }
function row(t, W) {
  const l = t.split(/(, | and )/), q = []; if (l.length < 2) return null; let i = 0;
  for (; i < l.length;) { let j = l.length, hit; for (; j > i; j -= 2) if ((hit = W.exact.get(l.slice(i, j).join(''))) !== undefined) break; if (hit === undefined) return null; q.push(hit); i = j + 1; }      // "bows and arrows" may be one thing of the list
  if (q.length < 2) return q[0]; return / and /.test(t) ? q.slice(0, -1).join(', ') + W.and(q.at(-1)) + q.at(-1) : q.join(', ');
}
/** Sentences one after another: as many at once as stand in the table together. */
function prose(l, W, miss) {
  const out = []; for (let i = 0; i < l.length;) { let j = l.length, hit; for (; j > i + 1; j--) { const [, a, t, b] = /^(\s*)([^]*?)(\s*)$/.exec(l.slice(i, j).join('')); hit = W.exact.get(t) ?? (t.endsWith('.') && W.exact.has(t.slice(0, -1)) ? W.exact.get(t.slice(0, -1)) + '.' : undefined); if (hit !== undefined) { out.push(a + hit + b); break; } } if (hit === undefined) { out.push(translate(l[i], W, miss)); j = i + 1; } i = j; }
  return out.join('');
}
export function translate(s, W, miss = null) {
  if (typeof s !== 'string' || !LETTERS.test(s)) return s; const own = W.exact.get(s); if (own !== undefined) return own; const [, a, t, b] = /^(\s*)([^]*?)(\s*)$/.exec(s), one = whole(t, W, miss); if (one != null) return a + one + b;
  if (/[^.!?:…][.:!]$/.test(t)) { const q = whole(t.slice(0, -1), W); if (q != null) return a + q + t.at(-1) + b; }      // the screen has put a full stop behind it
  for (const cut of [/[^·]+|·/g, /[^\n]+|\n/g]) { const l = t.match(cut); if (l && l.length > 1) return a + l.map((q) => translate(q, W, miss)).join('') + b; }
  const s1 = t.match(/[^]+?(?:[.!?:…](?= )|$)/g); if (s1 && s1.length > 1) return a + prose(s1, W, miss) + b;
  const l = row(t, W); if (l != null) return a + l + b; miss?.add(t); return s;
}
export function tr(s) { if (!words || typeof s !== 'string') return s; let q = cache.get(s); if (q === undefined) { if (cache.size > 6000) cache.clear(); cache.set(s, q = told.has(s) ? s : translate(s, words, missing)); if (q !== s) told.add(q); } return q; }

// ── the page ──
const was = new WeakMap(), wasOf = new WeakMap();      // what stood there in English
function text(n) { const q = was.get(n); if (q && q[1] === n.data) return; const v = n.data; let o = tr(v); if (o !== v && n.parentElement?.closest('[data-own]')) o = v; /* what somebody has written themselves, and code, stays as it is */ was.set(n, [v, o]); if (o !== v) n.data = o; }
function attr(e, k) { const v = e.getAttribute(k); if (!v) return; let l = wasOf.get(e); if (!l) wasOf.set(e, l = {}); if (l[k] && l[k][1] === v) return; let o = tr(v); if (o !== v && e.closest('[data-own]')) o = v; l[k] = [v, o]; if (o !== v) e.setAttribute(k, o); }
function all(root, f, g) { if (root.nodeType === 3) { f(root); return; } if (root.nodeType !== 1) return; const w = document.createTreeWalker(root, 5); for (let n = root; n; n = w.nextNode()) { if (n.nodeType === 3) f(n); else for (const k of ATTRS) if (n.hasAttribute(k)) g(n, k); } }
function watch(l) { for (const m of l) { if (m.type === 'childList') for (const n of m.addedNodes) all(n, text, attr); else if (m.type === 'characterData') text(m.target); else attr(m.target, m.attributeName); } }
const heard = new Set(); /** f() is called whenever another language has been chosen. */ export const onTongue = (f) => { heard.add(f); return () => heard.delete(f); };

/** Turns the whole page into this language, also what is already there. */
export async function speak(to, keep = false) {
  if (!TONGUES[to]) to = 'en'; if (keep) save({ tongue: to }); if (to === now) return; const next = WORDS[to] ? (await WORDS[to]()).default : null; eyes?.disconnect(); eyes = null;
  all(document.body, (n) => { const q = was.get(n); if (q && q[1] === n.data) n.data = q[0]; was.delete(n); }, (e, k) => { const q = wasOf.get(e)?.[k]; if (q && q[1] === e.getAttribute(k)) e.setAttribute(k, q[0]); }); cache.clear(); told.clear(); now = to; words = next; document.documentElement.lang = to;
  if (words) { all(document.body, text, attr); eyes = new MutationObserver(watch); eyes.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS }); } for (const f of heard) f(to);
}
