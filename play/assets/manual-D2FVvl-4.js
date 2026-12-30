import{Ft as e,Gt as t,Ht as n,Lt as r,Qn as i,Ut as a,Wt as o,Yt as s,Zn as c,an as l,ar as u,cn as d,dn as f,fn as p,gn as m,hn as h,in as g,ir as _,ln as v,mn as y,nn as b,on as x,pn as S,qt as C,rn as w,sn as T,tn as E,un as D,vn as O}from"./ask-JFjBrm9I.js";import{S as k,x as A}from"./everybody-6vwreHwy.js";var j=(...e)=>`| ${e.map(e=>String(e??``).replace(/\|/g,`/`).replace(/\n/g,` `)).join(` | `)} |`,M=(e,t)=>[j(...e),j(...e.map(()=>`---`)),...t.map(e=>j(...e))].join(`
`),N=e=>"`"+e+"`",P=e=>e.map(N).join(`, `),F={good:`food, wood, stone, gold or all`,units:`units: an id, a group, or a list of them`,houses:`buildings: an id, a group, or a list`,things:`units or buildings: id, group or list`,techs:`studies: an id or a list`,any:`anything: units, buildings, studies, groups`,unit:"one unit id, or `unique`",house:`one building id`,boost:'`"economy"`, or units and buildings',counter:`the id of a counter`,place:`the id of a place`,season:D.join(`, `),who:`who, see 6`,secs:`seconds, 1 to ${T.secs}`,number:`a number`,n:`a number, or a measure (5)`,text:`a text, at most 160 letters`,flag:`true or false`,mood:"`good` or `bad`",kind:"`thermo` or `nuke`",at:`where, see 6`,key:`see 9`,button:`the id of a button`},I=e=>e.endsWith(`?`)?`${F[e.slice(0,-1)]} (may be missing)`:F[e],L=e=>g.map((t,n)=>e?.[n]?`${e[n]} ${t}`:``).filter(Boolean).join(`, `),R=(e,t=[`say`,`rival`,`match`,`how`,`side`,`credit`])=>Object.entries(e).filter(([e])=>!t.includes(e)).map(([e,t])=>`${N(e)}: ${I(t)}`).join(`; `);function z(e=`all`){let t=e=>e.charter||1,n=(e,n=()=>!0)=>Object.entries(e).filter(([e,t])=>n(t,e)).sort((e,n)=>t(e[1])-t(n[1])),r=[],i=t=>e===`all`||e===t;return i(`groups`)&&r.push(`### Groups`,M([`Id`,`What belongs to it`],Object.entries(l).map(([e,[t]])=>[N(e),t]))),i(`units`)&&r.push(`### Units`,M([`Id`,`Name`,`From age`,`Price`,`Health`,`Attack`,`Range`],n(u,e=>!e.hero&&!e.ownOf).map(([e,n])=>[N(e),n.name,t(n),L(n.cost),n.hp,n.atk||``,n.range||``])),"The special unit of each people is `unique`: every player gets their own.",`Heroes: ${n(u,e=>e.hero).map(([e,t])=>`${N(e)} ${t.name}`).join(`, `)}.`),i(`buildings`)&&r.push(`### Buildings`,M([`Id`,`Name`,`From age`,`Price`,`Health`],n(c,e=>!e.track).map(([e,n])=>[N(e),n.name,t(n),L(n.cost),n.hp]))),i(`studies`)&&r.push(`### Studies`,M([`Id`,`Name`,`From age`,`What it does`],n(_).map(([e,n])=>[N(e),n.name,t(n),n.note||``]))),r.join(`

`)}var B={player:"a player, such as `me`",anyone:`a player, or -1: the open market`,who:'a player, a list of players, or a word of 6 like `"enemies"`',number:`a number`,secs:`seconds, 1 to ${T.secs}`,yesno:"`true` or `false`",text:'a text, or `words("…", "…")`',value:`anything`,list:`a list`,f:"what is done with each one: `one => one * 2`",one:"one unit or building, as `unitsOf()` gives it","units#":`a list of units, or one`,unit:`one unit id`,units:`a unit id, a group, or a list of them`,house:`one building id`,houses:`a building id, a group, or a list`,things:`units or buildings: id, group or list`,tech:`one study`,techs:`a study, or a list`,any:`units, buildings, studies, groups`,good:'`"food"`, `"wood"`, `"stone"` or `"gold"`',goodall:'a good, or `"all"`',at:'`"home"`, `"place:id"`, another word of 6, or `{ x, y }`',place:`the id of a place`,counter:`the id of a counter`,button:`the id of a button`,boost:'`"economy"`, or units and buildings',boostkey:`a key of 9`,season:D.map(e=>`\`"${e}"\``).join(`, `),mood:'`"good"` or `"bad"`',bomb:'`"thermo"` or `"nuke"`',state:C.map(e=>`\`"${e}"\``).join(`, `),news:'`"paid"`, `"late"` or `"settled"`',loan:"a loan, see `loans()`",offer:"an offer, see `offers()`",record:"a record: `{ x, y }`",for:'`"player"`, `"side"` or `"match"`'},V={units:`units`,"units#":`units`,list:`list`},H=e=>e===null?`null`:typeof e==`string`?e===`me`?`me`:`"${e}"`:String(e),U=e=>`${e.name}(${e.in.map(e=>`${e.k}: ${e.t.replace(`#`,``)}${e.d===void 0?``:` = ${H(e.d)}`}`).join(`, `)})${e.out?` → ${V[e.out]||e.out}`:``}`,W=e=>`${e.title}${/[?.]$/.test(e.title)?``:`.`}${e.note?` `+e.note:``}`,G={match:`The match and its players`,goods:`Goods`,units:`Units and buildings`,places:`Places and counters`,loans:`Loans`,computer:`What computer players do`,screen:`On the screen`,number:`Numbers`,list:`Lists`};function K(e=`all`){let r=[],i=t=>e===`all`||e===t,s={};for(let e of Object.values(t))(s[e.group]||=[]).push(e);i(`events`)&&r.push(`### Events`,M([`on`,`When`,`It knows`,`Settings`],Object.values(a).map(e=>[N(e.name),W(e),P(e.gives.filter(t=>t!==`me`||!e.whole)),P([...e.if?[`if`]:[],...Object.entries(e.set).filter(([e])=>![`once`,`wait`].includes(e)).map(([e,t])=>`${e}: ${t}`)])]))),i(`steps`)&&r.push(`### Later`,M([`Call`,`What it does`],Object.values(n).map(e=>[N(U(e)+(e.as?` as n { … }`:` { … }`)),W(e)]))),i(`hooks`)&&r.push(`### Functions the game asks for`,M([`Write`,`What it is for`],Object.entries(o).map(([e,[t,n]])=>[N(`function ${e}(${t.join(`, `)})`),n])));for(let[e,t]of Object.entries(s))i(e)&&r.push(`### ${G[e]||e}`,M([`Call`,`What it does`],t.map(e=>[N(U(e)),W(e)])));return e===`all`&&r.push(`### What the words behind the colons mean

A \`?\` behind one of them: it may be left out.`,M([`Type`,`What it is`],Object.entries(B).map(([e,t])=>[N(e.replace(`#`,``)),t]).filter(([e],t,n)=>n.findIndex(t=>t[0]===e)===t))),r.join(`

`)}[...new Set(Object.values(t).map(e=>e.group))];var q=String.raw`// What the money of a player brings in one minute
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
`,J=t=>`## 15. A program: nodes or code

What the rules above cannot say, a program can: interest, auctions, taxes, bargains, quests, computer players with a mind of their own. A type may have both, or be made of a program alone.

A program is written as **nodes** that are joined with wires, or as **code**. Both are the same: every node is a function, every sheet of nodes can be turned into code and back, and in the match both run as one program. For an AI, code is the easier way; on the page one touch turns it into nodes, and so does the tool \`turn_code\`.

\`\`\`
"code": {
  "vars": [{ "id": "saved", "of": "player", "start": 0 }, { "id": "percent", "start": 5 }],
  "sheets": [{ "id": "bank", "name": { "en": "Bank", "es": "Banco" }, "text": "on start {\\n  …\\n}" }]
}
\`\`\`

- \`vars\`: what the program remembers. With \`"of": "player"\` every player has one of their own: \`saved[me]\`. \`start\` is a number, a text, true, false, a list or a record. At most ${r.vars}.
- \`sheets\`: at most ${r.sheets}, in any order; a function of one sheet can be called from all others. With \`text\` a sheet is code, with \`nodes\` and \`wires\` it is a graph.
- A note above an event or a function (a line with \`//\`) is shown to people: as the note of its node, and in the plain words of the type. Write one.

A whole program, “The Bank”, for the two variables above:

\`\`\`
${q}\`\`\`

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
- One run takes at most ${s.steps} steps, a list holds ${s.list} things. Whatever goes beyond that is stopped and reported; the match goes on.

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

- \`do\`: \`on …\` an event, \`function\` a function of your own (\`set.name\`, \`set.in\`: a list of names), the name of any function, or a part of the language: ${P(Object.keys(e).filter(e=>e!==`function`))}.
- \`set\`: what stands in the fields, by the names of the function’s values. \`{ "fx": "price * 2" }\` is a formula. A node \`=\` has its formula in \`fx\`, \`:=\` changes \`to\`, \`{}\` holds lines of \`code\`.
- \`wires\`: \`[from, port, to, port]\`. White ones lead to the port \`run\` and say what happens next: from \`next\`, or from \`yes\`, \`no\`, \`do\`, \`later\`. All others carry a value, from \`value\` or from what an event knows, into a field.
- At most ${r.nodes} nodes in all. Faults name their node: \`code/main/b\`, or their line: \`code/bank#12\`.

${t?"Everything a program can call, and all events: ask with the tool `list_functions`.":K()}

`;function Y({short:e=!1}={}){return`# Aetas Imperio: how to make a game type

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

${M([`Part`,`What it is`],[["`v`",`Always 1.`],["`id`",`Small letters, digits and hyphens, at most 32.`],["`name`",`At most 40 letters.`],["`note`",`One or two sentences for the list, at most 400 letters.`],["`by`",`Who made it, at most 24 letters.`],["`icon`",`A sign, see 12.`],["`colour`","Like `#d9a22e`."],["`start`",`The beginning, see 4.`],["`economy`",'How fast work goes, see 9. `credit: true` brings loans, interest and debts; `credit: "code"` leaves them to the program, see 15.'],["`bans`",`A list of units, buildings, studies or groups nobody has.`],["`changes`",`Stronger, weaker, cheaper, see 9.`],["`places`",`Places on the land, see 7. At most ${T.places}.`],["`counters`",`What is counted, see 8. At most ${T.counters}.`],["`rules`",`What happens, see 10. At most ${T.rules}.`],["`usual`","Which of the usual ways to win and lose stay, see 11. Without it: `halls`, `wonder` and `relics`."],["`win`, `lose`",`Lists of \`{ "if": [conditions], "how": text }\`. All conditions of one entry have to be true; any entry is enough. They are asked for every player once a second: a player who fulfils \`win\` wins with their whole side, a player who fulfils \`lose\` is out. At most ${T.ends} each.`],["`end`",'`{ "at": seconds, "by": measure, "low": true, "how": text }`: when time is up, the side with the most (with `low`, the least) wins. `by` is a measure like `{ "what": "score" }`, or just the id of a counter.'],["`screen`","`goal`: the sentence shown at the beginning, at most 200 letters. `buttons`: see 13."],["`ai`",`What the computer players do, see 14. Without it they work it out from the rules.`],["`code`",`A program, as nodes or as code, see 15.`]])}

At most ${T.bytes} letters in all. What is not known is left out with a remark; what is wrong is reported with its place, like \`rules[2].do[0].n\`.

## 4. The beginning: start

${M([`Part`,`What it is`],[["`goods`",'`{ "food": 200, "wood": 200, "stone": 100, "gold": 100 }`, each 0 to 100000.'],["`folk`",`How many villagers, 0 to 40.`],["`hall`","`false`: no Town Center at the beginning."],["`units`, `houses`",`Lists of \`{ "of": id, "n": how many }\`, at most ${T.given} entries.`],["`room`",`Room for so many units without houses, 0 to 200.`],["`age`, `last`",`The first and the last age, 1 to ${i.length-1}: ${i.map((e,t)=>e?`${t} ${e.name}`:``).filter(Boolean).join(`, `)}. Without them the table decides.`],["`truce`",'Nobody can attack for so many seconds, or `"thaw"`: until the first spring is over.'],["`seasons`",`Four numbers: the seconds of spring, summer, autumn, winter (20 to 1800). Usual are 90 each.`],["`season`",`One season that never ends. Then no year passes.`],["`harsh`","`true`: rivers freeze in winter, and soldiers far from a fire get weaker."],["`relics`, `animals`","`false`: there are none on the land."],["`together`","`true`: all players are on one side, against the horde or the clock. Works for a single player too."]])}

