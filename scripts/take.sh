#!/bin/sh
# take.sh <name>: the newest Chrome screenshot → art_raw/anim_<name>.png → src/art strip of 5.
set -e
f=$(ls -t /var/folders/sj/tm_s3gh557j_wn2jxn7bwwfh0000gn/T/claude-chrome-screenshots-*/screenshot-* | head -1)
ext=${f##*.}
cp "$f" "art_raw/anim_$1.$ext"
python3 scripts/cut_sheet.py "art_raw/anim_$1.$ext" "anim_$1" --strip 5 --height 80
