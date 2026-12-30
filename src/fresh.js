// A new version of the game while somebody has the old one open. The page asks now and then which version is online (version.json, written by vite.config.js) and loads the
// new one by itself: every open page has to, only a match that is still being played goes on to its end. `free` says what to come back to.
export const BUILD = typeof __BUILD__ === 'string' ? __BUILD__ : '', LAWS = typeof __RULES__ === 'string' ? __RULES__ : '';
const KEY = 'hm-fresh', WENT = 'hm-went', AGAIN = 5 * 60000 /* the new page was not there yet: do not try the same version again and again */, GOOD = 3 * 60000;
const shelf = () => { try { return sessionStorage; } catch { return null; } };
const online = async () => { const r = await fetch('./version.json?' + Date.now().toString(36), { cache: 'no-store' }); return r.ok ? r.json() : null; };

/**
 * free({ waited, same }): null while it has to wait, otherwise what to come back to: { page, … }. waited: how long the new version has been known, in ms; same: it plays by the same rules. note(v): a new version is there, but it has to wait. leave(): the page is about to load again.
 * Answers with { look(): ask now, go(back): load the new version if there is one, true when it does, waits: is there one?, taken(): what to come back to after the change }.
 */
export function createFresh({ build = BUILD, rules = LAWS, every = 120000, get = online, store = shelf(), reload = () => location.reload(), free = () => null, note = () => {}, leave = () => {}, now = Date.now, pause = 900 } = {}) {
  let ready = '', since = 0, same = false, asked = -1e9, told = '', going = false, timer = 0, pulse = 0, later = 0; const read = (k) => { try { return JSON.parse(store?.getItem(k) || 'null'); } catch { return null; } }, write = (k, v) => { try { store?.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
  /** Has this page just come from a change that did not bring this version? */
  const stale = () => { const w = read(WENT); return !!w && w.to === ready && now() - w.at < AGAIN; };
  /** Asks which version is online; when it has just been asked, a little later. */
  async function look() { if (!build || going) return ready; const soon = asked + 3000 - now(); if (soon > 0) { later ||= setTimeout(() => { later = 0; look(); }, soon + 50); return ready; } asked = now(); try { const j = await get(); if (typeof j?.v === 'string' && /^[\w.-]{4,40}$/.test(j.v)) { const v = j.v === build ? '' : j.v; if (v !== ready) since = now(); ready = v; same = !!rules && j.rules === rules; if (ready) beat(); } } catch { /* no connection: later */ } return ready; }
  function go(back = {}) {
    if (!ready || going || stale()) return false; going = true; write(WENT, { to: ready, at: now() }); if (!write(KEY, { at: now(), back })) write(KEY, { at: now(), back: { ...back, story: null } }); leave(); clearInterval(timer); clearInterval(pulse); clearTimeout(later); setTimeout(reload, pause); return true;
  }
  function beat() { if (!ready || going || stale()) return; const back = free({ waited: now() - since, same }); if (back) go(back); else if (told !== ready) { told = ready; note(ready); } }
  function taken() { const k = read(KEY); try { store?.removeItem(KEY); } catch { /* nothing there */ } return k && now() - k.at < GOOD ? k.back : null; }
  function start() { if (!build || timer) return; timer = setInterval(look, every); pulse = setInterval(beat, 1000); const wake = () => { if (typeof document === 'undefined' || !document.hidden) look(); }; if (typeof addEventListener === 'function') { addEventListener('online', wake); addEventListener('focus', wake); document.addEventListener('visibilitychange', wake); } setTimeout(look, 15000); }
  /** Loads the page again for another reason than a new version, and comes back. */
  function again(back) { if (going) return; going = true; if (!write(KEY, { at: now(), back })) write(KEY, { at: now(), back: { page: back.page } }); clearInterval(timer); clearInterval(pulse); clearTimeout(later); setTimeout(reload, 60); }
  return { look, go, again, beat, taken, start, stop() { clearInterval(timer); clearInterval(pulse); clearTimeout(later); timer = pulse = later = 0; }, get waits() { return !!ready && !stale(); }, get going() { return going; } };
}
