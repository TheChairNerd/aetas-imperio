# Forks, ports and pull requests

All three are free and welcome. Nobody has to ask first.

| You want to | You may |
|---|---|
| **Fork it** | Yes. Change whatever you like, publish it, put it online, sell it. |
| **Port it** to another engine, language, console or phone | Yes, the whole game or parts of it, with the pictures, bodies, sounds and music. |
| **Send a change back** | Yes. Pull requests are open to everybody. |

The only condition is that of the [MIT licence](LICENSE): keep its text with your copy. The few things that come from others are free as well (CC0, MIT, SIL Open Font
License); `CREDITS.md` lists them, and the texts of `THIRD-PARTY.txt` go along with three.js and the lettering.

What you send in a pull request comes under the same MIT licence, and it stays yours. There is nothing to sign.

## Pull requests

1. Fork, then `npm install` and `npm run dev`. The game is on http://localhost:5200.
2. Make your change. Small and about one thing is easiest to take in.
3. `npm test` has to pass.
4. Open the pull request. Say what is different for a player, with a picture if it can be seen.

You need not include the `play` folder: it can be built again when your change goes in.

What the tests hold you to:

- **`src/sim` gives the same match on every device.** There, only `+ - * /` and `sqrt`, and chance only from the match's own dice. No `Math.random`, no `Math.sin`, no clock.
- **`src/view` and `src/ui` only look at the match.** Whatever should happen goes in as an order, like a player's tap.

And please bring only things you may give away: your own work, or CC0 and similar. No names, pictures or sounds from other games.

## Ports

- **Rules:** `src/sim` is plain JavaScript without any library and without a single line of drawing. Give it the same orders and it gives the same match, so a port can be
  checked against the original, tick by tick. Twenty ticks are one second.
- **Buildings:** `src/blocks` makes them from shapes by code. Its output is corners, triangles and colours for any engine.
- **People and machines:** `public/models/folk.json` says where in `folk.bin` each body lies and how its joints move; its pictures are `public/tex/folk*.webp`.
- **Party:** `server/lan.js` only passes messages on. Devices send orders, not positions.

`docs/DESIGN.md` explains the rest. If something is hard to find out, open an issue.
