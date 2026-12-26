#!/bin/sh
# Bakes every building of the given families, one Blender for each: sh tools/art/bake-all.sh <raw folder> timber river coast felt     (QUICK=1 for a rough look)
B="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.1/blender.exe}"; T="${TEXTURES:-textures}"; R="$1"; shift; export PYTHONDONTWRITEBYTECODE=1
one() { "$B" -b --factory-startup -P tools/art/bake.py -- "$T" "$R" "$@" 2>&1 | grep -E "^DONE|Error|error|line [0-9]+,"; }
for L in "$@"; do ( one 2048 $L-hall $L-keep $L-beacon; one 1536 $L-yard $L-butts $L-stable $L-forge $L-market $L-workyard $L-abbey $L-college $L-harbour $L-fishtrap; one 1024 $L-ruin; one 1024 $L-cottage $L-cottage2 $L-cottage3 $L-granary $L-sawpit $L-delving $L-field $L-tower $L-outpost $L-guntower; one 768 $L-wall $L-wallx $L-wallz $L-gate $L-gateturn $L-palisade $L-palisadex $L-palisadez $L-picket $L-picketturn ) & done; wait; echo ALL BAKED
