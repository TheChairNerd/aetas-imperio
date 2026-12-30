// The manual for people and for AIs. All tables in it are made from the tables the engine itself reads with (src/sim/own.js), so it can never say anything the game does not know.
// rules/MANUAL.md is this text, written by `node rules/manual.mjs`; the workshop page and the MCP server (rules/mcp.mjs) use it directly.
import { GOODS, SEASONS, LIMITS, GROUPS, WHO, MEASURES, SIGNS, FORS, TRIGGERS, KEYS, TRADES, SPOTS, ACTIONS, USUAL, LOOKS, AIMS } from '../sim/own.js';
import { UNITS, BUILDINGS, TECHS, CHARTERS } from '../sim/data.js';
import { ICONS } from '../ui/dom.js';
import { LIB, BLOCKS, HAPPENS, HOOKS, STATE } from '../sim/library.js';
import { BASIC, SPACE } from '../sim/nodes.js';
import { MOST } from '../sim/script.js';
import three from '../../rules/types/three-hills.json' with { type: 'json' };
import night from '../../rules/types/long-night.json' with { type: 'json' };

const row = (...c) => `| ${c.map((x) => String(x ?? '').replace(/\|/g, '/').replace(/\n/g, ' ')).join(' | ')} |`, table = (head, rows) => [row(...head), row(...head.map(() => '---')), ...rows.map((r) => row(...r))].join('\n'), code = (s) => '`' + s + '`', codes = (l) => l.map(code).join(', ');
const TAKES = { good: 'food, wood, stone, gold or all', units: 'units: an id, a group, or a list of them', houses: 'buildings: an id, a group, or a list', things: 'units or buildings: id, group or list', techs: 'studies: an id or a list', any: 'anything: units, buildings, studies, groups', unit: 'one unit id, or `unique`', house: 'one building id', boost: '`"economy"`, or units and buildings', counter: 'the id of a counter', place: 'the id of a place', season: SEASONS.join(', '), who: 'who, see 6', secs: `seconds, 1 to ${LIMITS.secs}`, number: 'a number', n: 'a number, or a measure (5)', text: 'a text, at most 160 letters', flag: 'true or false', mood: '`good` or `bad`', kind: '`thermo` or `nuke`', at: 'where, see 6', key: 'see 9', button: 'the id of a button' };
const takes = (k) => (k.endsWith('?') ? `${TAKES[k.slice(0, -1)]} (may be missing)` : TAKES[k]), pay = (c) => GOODS.map((g, i) => (c?.[i] ? `${c[i]} ${g}` : '')).filter(Boolean).join(', '), parts = (d, not = ['say', 'rival', 'match', 'how', 'side', 'credit']) => Object.entries(d).filter(([k]) => !not.includes(k)).map(([k, v]) => `${code(k)}: ${takes(v)}`).join('; ');

