// Where the game's files are. Every address carries a mark of its folder's contents (vite.config.js), so a new version never meets an old file.
const home = typeof __FILES__ === 'undefined' ? import.meta.env?.BASE_URL || './' : __FILES__, marks = typeof __MARKS__ === 'undefined' ? {} : __MARKS__;
export const at = (path) => { const m = marks[path.split('/')[0]]; return home + path + (m ? '?v=' + m : ''); };
