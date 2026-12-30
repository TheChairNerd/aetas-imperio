// Where the game's files are. Every address carries a mark of what is in the file and its family, or in its folder (vite.config.js), so a new version never meets an old file.
const home = typeof __FILES__ === 'undefined' ? import.meta.env?.BASE_URL || './' : __FILES__, marks = typeof __MARKS__ === 'undefined' ? {} : __MARKS__;
export const at = (path) => { const i = path.lastIndexOf('/'), dir = path.slice(0, i).replace(/\/s$/, ''), m = marks[`${dir}/${path.slice(i + 1).split(/[-.]/)[0]}`] || marks[dir]; return home + path + (m ? '?v=' + m : ''); };
