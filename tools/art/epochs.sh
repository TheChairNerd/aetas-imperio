#!/bin/sh
# The later streets of the title, fine and in both views: sh tools/art/epochs.sh <raw folder> <blocks folder> <samples> <view:epoch ...>
# "wide:medieval" and "wide:medieval-snow" are the first street. Two at a time; what is there already is left alone.
BL="/c/Program Files/Blender Foundation/Blender 5.1/blender.exe"; RAW=$1; export BLK=$2 LAYERS="${LAYERS:-$2/../layers}"; N=$3; shift 3; mkdir -p "$RAW"; T=$(cygpath -m "$TEMP")
one() { v=${1%%:*}; e=${1#*:}; case $v in wide) h=1280;; *) h=1800;; esac; out="$RAW/$e-$v.npz"; f=tools/art/epochs.py
  case $e in medieval) out="$RAW/$v.npz"; f=tools/art/street.py;; medieval-snow) out="$RAW/$v-snow.npz"; f=tools/art/street.py; export SNOW=1;; *) export EPOCH=$e;; esac
  [ -f "$out" ] && return; "$BL" -b --factory-startup -P $f -- "textures" "$T/hm-woods" "$RAW" $v $h $N </dev/null > "$RAW/$e-$v.log" 2>&1; [ -f "$out" ] && echo "$e $v $(grep -o 'done in.*' "$RAW/$e-$v.log" | tail -1)" || { echo "$e $v FAILED"; grep -v '^Fra\|^Saved' "$RAW/$e-$v.log" | tail -5; }; }
while [ $# -gt 0 ]; do one $1 & [ $# -gt 1 ] && one $2 & wait; shift; [ $# -gt 0 ] && shift; done
