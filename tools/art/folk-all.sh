#!/bin/sh
# Bakes all figures, four Blenders side by side, then packs them: sh tools/art/folk-all.sh <raw folder> [picture size]
B="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.1/blender.exe}"; P="${PYTHON:-python}"; R="$1"; S="${2:-512}"; export PYTHONDONTWRITEBYTECODE=1
one() { "$B" -b --factory-startup -P tools/art/folkbake.py -- bake "$R" "$S" "$@" 2>&1 | grep -E "^DONE|Error|line [0-9]+,"; }
one settler warden own_ombari breaker own_quenlow boltcart & one hewer fowler own_hallin own_jorvane stonecaster own_lindrel & one outrider own_sarevo own_aldermark own_vessany own_tirrash & one ironrider own_oyuun own_korrund own_meshet firewagon & wait
one skirmisher horsebow gunner camel & one mangonel bombard petard friar & one regent trader sheep & one deer boar relic shoal & wait
S=$((S * 2)); one galley fireboat & one cog tradecog & one gunship & one fishboat demoship & wait
"$P" tools/art/folkpack.py "$R" public
