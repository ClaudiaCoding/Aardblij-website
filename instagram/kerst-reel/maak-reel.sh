#!/usr/bin/env bash
# Aardblij Workshops · kerst-reel (1080 × 1920, 30 fps, zonder geluid)
#
# Bron: de map met IMG_1628/1642/1658/1660.MP4, IMG_1649.JPEG en kat-tafel.jpg
# Gebruik (vanuit de hoofdmap van de site):
#   node tools/media/render.js instagram/kerst-reel/lagen.html      # lagen titel.png, slot-basis.png en ster.png
#   bash instagram/kerst-reel/maak-reel.sh "/pad/naar/iCloud Photos"  # map met de IMG_....MP4/JPEG
#
# Uitkomst: instagram/kerst-reel/kerst-reel.mp4 (geen geluid, geen metadata).
set -euo pipefail
BRON="${1:?Geef de map met de foto's en video's mee}"
HIER="$(cd "$(dirname "$0")" && pwd)"
UIT="$HIER/kerst-reel.mp4"

V="scale=1080:1920:flags=lanczos,setsar=1,fps=30,format=yuv420p"
# Stilstaande foto: bijsnijden tot 9:16 en snel iets inzoomen ($1 = aantal beelden bij 30 fps)
still() { echo "scale=-2:3840:flags=lanczos,crop=2160:3840,zoompan=z='1+0.0015*on':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=$1:s=1080x1920:fps=30,setsar=1,format=yuv420p"; }

# Twinkelend sterretje op het slot: ster.png (240 px, sterretje 192 px) wordt zacht groter en
# kleiner (± 8%) en lichter en donkerder (60–100%), en dan verkleind tot 96 px zoals op het slot.
# $1 = duur van één twinkeling (s), $2 = verschuiving zodat de twee sterretjes niet gelijk lopen.
twinkel() {
  local G="sin(2*PI*T/$1+$2)" K
  K="(1+0.08*$G)"
  echo "format=rgba,geq=r=242:g=194:b=48:a='alpha(120+(X-120)/$K\,120+(Y-120)/$K)*(0.8+0.2*$G)',scale=120:120:flags=lanczos"
}

# Kleur per shot: lichter (gemiddelde helderheid gelijk getrokken) en iets meer verzadiging,
# zodat alle shots even licht en even kleurrijk ogen. Het slot blijft zoals het is.
K0="eq=gamma=1.127:saturation=1.25"   # kat tussen het lint
K1="eq=gamma=1.181:saturation=1.05"   # kerstballen
K2="eq=gamma=1.224:saturation=1.20"   # lijmen
K3="eq=gamma=1.216:saturation=1.12"   # foto: bijna klaar
K4="eq=gamma=1.228:saturation=1.18"   # krans voor het gezicht
K5="eq=gamma=1.087:saturation=1.08"   # foto: kat onder de tafel

# Volgorde en duur (harde cuts)
#  0 kat tussen het lint             1,7 s
#  1 kerstballen dichtbij + titel    3,5 s
#  2 lijmen                          2,5 s
#  3 foto: bijna klaar               1,5 s
#  4 de krans voor het gezicht       1,5 s
#  5 foto: kat onder de tafel        2,5 s (uitgesneden, minder huis in beeld)
#  6 slot op bosgroen               10,0 s
ffmpeg -v error -stats -y \
  -ss 0.5 -t 1.7 -i "$BRON/IMG_1628.MP4" \
  -ss 0.0 -t 3.5 -i "$BRON/IMG_1658.MP4" \
  -ss 1.0 -t 2.5 -i "$BRON/IMG_1642.MP4" \
  -i "$BRON/IMG_1649.JPEG" \
  -ss 4.3 -t 1.5 -i "$BRON/IMG_1660.MP4" \
  -i "$BRON/kat-tafel.jpg" \
  -loop 1 -framerate 30 -t 10.0 -i "$HIER/slot-basis.png" \
  -loop 1 -framerate 30 -t 3.5 -i "$HIER/titel.png" \
  -loop 1 -framerate 30 -t 10.0 -i "$HIER/ster.png" \
  -filter_complex "
    [7:v]format=rgba,fade=in:st=0:d=0.2:alpha=1[tt];
    [0:v]$V,$K0[s0];
    [1:v]$V,$K1[a1];[a1][tt]overlay=format=auto:shortest=1,format=yuv420p[s1];
    [2:v]$V,$K2[s2];
    [3:v]$(still 45),$K3[s3];
    [4:v]$V,$K4[s4];
    [5:v]crop=956:1700:330:300,$(still 75),$K5[s5];
    [8:v]split[st1][st2];
    [st1]$(twinkel 1.6 0)[sa];
    [st2]$(twinkel 2.1 1.5)[sb];
    [6:v]$V[b6];
    [b6][sa]overlay=702:302:format=auto[b7];
    [b7][sb]overlay=248:606:format=auto,format=yuv420p[s6];
    [s0][s1][s2][s3][s4][s5][s6]concat=n=7:v=1:a=0,format=yuv420p[uit]
  " \
  -map "[uit]" -an -map_metadata -1 -map_chapters -1 \
  -c:v libx264 -preset slow -crf 20 -profile:v high -pix_fmt yuv420p -movflags +faststart \
  "$UIT"

echo "Klaar: $UIT"
