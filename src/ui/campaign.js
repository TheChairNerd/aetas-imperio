// The campaign menu, the painted pages before and after a chapter, and what is remembered between them: how far the player is, and the last safe moment.
import { el, clear, press, icon } from './dom.js';
import { CAMPAIGNS, allChapters } from '../campaign/index.js';
import { WHO } from '../campaign/script.js';
import { createTeller, portrait } from './story.js';
import { at } from '../files.js';
import { me, save } from '../store.js';
import { press as squeeze, open as unsqueeze, unpack } from '../net/snap.js';
import { take, peek, runs, forget as letGo } from '../keep.js';

const KEY = 'hm-tale', RULES = typeof __RULES__ === 'undefined' ? 'dev' : __RULES__; export const pic = (name) => at(`tale/${name}.webp`);
const tale = () => me.tale || { done: {} }, note = (patch) => save({ tale: { ...tale(), ...patch } });
/** The beginning of the step one is in: { chapter, id, step, vars, setup, state }, for trying a part again. The very last moment is kept as well (src/keep.js). */
export const keeper = (chapter, setup) => async (q) => { try { const data = await squeeze(q.state); localStorage.setItem(KEY, JSON.stringify({ rules: RULES, chapter: chapter.id, id: chapter.steps[q.step]?.id, step: q.step, vars: q.vars, setup, data })); } catch { try { localStorage.removeItem(KEY); } catch { /* a private window */ } } };
const chapterOf = (id) => allChapters().find(({ chapter: c }) => c.id === id)?.chapter, /* a new version may have more steps, or others */ stepOf = (c, id, n) => { const i = c.steps.findIndex((s) => s.id === id); return i >= 0 ? i : id ? -1 : n; };
/** Where this part of the chapter began: { chapter, step, vars, setup, state }. */
export async function kept(chapter = null) { try { const j = JSON.parse(localStorage.getItem(KEY)), c = j && chapterOf(j.chapter); if (!c || !j.setup || (chapter && j.chapter !== chapter) || !(j.step > 0)) return null; const step = stepOf(c, j.id, j.step), text = await unsqueeze(j.data), old = j.rules !== RULES; if (step < 0 || (old && !runs(text, j.setup))) return null; return { chapter: j.chapter, step, vars: j.vars, setup: j.setup, state: unpack(text, j.setup, old) }; } catch { return null; } }
/** The very moment at which the player left, or else the beginning of that part. */
export async function latest() { const j = await take('tale'), c = j && chapterOf(j.chapter); if (c && j.tale) { const step = stepOf(c, j.tale.id, j.tale.step); if (step >= 0) return { ...j, step, vars: j.tale.vars, mid: j.tale.mid }; } return kept(); }
const forget = () => { letGo('tale'); try { localStorage.removeItem(KEY); } catch { /* nothing was kept */ } };
export const finished = (id) => { forget(); note({ done: { ...tale().done, [id]: true } }); }, choice = () => tale().line || 'ws', chose = (line) => note({ line });