/** The tables of ids. what: units, buildings, studies, groups or all. */
export function ids(what = 'all') {
  const age = (d) => d.charter || 1, by = (T, f = () => true) => Object.entries(T).filter(([k, d]) => f(d, k)).sort((a, b) => age(a[1]) - age(b[1])), out = [], one = (k) => what === 'all' || what === k;
  if (one('groups')) out.push('### Groups', table(['Id', 'What belongs to it'], Object.entries(GROUPS).map(([k, [t]]) => [code(k), t])));
  if (one('units')) out.push('### Units', table(['Id', 'Name', 'From age', 'Price', 'Health', 'Attack', 'Range'], by(UNITS, (d) => !d.hero && !d.ownOf).map(([k, d]) => [code(k), d.name, age(d), pay(d.cost), d.hp, d.atk || '', d.range || ''])), 'The special unit of each people is `unique`: every player gets their own.', `Heroes: ${by(UNITS, (d) => d.hero).map(([k, d]) => `${code(k)} ${d.name}`).join(', ')}.`);
  if (one('buildings')) out.push('### Buildings', table(['Id', 'Name', 'From age', 'Price', 'Health'], by(BUILDINGS, (d) => !d.track).map(([k, d]) => [code(k), d.name, age(d), pay(d.cost), d.hp]))); if (one('studies')) out.push('### Studies', table(['Id', 'Name', 'From age', 'What it does'], by(TECHS).map(([k, d]) => [code(k), d.name, age(d), d.note || '']))); return out.join('\n\n');
}
// ── programs ────────────────────────────────────────────────────────────────────────────────────
/** What the functions of a program take and give, in words. */
const TYPES = { player: 'a player, such as `me`', anyone: 'a player, or -1: the open market', who: `a player, a list of players, or a word of 6 like \`"enemies"\``, number: 'a number', secs: `seconds, 1 to ${LIMITS.secs}`, yesno: '`true` or `false`', text: 'a text, or `words("…", "…")`', value: 'anything', list: 'a list', f: 'what is done with each one: `one => one * 2`', one: 'one unit or building, as `unitsOf()` gives it', 'units#': 'a list of units, or one', unit: 'one unit id', units: 'a unit id, a group, or a list of them', house: 'one building id', houses: 'a building id, a group, or a list', things: 'units or buildings: id, group or list', tech: 'one study', techs: 'a study, or a list', any: 'units, buildings, studies, groups', good: '`"food"`, `"wood"`, `"stone"` or `"gold"`', goodall: 'a good, or `"all"`', at: '`"home"`, `"place:id"`, another word of 6, or `{ x, y }`', place: 'the id of a place', counter: 'the id of a counter', button: 'the id of a button', boost: '`"economy"`, or units and buildings', boostkey: 'a key of 9', season: SEASONS.map((s) => `\`"${s}"\``).join(', '), mood: '`"good"` or `"bad"`', bomb: '`"thermo"` or `"nuke"`', state: STATE.map((s) => `\`"${s}"\``).join(', '), news: '`"paid"`, `"late"` or `"settled"`', loan: 'a loan, see `loans()`', offer: 'an offer, see `offers()`', record: 'a record: `{ x, y }`', for: '`"player"`, `"side"` or `"match"`' };
const PLAIN = { units: 'units', 'units#': 'units', list: 'list' }, usual = (d) => (d === null ? 'null' : typeof d === 'string' ? (d === 'me' ? 'me' : `"${d}"`) : String(d)), called = (d) => `${d.name}(${d.in.map((p) => `${p.k}: ${p.t.replace('#', '')}${p.d === undefined ? '' : ` = ${usual(p.d)}`}`).join(', ')})${d.out ? ` → ${PLAIN[d.out] || d.out}` : ''}`, said = (d) => `${d.title}${/[?.]$/.test(d.title) ? '' : '.'}${d.note ? ' ' + d.note : ''}`;
const SORTS = { match: 'The match and its players', goods: 'Goods', units: 'Units and buildings', places: 'Places and counters', loans: 'Loans', computer: 'What computer players do', screen: 'On the screen', number: 'Numbers', list: 'Lists' };
/** The tables of everything a program can call. what: events, steps, hooks, one group of functions, or all. */
export function functions(what = 'all') {
  const out = [], one = (k) => what === 'all' || what === k, by = {}; for (const d of Object.values(LIB)) (by[d.group] ||= []).push(d);
  if (one('events')) out.push('### Events', table(['on', 'When', 'It knows', 'Settings'], Object.values(HAPPENS).map((d) => [code(d.name), said(d), codes(d.gives.filter((g) => g !== 'me' || !d.whole)), codes([...(d.if ? ['if'] : []), ...Object.entries(d.set).filter(([k]) => !['once', 'wait'].includes(k)).map(([k, t]) => `${k}: ${t}`)])])));
  if (one('steps')) out.push('### Later', table(['Call', 'What it does'], Object.values(BLOCKS).map((d) => [code(called(d) + (d.as ? ' as n { … }' : ' { … }')), said(d)]))); if (one('hooks')) out.push('### Functions the game asks for', table(['Write', 'What it is for'], Object.entries(HOOKS).map(([k, [ins, note]]) => [code(`function ${k}(${ins.join(', ')})`), note])));
  for (const [g, l] of Object.entries(by)) if (one(g)) out.push(`### ${SORTS[g] || g}`, table(['Call', 'What it does'], l.map((d) => [code(called(d)), said(d)]))); if (what === 'all') out.push('### What the words behind the colons mean\n\nA `?` behind one of them: it may be left out.', table(['Type', 'What it is'], Object.entries(TYPES).map(([k, t]) => [code(k.replace('#', '')), t]).filter(([k], i, l) => l.findIndex((q) => q[0] === k) === i))); return out.join('\n\n');
}
export const FUNCTION_SORTS = ['all', 'events', 'steps', 'hooks', ...new Set(Object.values(LIB).map((d) => d.group))];
/** The example of the chapter, as code. */
export const BANK = String.raw`// What the money of a player brings in one minute
function gain(p) {
  return floor(saved[p] * percent / 100);
}

// Shows everybody their own bank book
function book(p) {
  panel(p, words("Bank", "Banco"), [
    line(words("Saved: ", "Guardado: ") + saved[p] + " / 3000"),
    line(words("Put in 100 gold", "Meter 100 de oro"), words("Save", "Guardar"), 100)
  ]);
}

on start {
  book(me);
}

// A line of the window is used: value is what that line carries
on row {
  if (goods("gold", me) < value) {
    say(words("Not enough gold", "Falta oro"), me, "bad");
    return;
  }
  give(me, 0, 0, 0, -value);
  saved[me] += value;
  book(me);
}

on every(secs: 60) {
  saved[me] += gain(me);
  book(me);
}

// Computer players save what they can spare
on think {
  if (goods("gold", me) > 400) {
    give(me, 0, 0, 0, -200);
    saved[me] += 200;
  }
}

on wins(if: saved[me] >= 3000, how: words("with the bank", "con el banco")) {
}
`;
const programs = (short) => `## 15. A program: nodes or code

What the rules above cannot say, a program can: interest, auctions, taxes, bargains, quests, computer players with a mind of their own. A type may have both, or be made of a program alone.

A program is written as **nodes** that are joined with wires, or as **code**. Both are the same: every node is a function, every sheet of nodes can be turned into code and back, and in the match both run as one program. For an AI, code is the easier way; on the page one touch turns it into nodes, and so does the tool \`turn_code\`.

\`\`\`
"code": {
  "vars": [{ "id": "saved", "of": "player", "start": 0 }, { "id": "percent", "start": 5 }],
  "sheets": [{ "id": "bank", "name": { "en": "Bank", "es": "Banco" }, "text": "on start {\\n  …\\n}" }]
}
\`\`\`

- \`vars\`: what the program remembers. With \`"of": "player"\` every player has one of their own: \`saved[me]\`. \`start\` is a number, a text, true, false, a list or a record. At most ${SPACE.vars}.
- \`sheets\`: at most ${SPACE.sheets}, in any order; a function of one sheet can be called from all others. With \`text\` a sheet is code, with \`nodes\` and \`wires\` it is a graph.
- A note above an event or a function (a line with \`//\`) is shown to people: as the note of its node, and in the plain words of the type. Write one.

A whole program, “The Bank”, for the two variables above:

\`\`\`
${BANK}\`\`\`

### The language

It looks like JavaScript, and is much smaller.

- A sheet holds events, \`on kill(of: "cavalry", wait: 10) { … }\`, and functions, \`function gain(p) { return … ; }\`. Nothing else stands outside of them.
- Inside: \`let a = …;\` · \`if (…) { … } else { … }\` · \`for (const one of list) { … }\` · \`while (…) { … }\` · \`return\`, \`break\`, \`continue\` · \`a = …\`, \`+=\`, \`-=\`, \`*=\`, \`/=\`, \`++\`, \`--\` · calls. Braces are always needed.
- Values: numbers, texts in quotation marks, \`true\`, \`false\`, \`null\`, lists \`[1, 2]\`, records \`{ x: 1, y: 2 }\`. \`list[0]\`, \`record.x\`. \`+ - * / %\`, \`== != < <= > >=\`, \`&& || ! ??\`, \`a ? b : c\`.
- Instead of the methods of lists there are functions: \`keep(list, one => one > 3)\`, \`sum(list, one => one.owed)\`, \`sort\`, \`best\`, \`change\`, \`push\`, \`size\`.
- \`me\` is the player an event is about. A player is a number. \`nameOf(p)\` gives the name.
- An event runs once for every player who is still there. With \`for: "match"\` it runs once for all and knows no \`me\`, with \`for: "side"\` once for each side. Every event takes \`once: true\`, \`wait: seconds\` and \`if: condition\`.
- \`words("English", "Español")\` is a text that everybody reads in their own language. It can be put together with others: \`words("Saved: ", "Guardado: ") + 12\`.
- What stands in the \`{ }\` of \`wait\`, \`ask\` and \`askNumber\` happens later; it still knows the values from before. The lines behind it run at once.
- Counters, places and buttons of the document are used by their id: \`add("glory", 1)\`, \`holds("hill")\`, \`on button(of: "riders") { … }\`. A button may leave out \`do\` when the program has such an event.
- There is no way out of the match: no pages, no files, no clock but \`time()\`, no chance but \`random\`, \`chance\` and \`pick\`. Everybody’s device works out the same.
- One run takes at most ${MOST.steps} steps, a list holds ${MOST.list} things. Whatever goes beyond that is stopped and reported; the match goes on.

### Loans as a program

\`"economy": { "credit": true }\` switches on the loans as the game has them. \`"economy": { "credit": "code" }\` leaves all decisions to the program: the game keeps the books and shows the Economy window, and the program says what interest costs (\`interest\`), what is due (\`payment\`), collects it (\`on payday\`), rates the realms (\`on books\`), and decides what computer players lend and borrow (\`on think\`, \`on offer\`). “Boom and Bust” (\`boom-and-bust\`) is made that way, in nodes: take it as the pattern.

### Nodes in the document

\`\`\`
{ "id": "main", "name": "Main",
  "nodes": [
    { "id": "a", "do": "on kill", "set": { "of": "cavalry" }, "x": 0, "y": 0, "note": "Whoever kills a rider gets a reward" },
    { "id": "b", "do": "give", "set": { "gold": 20 }, "x": 300, "y": 0 }
  ],
  "wires": [["a", "next", "b", "run"], ["a", "me", "b", "who"]] }
\`\`\`

- \`do\`: \`on …\` an event, \`function\` a function of your own (\`set.name\`, \`set.in\`: a list of names), the name of any function, or a part of the language: ${codes(Object.keys(BASIC).filter((k) => k !== 'function'))}.
- \`set\`: what stands in the fields, by the names of the function’s values. \`{ "fx": "price * 2" }\` is a formula. A node \`=\` has its formula in \`fx\`, \`:=\` changes \`to\`, \`{}\` holds lines of \`code\`.
- \`wires\`: \`[from, port, to, port]\`. White ones lead to the port \`run\` and say what happens next: from \`next\`, or from \`yes\`, \`no\`, \`do\`, \`later\`. All others carry a value, from \`value\` or from what an event knows, into a field.
- At most ${SPACE.nodes} nodes in all. Faults name their node: \`code/main/b\`, or their line: \`code/bank#12\`.

${short ? 'Everything a program can call, and all events: ask with the tool `list_functions`.' : functions()}

`;
/** The whole manual, in English: AIs read it best that way. short: without the long tables of ids. */
export function manual({ short = false } = {}) {
  return `# Aetas Imperio: how to make a game type

A game type is one JSON document. It says what players begin with, what is different from an ordinary match, what happens during it, how it is won and lost, what is on the screen for it, and what the computer players go for. The game reads the document and plays it. For most ideas that is enough, without a line of code; whoever wants more puts a program into it, as nodes or as code (15). Nothing in a type can do harm to anybody's device.

Aetas Imperio is a real-time strategy game: every player has villagers who gather food, wood, stone and gold, raises buildings, trains soldiers, and goes through eight ages. A match is for 1 to 16 players on sides (teams). Everything not mentioned in the document stays as in an ordinary match.

## 1. How to work

- Say in one sentence what the game is about and how it is won. If that is hard, the idea is not ready.
- Choose what is counted (counters), where it happens (places), and what changes the counters (rules).
- Give it a way to win, and something that ends every match at some time.
- Tell the players: \`note\` for the list, \`screen.goal\` for the beginning of the match, \`say\` for what happens.
- Check it: the workshop page and the MCP tool \`check_type\` read it, look whether it can be won, ask the computer players what they would do, and let them play three whole matches.
- Read it back in plain words (\`explain_type\`): what stands there is what the game will do.
- Everything a player reads can be a plain text, or \`{ "en": "…", "es": "…" }\`. The game is played in English and Spanish: give both.

## 2. The smallest document

\`\`\`
{
  "v": 1,
  "id": "rich-man",
  "name": { "en": "Rich Man", "es": "Rico" },
  "note": { "en": "Whoever has 3000 gold in store wins.", "es": "Gana quien tenga 3000 de oro." },
  "win": [{ "if": [{ "what": "goods", "of": "gold", "n": 3000 }] }]
}
\`\`\`

## 3. All parts of the document

${table(['Part', 'What it is'], [
    ['`v`', 'Always 1.'], ['`id`', 'Small letters, digits and hyphens, at most 32.'], ['`name`', 'At most 40 letters.'], ['`note`', 'One or two sentences for the list, at most 400 letters.'], ['`by`', 'Who made it, at most 24 letters.'], ['`icon`', 'A sign, see 12.'], ['`colour`', 'Like `#d9a22e`.'],
    ['`start`', 'The beginning, see 4.'], ['`economy`', 'How fast work goes, see 9. `credit: true` brings loans, interest and debts; `credit: "code"` leaves them to the program, see 15.'], ['`bans`', 'A list of units, buildings, studies or groups nobody has.'], ['`changes`', 'Stronger, weaker, cheaper, see 9.'], ['`places`', `Places on the land, see 7. At most ${LIMITS.places}.`], ['`counters`', `What is counted, see 8. At most ${LIMITS.counters}.`], ['`rules`', `What happens, see 10. At most ${LIMITS.rules}.`],
    ['`usual`', 'Which of the usual ways to win and lose stay, see 11. Without it: `halls`, `wonder` and `relics`.'], ['`win`, `lose`', `Lists of \`{ "if": [conditions], "how": text }\`. All conditions of one entry have to be true; any entry is enough. They are asked for every player once a second: a player who fulfils \`win\` wins with their whole side, a player who fulfils \`lose\` is out. At most ${LIMITS.ends} each.`],
    ['`end`', '`{ "at": seconds, "by": measure, "low": true, "how": text }`: when time is up, the side with the most (with `low`, the least) wins. `by` is a measure like `{ "what": "score" }`, or just the id of a counter.'], ['`screen`', '`goal`: the sentence shown at the beginning, at most 200 letters. `buttons`: see 13.'], ['`ai`', 'What the computer players do, see 14. Without it they work it out from the rules.'], ['`code`', 'A program, as nodes or as code, see 15.'],
  ])}

