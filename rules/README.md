# The rules workshop

A page where anybody makes their own kind of game: without code, or with a program of their own, as a graph of nodes or as pure code. This file is for whoever wants to use it, change it, or put it on a website of their own.

| You want to | Go to |
|---|---|
| Learn how to make a game type | The page itself, `rules/#guide`: ten steps, in English and Spanish |
| Know every part of the language | [MANUAL.md](MANUAL.md). On a website it lies beside the page as plain text, so an AI can be given the address |
| Let an AI make, check and play types by itself | [The MCP server](#for-ai-programs) |
| Put the page online | [On your own website](#on-your-own-website) |
| See finished types | [types/](types/) |

## Where it is

It belongs to the game and comes with every build of it. There is nothing extra to install or to start.

| The game | The workshop |
|---|---|
| `npm run dev` | http://localhost:5200/rules/ |
| offline (`Play offline.cmd`, `play-offline.command`) | `play/rules/`, at the address the window shows |
| `npm run build` | `dist/rules/index.html` and `dist/rules/MANUAL.md` |
| `https://example.org/game/` | `https://example.org/game/rules/` |

In the game, `More, or your own` leads there when a match is set up.

## On your own website

1. `npm run build`, then put everything from `dist` in one folder of any web server. It holds only files; nothing has to run there.
2. Serve `rules/MANUAL.md` as `text/plain; charset=utf-8`, or some browsers save it instead of showing it. Let `index.html`, `rules/index.html`, `rules/MANUAL.md` and `version.json` be asked for anew each time (`cache-control: no-cache`); everything under `assets/` may be kept for good.
3. That is all. Without a meeting place the page has no public list; everything else works.

### An address of its own, like rules.example.org

**Forward it; do not serve the page from there.** Let `rules.example.org` answer with a redirect to `https://example.org/game/rules/`. Whatever stands behind the `#` in a link comes along by itself.

The reason: game types are kept in the browser, and a browser keeps them apart for every address. The page and the game share one shelf only while both have the same address. On an address of its own the page would lose `Play it`, and the game would not find what was made there.

### The public list

`From everybody` needs the small meeting place that also brings friends together ("Play with friends" in the [README](../README.md)).

1. Run `server/meet-here.js` behind https, or put `server/aws/template.yaml` on AWS.
2. Name your website as allowed: `ALLOW_ORIGIN=https://example.org` for `meet-here.js`, the parameter `AllowedOrigins` on AWS. Only the front part, without the folder.
3. Build with its address: `VITE_HM_MEET=wss://play.example.org npm run build`.

`meet-here.js` keeps the list in memory: it is gone after a restart. The one for AWS keeps it. The meeting place reads every type itself before it takes it (`server/kinds.js`), and hides one that several players report until somebody has looked at it.

## Links

| Address | What it opens |
|---|---|
| `rules/#guide` | the guide |
| `rules/#new` | an empty type |
| `rules/#ai` | the sheet for working with an AI |
| `rules/#t=…` | a type that the link itself carries; nothing is stored anywhere |
| `rules/#pub=BCDFGHJK` | a type of the public list |
| `rules/#my=its-id` | a type on this device |
| `rules/?lang=es` | the page in Spanish |

## For AI programs

`mcp.mjs` is an MCP server with the manual, a reader, the check, trial matches and links. It needs nothing but Node 20 and this repository:

```json
{ "mcpServers": { "aetas-rules": { "command": "node", "args": ["/where/it/is/aetas-imperio/rules/mcp.mjs"] } } }
```

`AETAS_RULES` is the address of your workshop, for the links it makes; `AETAS_TYPES` the folder where it keeps types (otherwise `rules/mine/`).

An AI without tools does it too: give it the address of `MANUAL.md` or its text, say what you want to play, and paste the answer under `With an AI`.

## For whoever changes it

| File | What it does |
|---|---|
| `src/rules/page.js`, `parts.js` | the page |
| `src/rules/code.js` | “Nodes and code”: the sheets, the panel, the trial match |
| `src/rules/sheet.js`, `fields.js`, `find.js` | the nodes, their fields, and the search for functions |
| `src/rules/coder.js` | the editor for code |
| `src/rules/unfold.js` | turns code into nodes, nodes into code, and rules into code |
| `src/rules/tryout.js` | the trial match, in a helper of its own |
| `src/rules/guide.js` | the ten steps |
| `src/rules/manual.js` | the manual, made from the tables the game itself reads with |
| `src/rules/tell.js` | reads a type back in plain words |
| `src/rules/trial.js`, `checker.js` | the check |
| `src/rules/shelf.js` | what is kept on the device, and the list of examples |
| `src/sim/own.js` | reads a type and plays it |
| `src/sim/script.js` | the language: reads code, writes it, and runs it within limits |
| `src/sim/library.js` | every function and event a program has |
| `src/sim/nodes.js`, `program.js` | make a program of nodes, and run it in a match |

- **A new example:** put the document into `types/`, name it in `src/rules/shelf.js`, and `npm test` checks it like the others.
- **A new part of the language:** add it to the tables in `src/sim/own.js`, then `node rules/manual.mjs` writes `MANUAL.md` anew. A test compares the two.
- **A new function for programs:** one entry in `LIB` in `src/sim/library.js` is enough. It is a node, a call in the code and a line of the manual at once. It must give the same on every device: chance only through the match's own dice, no `sin`, `pow` or `atan2`.
- **A new text on the page** needs its Spanish in `src/words/es-rules.js`. A test finds the missing ones.