## 5. Measures and conditions

A measure is something the game can count: \`{ "what": "units", "of": "cavalry", "who": "foe" }\`. A condition compares it: \`{ "what": "units", "of": "cavalry", "is": ">=", "n": 10 }\`.

${M([`what`,`What it counts`,`Also takes`],Object.entries(v).map(([e,t])=>[N(e),t.say+(t.credit?` (only with loans)`:``),R(t)+(t.match?"no `who`: it is the same for everybody":``)]))}

- \`is\`: ${Object.entries(f).map(([e,t])=>`\`${e}\` ${t}`).join(`, `)}. Without it: \`>=\`.
- \`n\` is a number. Instead of it, \`than\` compares with another measure: \`{ "what": "score", "is": "<", "than": { "what": "score", "who": "foe", "times": 0.5 } }\` is “less than half the score of the strongest enemy”.
- Where a number is asked for, a measure can stand as well, with \`times\` and \`plus\`: \`{ "what": "counter", "of": "wave", "times": 2, "plus": 3 }\`.
- Several conditions in a list all have to be true. \`{ "any": [ … ] }\` is true when one of them is, \`{ "not": { … } }\` when it is not. At most two of these inside each other, at most ${T.ifs} in a list.
- When several players are asked for (\`side\`, \`foes\`, \`all\`), their numbers are added up; for \`age\` and \`tech\` the highest counts.
- \`units\` and \`buildings\` with \`place\` only count what stands at that place.

## 6. Who and where

${M([`who`,`Who that is`],Object.entries(m).map(([e,t])=>[N(e),t]))}

Without \`who\` it is always \`me\`. A rule with \`"for": "match"\` has no “me”: use \`all\`. \`rival\` only exists for events with somebody else in them. The \`horde\` belongs to nobody and attacks everybody; it can only be given units, strength and health, and one can only count its units.

${M([`at`,`Where that is`],[...Object.entries(p).map(([e,t])=>[N(e),t]),["`place:id`",`at a place of this document; when it has several spots, at one of them`]])}

## 7. Places

\`{ "id": "hill", "name": { "en": "Hill", "es": "Colina" }, "at": "around", "n": 3, "far": 0.45, "r": 5, "look": "flag" }\`

${M([`Part`,`What it is`],[["`at`","`middle`; `homes`: one before every Town Center; `around`: `n` spots around the middle; `anywhere`: `n` spots anywhere, away from the homes and from each other; or `[x, y]`, two numbers from 0 to 1."],["`n`",`How many, for \`around\` and \`anywhere\`: 1 to ${T.spots}. At most 24 spots in the whole document.`],["`far`","For `around`: how far from the middle, 0.1 to 0.9."],["`r`",`How wide, in fields: 2 to 12.`],["`look`",Object.entries(d).map(([e,t])=>`\`${e}\` ${t}`).join(`, `)+`.`],["`by`",`Which units can take it. Without it: every fighter.`],["`keeps`","`true`: it stays theirs when they leave, until another side takes it."]])}