At most ${LIMITS.bytes} letters in all. What is not known is left out with a remark; what is wrong is reported with its place, like \`rules[2].do[0].n\`.

## 4. The beginning: start

${table(['Part', 'What it is'], [
    ['`goods`', '`{ "food": 200, "wood": 200, "stone": 100, "gold": 100 }`, each 0 to 100000.'], ['`folk`', 'How many villagers, 0 to 40.'], ['`hall`', '`false`: no Town Center at the beginning.'], ['`units`, `houses`', `Lists of \`{ "of": id, "n": how many }\`, at most ${LIMITS.given} entries.`], ['`room`', 'Room for so many units without houses, 0 to 200.'], ['`age`, `last`', `The first and the last age, 1 to ${CHARTERS.length - 1}: ${CHARTERS.map((c, i) => (c ? `${i} ${c.name}` : '')).filter(Boolean).join(', ')}. Without them the table decides.`],
    ['`truce`', 'Nobody can attack for so many seconds, or `"thaw"`: until the first spring is over.'], ['`seasons`', 'Four numbers: the seconds of spring, summer, autumn, winter (20 to 1800). Usual are 90 each.'], ['`season`', 'One season that never ends. Then no year passes.'], ['`harsh`', '`true`: rivers freeze in winter, and soldiers far from a fire get weaker.'], ['`relics`, `animals`', '`false`: there are none on the land.'], ['`together`', '`true`: all players are on one side, against the horde or the clock. Works for a single player too.'],
  ])}

