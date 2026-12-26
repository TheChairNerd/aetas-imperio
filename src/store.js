// What this device remembers: the player's name and choices, and the lands they made.
const KEY = 'hearthmarch', read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, FIRST = ['Bram', 'Isolde', 'Corvin', 'Maren', 'Tilda', 'Osric', 'Wenna', 'Aldo', 'Ysolt', 'Garrick', 'Linnet', 'Roderic'];
const data = { name: FIRST[Math.floor(Math.random() * FIRST.length)], realm: 'aldermark', key: Math.random().toString(36).slice(2) + Date.now().toString(36), music: 0.6, sounds: 0.8, voices: 1, edges: true, mic: 'open', lands: [], draft: null, solo: null, ...read() };
export const me = data; export function save(patch = {}) { Object.assign(data, patch); try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* a private window: it is remembered until the page closes */ } }
save();
