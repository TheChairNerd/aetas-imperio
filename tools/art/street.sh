#!/bin/sh
# One rough or fine picture of the title's street: sh tools/art/street.sh <wide|tall> <height> <samples> [day|eve|night ...]
BL="/c/Program Files/Blender Foundation/Blender 5.1/blender.exe"; T=$(cygpath -m "$TEMP")/hm-street; mkdir -p "$T"; V=$1; H=$2; N=$3; shift 3
"$BL" -b --factory-startup -P tools/art/street.py -- "textures" "$(cygpath -m "$TEMP")/hm-woods" "$T" $V $H $N </dev/null 2>&1 | grep -v "^Fra\|^Saved\|^ Time\|^$\|^Blender\|Read prefs" | tail -30
for g in "$@"; do python -B tools/art/streetpack.py look "$T/$V${SNOW:+-snow}.npz" "$T/$V${SNOW:+-snow}-$g.jpg" $g; done
