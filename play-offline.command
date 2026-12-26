#!/bin/sh
# Mac and Linux: plays the game from this folder, without the internet. Uses Node.js if it is there, otherwise Python 3.
cd "$(dirname "$0")" || exit 1
if command -v node >/dev/null 2>&1; then exec node offline/serve.mjs; fi
if ! command -v python3 >/dev/null 2>&1; then echo "Please install Node.js (nodejs.org) or Python 3 once, then start this again."; exit 1; fi
at="http://localhost:8123/play/"; echo "Aetas Imperio is running at $at"; echo "Keep this window open while you play. Close it to stop."
(sleep 1; open "$at" 2>/dev/null || xdg-open "$at" 2>/dev/null) &
exec python3 -m http.server 8123 --bind 127.0.0.1 >/dev/null 2>&1