// where the heart of every painting is, from the left
const HEART = { c1a: 0.36, c1b: 0.64, c1c: 0.60, c2a: 0.68, c2b: 0.38, c2c: 0.45, c3a: 0.47, c3b: 0.60, c3c: 0.58, c4a: 0.38, c4b: 0.24, c4c: 0.52, c5a: 0.42, c5b: 0.67, c5c: 0.48, c6a: 0.30, c6b: 0.35, c6c: 0.60, c6d: 0.52, c7a: 0.31, c7b: 0.25, c7c: 0.50, c7d: 0.33, c8a: 0.48, c8b: 0.36, c8c: 0.29, c8d: 0.31, c9a: 0.50, c9b: 0.38, c9c: 0.38, c10a: 0.74, c10b: 0.45, c10c: 0.50, c10d: 0.36 };
export function createCampaign({ root, menus, sound, back, begin }) {
  /** On a narrow screen only a part of a painting is seen: the part with the people in it. */
  const aim = (im, name) => { const w = innerWidth / innerHeight / (1536 / 856); im.style.objectPosition = `${w < 1 ? Math.max(0, Math.min(1, ((HEART[name] ?? 0.5) - w / 2) / (1 - w))) * 100 : 50}% 50%`; };
  /** Painted pages with somebody telling. pages: [{ pic, say: [line keys] }]. */
  function pages(list, done) {
    let i = -1, n = 0; const im = [el('img', { alt: '', draggable: false }), el('img', { alt: '', draggable: false })], who = el('b'), text = el('p'), face = el('div.faces'), dots = el('span.dots', list.map(() => el('i'))), next = el('button.long.gold', 'Go on', icon('right')), s = el('div.pages', ...im, el('div.shadow'), el('div.words', face, el('div', who, text)), el('div.turn', dots, press(el('button.long.slim', 'Skip'), () => end()), next)); let was = '';
    const teller = createTeller({ sound, show(l) { if (!l) { if (i >= 0 && !s.gone) turn(); return; } if (l.who !== was) { was = l.who; clear(face).append(portrait(l.who)); } who.textContent = WHO[l.who]; text.textContent = l.text; text.classList.remove('in'); void text.offsetWidth; text.classList.add('in'); } });
    const end = () => { if (s.gone) return; s.gone = true; clearInterval(clock); teller.stop(); s.classList.add('gone'); setTimeout(() => s.remove(), 700); done(); }, turn = () => { i++; if (i >= list.length) { end(); return; } [...dots.children].forEach((d, k) => d.classList.toggle('on', k <= i)); if (list[i].pic) { const a = im[n % 2], b = im[(n + 1) % 2]; n++; a.className = ''; a.onload = () => { a.className = 'on ' + (i % 2 ? 'left' : 'right'); b.className = b.className.replace('on', 'off'); }; a.onerror = () => { a.className = ''; }; aim(a, list[i].pic); a.src = pic(list[i].pic); } teller.say(list[i].say); };
    press(next, () => teller.skip()); press(s, () => teller.skip()); const clock = setInterval(() => teller.update(), 100), wait = performance.now(); root.append(s); const go = () => { if (s.gone) return; if (!sound?.storyReady || sound.storyReady() || performance.now() - wait > 2500) turn(); else setTimeout(go, 100); }; go(); return end;
  }

  async function menu(open = null) {
    const saved = await latest(), all = allChapters(), done = tale().done, up = all.find(({ chapter: c }) => !done[c.id]) || all[0]; let camp = CAMPAIGNS.find((c) => c.id === open) || CAMPAIGNS[0];
    const card = (c) => { const im = el('img', { alt: '', loading: 'lazy', draggable: false }); im.src = pic('ch-' + c.id); im.onerror = () => im.remove(); return press(el('button.chapter' + (done[c.id] ? '.done' : '') + (c === up.chapter ? '.next' : ''), { style: { touchAction: 'pan-y' } }, el('span.pic', im, done[c.id] ? el('i.seal', icon('ok')) : ''), el('span.what', el('small', `${c.n} · ${c.date}`), el('b', c.title), el('span', c.teaches || ''))), () => { sound?.ui('tap'); if (saved?.chapter === c.id) ask(c, saved); else begin(c); }); };
    const ask = (c, q) => menus.over(c.title, (shut) => el('div.col', { style: { width: 'min(400px, 80vw)' } }, el('p', { style: { margin: '0 0 4px' } }, `You were here before: step ${q.step + 1} of ${c.steps.length}.`), menus.long('Go on from there', () => { shut(); begin(c, q); }, '.gold', 'play'), menus.long('Begin the chapter again', () => { shut(); begin(c); }, '', 'again')));
    const learned = all.filter(({ chapter: c }) => done[c.id] && c.learned), book = () => menus.over('Asser’s notebook', (shut) => el('div.col', { style: { maxWidth: '640px' } }, learned.length ? learned.map(({ chapter: c }) => el('div', el('h3', c.title), c.learned.map((t) => el('p.tip', t)))) : el('p', { style: { margin: 0 } }, 'Asser writes down what you have learned after every chapter. So far the page is empty.'), menus.long('Done', shut, '.gold', 'ok')));
    const q = saved && all.find(({ chapter: c }) => c.id === saved.chapter)?.chapter, main = q ? menus.long(`Go on: ${q.title}`, () => begin(q, saved), '.gold', 'play') : menus.long(`${Object.keys(done).length ? 'Next' : 'Begin'}: ${up.chapter.title}`, () => begin(up.chapter), '.gold', 'play'), wide = el('img', { alt: '', draggable: false }); wide.src = pic(camp.pic); wide.onerror = () => wide.remove();
    menus.show(el('div.shade.camp', el('div.sheet.parch', el('div.cover', wide, menus.tongues(), el('div', el('h2', camp.name), el('p', camp.note), main)), el('div.chapters', camp.chapters.map(card)), el('div.row.begin', menus.long('Back', back, '', 'left'), menus.long('Asser’s notebook', book, '', 'book'))))); return camp;
  }

  /** After a chapter: what was learned, and on to the next. */
  function finish(chapter) {
    finished(chapter.id); const all = allChapters(), i = all.findIndex(({ chapter: c }) => c === chapter), next = all[i + 1]?.chapter, s = menus.over(next ? 'The chapter is told' : 'The chronicle is told', (shut) => el('div.col', { style: { maxWidth: '600px' } }, el('h3', 'Asser wrote down'), ...(chapter.learned || []).map((t) => el('p.tip', t)), next ? menus.long(`Next: ${next.title}`, () => { shut(); begin(next); }, '.gold', 'play') : '', menus.long('All chapters', () => { shut(); back.menu(); }, next ? '' : '.gold', 'book'))); return s;
  }
  /** "This is not how it went." */
  function fail(chapter, text, retry) { return menus.over('This is not how it went', (shut) => el('div.col', { style: { maxWidth: '480px' } }, el('p', { style: { margin: '0 0 4px', fontSize: '18px' } }, text), el('p', { style: { margin: '0 0 6px', opacity: 0.85 } }, 'Asser scratches the last page clean. Vellum is expensive.'), menus.long('Try that part again', () => { shut(); retry(); }, '.gold', 'again'), menus.long('Begin the chapter again', () => { shut(); begin(chapter); }, '', 'play'), menus.long('All chapters', () => { shut(); back.menu(); }, '', 'book'))); }
  return { menu, pages, finish, fail };
}