## 5. Measures and conditions

A measure is something the game can count: \`{ "what": "units", "of": "cavalry", "who": "foe" }\`. A condition compares it: \`{ "what": "units", "of": "cavalry", "is": ">=", "n": 10 }\`.

${table(['what', 'What it counts', 'Also takes'], Object.entries(MEASURES).map(([k, d]) => [code(k), d.say + (d.credit ? ' (only with loans)' : ''), parts(d) + (d.match ? 'no `who`: it is the same for everybody' : '')]))}

- \`is\`: ${Object.entries(SIGNS).map(([k, t]) => `\`${k}\` ${t}`).join(', ')}. Without it: \`>=\`.
- \`n\` is a number. Instead of it, \`than\` compares with another measure: \`{ "what": "score", "is": "<", "than": { "what": "score", "who": "foe", "times": 0.5 } }\` is “less than half the score of the strongest enemy”.
- Where a number is asked for, a measure can stand as well, with \`times\` and \`plus\`: \`{ "what": "counter", "of": "wave", "times": 2, "plus": 3 }\`.
- Several conditions in a list all have to be true. \`{ "any": [ … ] }\` is true when one of them is, \`{ "not": { … } }\` when it is not. At most two of these inside each other, at most ${LIMITS.ifs} in a list.
- When several players are asked for (\`side\`, \`foes\`, \`all\`), their numbers are added up; for \`age\` and \`tech\` the highest counts.
- \`units\` and \`buildings\` with \`place\` only count what stands at that place.

## 6. Who and where

${table(['who', 'Who that is'], Object.entries(WHO).map(([k, t]) => [code(k), t]))}

Without \`who\` it is always \`me\`. A rule with \`"for": "match"\` has no “me”: use \`all\`. \`rival\` only exists for events with somebody else in them. The \`horde\` belongs to nobody and attacks everybody; it can only be given units, strength and health, and one can only count its units.

${table(['at', 'Where that is'], [...Object.entries(SPOTS).map(([k, t]) => [code(k), t]), ['`place:id`', 'at a place of this document; when it has several spots, at one of them']])}

## 7. Places

\`{ "id": "hill", "name": { "en": "Hill", "es": "Colina" }, "at": "around", "n": 3, "far": 0.45, "r": 5, "look": "flag" }\`

${table(['Part', 'What it is'], [['`at`', '`middle`; `homes`: one before every Town Center; `around`: `n` spots around the middle; `anywhere`: `n` spots anywhere, away from the homes and from each other; or `[x, y]`, two numbers from 0 to 1.'], ['`n`', `How many, for \`around\` and \`anywhere\`: 1 to ${LIMITS.spots}. At most 24 spots in the whole document.`], ['`far`', 'For `around`: how far from the middle, 0.1 to 0.9.'], ['`r`', 'How wide, in fields: 2 to 12.'], ['`look`', Object.entries(LOOKS).map(([k, t]) => `\`${k}\` ${t}`).join(', ') + '.'], ['`by`', 'Which units can take it. Without it: every fighter.'], ['`keeps`', '`true`: it stays theirs when they leave, until another side takes it.']])}

