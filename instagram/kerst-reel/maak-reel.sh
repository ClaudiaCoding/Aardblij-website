#!/usr/bin/env bash
# Aardblij Workshops · kerst-reel (1080 × 1920, 30 fps, zonder geluid)
#
# Gebruik (vanuit de hoofdmap van de site):
#   node tools/media/render.js instagram/kerst-reel/lagen.html      # tekstlagen titel.png en slot.png
#   bash instagram/kerst-reel/maak-reel.sh "/pad/naar/iCloud Photos"  # map met de IMG_....MP4/JPEG
#
# Uitkomst: instagram/kerst-reel/kerst-reel.mp4 (geen geluid, geen metadata).
set -euo pipefail
BRON="${1:?Geef de map met de foto's en video's mee}"
HIER="$(cd "$(dirname "$0")" && pwd)"
UIT="$HIER/kerst-reel.mp4"

X=0.4                         # duur van elke overgang (s)
V="scale=1080:1920:flags=lanczos,setsar=1,fps=30,format=yuv420p"
# Stilstaande foto: bijsnijden tot 9:16 en langzaam inzoomen (2,8 s)
still() { echo "scale=-2:3840:flags=lanczos,crop=2160:3840,zoompan=z='1+0.07*on/84':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=84:s=1080x1920:fps=30,setsar=1,format=yuv420p"; }

# Volgorde en duur van de stukken
#  0 kerstballen dichtbij + titel   4,0 s
#  1 kat tussen het lint            3,0 s
#  2 aan tafel met de ballen        3,0 s
#  3 lijmen                         3,0 s
#  4 foto: bijna klaar              2,8 s
#  5 de krans voor het gezicht      3,2 s
#  6 foto: krans in de vensterbank  2,8 s
#  7 slot op bosgroen               4,0 s
D=(4.0 3.0 3.0 3.0 2.8 3.2 2.8 4.0)
OFF=(); t=0
for i in 0 1 2 3 4 5 6; do t=$(echo "$t + ${D[$i]} - $X" | bc); OFF+=("$t"); done

ffmpeg -v error -stats -y \
  -ss 0.0 -t 4.0 -i "$BRON/IMG_1658.MP4" \
  -ss 0.0 -t 3.0 -i "$BRON/IMG_1628.MP4" \
  -ss 7.0 -t 3.0 -i "$BRON/IMG_1628.MP4" \
  -ss 1.0 -t 3.0 -i "$BRON/IMG_1642.MP4" \
  -i "$BRON/IMG_1649.JPEG" \
  -ss 3.8 -t 3.2 -i "$BRON/IMG_1660.MP4" \
  -i "$BRON/IMG_1641.JPEG" \
  -loop 1 -framerate 30 -t 4.0 -i "$HIER/slot.png" \
  -loop 1 -framerate 30 -t 4.0 -i "$HIER/titel.png" \
  -filter_complex "
    [8:v]format=rgba,fade=in:st=0:d=0.5:alpha=1,fade=out:st=3.25:d=0.35:alpha=1[tt];
    [0:v]$V[a0];[a0][tt]overlay=format=auto,format=yuv420p[s0];
    [1:v]$V[s1];
    [2:v]$V[s2];
    [3:v]$V[s3];
    [4:v]$(still)[s4];
    [5:v]$V[s5];
    [6:v]$(still)[s6];
    [7:v]$V[s7];
    [s0][s1]xfade=transition=fade:duration=$X:offset=${OFF[0]}[x1];
    [x1][s2]xfade=transition=fade:duration=$X:offset=${OFF[1]}[x2];
    [x2][s3]xfade=transition=fade:duration=$X:offset=${OFF[2]}[x3];
    [x3][s4]xfade=transition=fade:duration=$X:offset=${OFF[3]}[x4];
    [x4][s5]xfade=transition=fade:duration=$X:offset=${OFF[4]}[x5];
    [x5][s6]xfade=transition=fade:duration=$X:offset=${OFF[5]}[x6];
    [x6][s7]xfade=transition=fade:duration=$X:offset=${OFF[6]},format=yuv420p[uit]
  " \
  -map "[uit]" -an -map_metadata -1 -map_chapters -1 \
  -c:v libx264 -preset slow -crf 20 -profile:v high -pix_fmt yuv420p -movflags +faststart \
  "$UIT"

echo "Klaar: $UIT"
