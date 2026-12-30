// Where browsers on the internet meet (server/meet.js), or '' when this version of the game was built without such a place.
const env = import.meta.env || {}, HERE = typeof location === 'undefined' ? null : location;
export const MEET = env.VITE_HM_MEET || (env.DEV && HERE?.protocol === 'http:' ? `ws://${HERE.hostname}:8795` : '');