A place is held by the side whose fighters stand there alone. When two sides are there it is held by nobody, unless \`keeps\` is on: then it stays with the side that had it.

## 8. Counters

\`{ "id": "points", "name": { "en": "Points", "es": "Puntos" }, "of": "side", "show": "bar", "goal": 600 }\`

${table(['Part', 'What it is'], [['`of`', '`player`: one for each player (usual); `side`: one for each side; `match`: a single one.'], ['`start`', 'What it begins with. Without it: 0.'], ['`pace`', 'It changes by itself by so much every second. A clock that runs down: `"start": 600, "pace": -1, "least": 0`.'], ['`when`', 'Conditions: `pace` only works while they are true.'], ['`least`, `most`', 'It never goes below or above.'], ['`show`', '`number` (usual), `bar`, `clock`, or `hide`.'], ['`goal`', 'What a bar needs to be full; shown beside a number. It does not win by itself: that takes an entry in `win`.'], ['`icon`', 'A sign, see 12.'], ['`bad`', '`true`: a high number is bad.']])}

## 9. The economy, changes and boosts

\`economy\` multiplies for everybody and the whole match: \`{ "gold": 2, "build": 1.5 }\`, each 0 to 10. \`work\` is everything villagers gather. The others:

${table(['key', 'What it is'], Object.entries(TRADES).map(([k, [t]]) => [code(k), t]))}

\`changes\` changes units and buildings for everybody and the whole match: \`{ "of": "cavalry", "key": "speed", "mul": 1.3 }\` or \`{ "of": "towers", "key": "range", "add": 2 }\`. The keys:

${table(['key', 'What it is'], Object.entries(KEYS).map(([k, t]) => [code(k), t]))}

The action \`boost\` does the same during the match, for some players, and for a time when \`secs\` is given: \`{ "do": "boost", "of": "soldiers", "key": "atk", "mul": 1.5, "secs": 30 }\`. With \`"of": "economy"\` it takes the keys of the economy.

## 10. Rules

\`{ "on": "kill", "of": "cavalry", "if": [ … ], "do": [{ "do": "goods", "gold": 20 }], "wait": 10 }\`

${table(['on', 'When it happens', 'Also takes'], Object.entries(TRIGGERS).map(([k, d]) => [code(k), d.say + (d.rival ? ' (there is a `rival`)' : ''), parts(d)]))}

- \`for\`: ${Object.entries(FORS).map(([k, t]) => `\`${k}\` ${t}`).join('; ')}. Only \`start\`, \`every\`, \`at\`, \`true\` and \`season\` can run for a side or the match; \`fall\` also for a side.
- **A counter of a side needs \`"for": "side"\`** in a rule with \`every\`: otherwise it is raised once for every player, and bigger sides count faster.
- \`true\` happens at the moment the conditions become true, and again when they have been false in between. \`once\`: only one time. \`wait\`: at most once in so many seconds.
- \`note\` is for whoever reads the document.
- Rules are worked through from top to bottom, at most ${LIMITS.dos} actions each.

${table(['do', 'What it does', 'Takes'], Object.entries(ACTIONS).map(([k, d]) => [code(k), typeof d.say === 'string' && k !== 'say' ? d.say : 'tell the players something', parts(k === 'say' ? { text: d.text, who: d.who, mood: d.mood } : d)]))}

- \`goods\` with a number below 0 takes away, never more than there is.
- \`units\`: at most ${LIMITS.units} at once. With \`"march": true\` they march on the strongest enemy. With \`"who": "horde"\` they belong to the horde and attack whoever is nearest.
- \`heal\`: \`part\` is the share of the health that comes back, 0 to 1.
- \`strike\`: \`thermo\` is a thermobaric bomb, \`nuke\` a nuclear one. Both hit friend and enemy.
- Say \`"at": "here"\` only in events that have a place, and for buttons with \`"at": "land"\`.

## 11. The usual ways: usual

${table(['Id', 'What it means'], Object.entries(USUAL).map(([k, t]) => [code(k), t]))}

An empty list \`[]\` switches all of them off. Then \`win\` or \`end\` has to end the match.

## 12. Signs

\`icon\` is one of: ${ICONS.join(', ')}.

## 13. Buttons on the screen

\`{ "id": "arms", "name": { "en": "Call to arms", "es": "A las armas" }, "note": "…", "icon": "sword", "cost": { "gold": 150 }, "wait": 120, "times": 3, "if": [ … ], "do": [ … ] }\`

At most ${LIMITS.buttons}. \`cost\` is what it costs, \`wait\` the seconds until it can be used again, \`times\` how often in a match, \`if\` when it can be used at all. With \`"at": "land"\` the player points at a spot, and the actions can use \`"at": "here"\`. The computer players use buttons too.

## 14. The computer players: ai

They read the rules and work out what to go for: they hold places that count, train or build what is needed to win, save up for what has to be gathered, use the buttons, and guard what must not fall. Often that is enough. To tell them yourself:

\`"ai": { "goals": [{ "do": "hold", "place": "hill", "weight": 3 }, { "do": "fight", "weight": 1 }], "style": { "army": 1.4 } }\`

${table(['do', 'What they do', 'Takes'], Object.entries(AIMS).map(([k, d]) => [code(k), d.say, parts(d) + (['train', 'raise', 'stock'].includes(k) ? '; `n`: how many' : k === 'advance' ? '; `n`: the age' : '')]))}

- \`weight\`, 0 to 10: how important it is, usually 1. \`if\`: conditions, the goal only counts while they are true. At most 12 goals.
- When \`goals\` is given, they no longer work anything out themselves: name everything they need.
- \`style\`: \`folk\` how many villagers (1 is usual, 0 to 4), \`army\` how many soldiers (0.1 to 6), \`calm\` no attack before so many seconds.

${programs(short)}## 16. What often goes wrong

- A bar or a \`goal\` alone does not win. Add \`win\` with the same number.
- A counter nobody changes. Every counter needs \`pace\`, or a rule with \`add\` or \`set\`.
- No end. Add \`end\`, or keep \`halls\` in \`usual\`, or make sure the counter of \`win\` always grows for somebody.
- Too long. A match people like lasts 15 to 40 minutes. A point a second for one of three places makes about 900 points in 20 minutes.
- Too much at once. Two mechanics that work together are better than six.
- The names on the screen and the ids are different things: in rules always write the id. The game also understands the English names of units, buildings and studies.
- A program that computer players do not understand. They know what a rule or a button does, also when it is written as code, but not what a new idea is good for: tell them with \`on think\`, or with \`goals\`.
- A horde that comes too early: before the fourth minute nobody has soldiers.

${short ? 'The ids of units, buildings, studies and groups: ask with the tool `list_ids`.' : `## 17. All ids\n\n${ids()}`}

## 18. Two whole examples

Three hills bring points:

\`\`\`
${JSON.stringify(three, null, 1)}
\`\`\`

All together against the horde until dawn:

\`\`\`
${JSON.stringify(night, null, 1)}
\`\`\`
`;
}
