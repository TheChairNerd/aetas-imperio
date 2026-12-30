#!/bin/sh
# Grows a set of plants, photographs it in Blender from all eight sides and packs it for the game.
# For the trees of the woods it then takes the photographs from all round (round.js).
#   sh tools/art/plants.sh <empty work folder> <woods|jungle|desert>        BLENDER and PYTHON name the programs when they are not on the path; TURNS=0 for a quick look
set -e; W=$1; SET=$2; HERE=$(cd "$(dirname "$0")" && pwd); B=${BLENDER:-blender}; P=${PYTHON:-python}; TURNS=${TURNS:-0,1,2,3,4,5,6,7}; mkdir -p "$W"
NAMES=$(node -e "console.log(Object.keys(require('$HERE/grow.cjs').SETS['$SET']).join(' '))")
node --max-old-space-size=8000 "$HERE/grow.cjs" "$W" "$SET" $NAMES
TURNS=$TURNS "$B" -b --factory-startup -P "$HERE/woods.py" -- "$W" 512 $NAMES
echo "[\"$(echo $NAMES | sed 's/ /","/g')\"]" > "$W/order.json"
for t in $(echo $TURNS | tr ',' ' '); do "$P" "$HERE/woodpack.py" "$W" "$HERE/../../public" 384 $t "$SET"; done
# The trees of the woods from all round: the names are those that the game already shows this way (add new ones by hand at the first run).
ROUND=round; [ "$SET" = woods ] || ROUND=round-$SET; TREES=${TREES:-$(node -e "console.log(Object.keys(JSON.parse(require('fs').readFileSync('$HERE/../../public/models/$ROUND.json')).trees).join(' '))")}
"$B" -b --factory-startup -P "$HERE/around.py" -- "$W" 320 6 $TREES
"$P" "$HERE/aroundpack.py" "$W" "$HERE/../../public" "$ROUND" 6 $TREES