A place is held by the side whose fighters stand there alone. When two sides are there it is held by nobody, unless \`keeps\` is on: then it stays with the side that had it.

## 8. Counters

\`{ "id": "points", "name": { "en": "Points", "es": "Puntos" }, "of": "side", "show": "bar", "goal": 600 }\`

${M([`Part`,`What it is`],[["`of`","`player`: one for each player (usual); `side`: one for each side; `match`: a single one."],["`start`",`What it begins with. Without it: 0.`],["`pace`",'It changes by itself by so much every second. A clock that runs down: `"start": 600, "pace": -1, "least": 0`.'],["`when`","Conditions: `pace` only works while they are true."],["`least`, `most`",`It never goes below or above.`],["`show`","`number` (usual), `bar`, `clock`, or `hide`."],["`goal`","What a bar needs to be full; shown beside a number. It does not win by itself: that takes an entry in `win`."],["`icon`",`A sign, see 12.`],["`bad`","`true`: a high number is bad."]])}

## 9. The economy, changes and boosts

\`economy\` multiplies for everybody and the whole match: \`{ "gold": 2, "build": 1.5 }\`, each 0 to 10. \`work\` is everything villagers gather. The others:

${M([`key`,`What it is`],Object.entries(S).map(([e,[t]])=>[N(e),t]))}

\`changes\` changes units and buildings for everybody and the whole match: \`{ "of": "cavalry", "key": "speed", "mul": 1.3 }\` or \`{ "of": "towers", "key": "range", "add": 2 }\`. The keys:

${M([`key`,`What it is`],Object.entries(x).map(([e,t])=>[N(e),t]))}

The action \`boost\` does the same during the match, for some players, and for a time when \`secs\` is given: \`{ "do": "boost", "of": "soldiers", "key": "atk", "mul": 1.5, "secs": 30 }\`. With \`"of": "economy"\` it takes the keys of the economy.

## 10. Rules

\`{ "on": "kill", "of": "cavalry", "if": [ … ], "do": [{ "do": "goods", "gold": 20 }], "wait": 10 }\`

${M([`on`,`When it happens`,`Also takes`],Object.entries(y).map(([e,t])=>[N(e),t.say+(t.rival?" (there is a `rival`)":``),R(t)]))}

- \`for\`: ${Object.entries(w).map(([e,t])=>`\`${e}\` ${t}`).join(`; `)}. Only \`start\`, \`every\`, \`at\`, \`true\` and \`season\` can run for a side or the match; \`fall\` also for a side.
- **A counter of a side needs \`"for": "side"\`** in a rule with \`every\`: otherwise it is raised once for every player, and bigger sides count faster.
- \`true\` happens at the moment the conditions become true, and again when they have been false in between. \`once\`: only one time. \`wait\`: at most once in so many seconds.
- \`note\` is for whoever reads the document.
- Rules are worked through from top to bottom, at most ${T.dos} actions each.

${M([`do`,`What it does`,`Takes`],Object.entries(E).map(([e,t])=>[N(e),typeof t.say==`string`&&e!==`say`?t.say:`tell the players something`,R(e===`say`?{text:t.text,who:t.who,mood:t.mood}:t)]))}

- \`goods\` with a number below 0 takes away, never more than there is.
- \`units\`: at most ${T.units} at once. With \`"march": true\` they march on the strongest enemy. With \`"who": "horde"\` they belong to the horde and attack whoever is nearest.
- \`heal\`: \`part\` is the share of the health that comes back, 0 to 1.
- \`strike\`: \`thermo\` is a thermobaric bomb, \`nuke\` a nuclear one. Both hit friend and enemy.
- Say \`"at": "here"\` only in events that have a place, and for buttons with \`"at": "land"\`.

## 11. The usual ways: usual

${M([`Id`,`What it means`],Object.entries(h).map(([e,t])=>[N(e),t]))}

An empty list \`[]\` switches all of them off. Then \`win\` or \`end\` has to end the match.

## 12. Signs

\`icon\` is one of: ${O.join(`, `)}.

## 13. Buttons on the screen

\`{ "id": "arms", "name": { "en": "Call to arms", "es": "A las armas" }, "note": "…", "icon": "sword", "cost": { "gold": 150 }, "wait": 120, "times": 3, "if": [ … ], "do": [ … ] }\`

At most ${T.buttons}. \`cost\` is what it costs, \`wait\` the seconds until it can be used again, \`times\` how often in a match, \`if\` when it can be used at all. With \`"at": "land"\` the player points at a spot, and the actions can use \`"at": "here"\`. The computer players use buttons too.

## 14. The computer players: ai

They read the rules and work out what to go for: they hold places that count, train or build what is needed to win, save up for what has to be gathered, use the buttons, and guard what must not fall. Often that is enough. To tell them yourself:

\`"ai": { "goals": [{ "do": "hold", "place": "hill", "weight": 3 }, { "do": "fight", "weight": 1 }], "style": { "army": 1.4 } }\`

${M([`do`,`What they do`,`Takes`],Object.entries(b).map(([e,t])=>[N(e),t.say,R(t)+([`train`,`raise`,`stock`].includes(e)?"; `n`: how many":e===`advance`?"; `n`: the age":``)]))}

- \`weight\`, 0 to 10: how important it is, usually 1. \`if\`: conditions, the goal only counts while they are true. At most 12 goals.
- When \`goals\` is given, they no longer work anything out themselves: name everything they need.
- \`style\`: \`folk\` how many villagers (1 is usual, 0 to 4), \`army\` how many soldiers (0.1 to 6), \`calm\` no attack before so many seconds.

${J(e)}## 16. What often goes wrong

- A bar or a \`goal\` alone does not win. Add \`win\` with the same number.
- A counter nobody changes. Every counter needs \`pace\`, or a rule with \`add\` or \`set\`.
- No end. Add \`end\`, or keep \`halls\` in \`usual\`, or make sure the counter of \`win\` always grows for somebody.
- Too long. A match people like lasts 15 to 40 minutes. A point a second for one of three places makes about 900 points in 20 minutes.
- Too much at once. Two mechanics that work together are better than six.
- The names on the screen and the ids are different things: in rules always write the id. The game also understands the English names of units, buildings and studies.
- A program that computer players do not understand. They know what a rule or a button does, also when it is written as code, but not what a new idea is good for: tell them with \`on think\`, or with \`goals\`.
- A horde that comes too early: before the fourth minute nobody has soldiers.

${e?"The ids of units, buildings, studies and groups: ask with the tool `list_ids`.":`## 17. All ids

${z()}`}

## 18. Two whole examples

Three hills bring points:

\`\`\`
${JSON.stringify(k,null,1)}
\`\`\`

All together against the horde until dawn:

\`\`\`
${JSON.stringify(A,null,1)}
\`\`\`
`}export{Y as manual};