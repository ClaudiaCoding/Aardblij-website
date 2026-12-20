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

V="scale=1080:1920:flags=lanczos,setsar=1,fps=30,format=yuv420p"
# Stilstaande foto: bijsnijden tot 9:16 en snel iets inzoomen ($1 = aantal beelden bij 30 fps)
still() { echo "scale=-2:3840:flags=lanczos,crop=2160:3840,zoompan=z='1+0.0015*on':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=$1:s=1080x1920:fps=30,setsar=1,format=yuv420p"; }

# Volgorde en duur (harde cuts, snel tempo)
#  0 kat tussen het lint             0,5 s
#  1 kerstballen dichtbij + titel    2,0 s
#  2 aan tafel met de ballen         1,2 s
#  3 lijmen                          1,2 s
#  4 foto: bijna klaar               1,0 s
#  5 de krans voor het gezicht       1,0 s
#  6 foto: krans in de vensterbank   1,0 s
#  7 slot op bosgroen                3,0 s
ffmpeg -v error -stats -y \
  -ss 0.5 -t 0.5 -i "$BRON/IMG_1628.MP4" \
  -ss 0.0 -t 2.0 -i "$BRON/IMG_1658.MP4" \
  -ss 7.0 -t 1.2 -i "$BRON/IMG_1628.MP4" \
  -ss 1.0 -t 1.2 -i "$BRON/IMG_1642.MP4" \
  -i "$BRON/IMG_1649.JPEG" \
  -ss 4.3 -t 1.0 -i "$BRON/IMG_1660.MP4" \
  -i "$BRON/IMG_1641.JPEG" \
  -loop 1 -framerate 30 -t 3.0 -i "$HIER/slot.png" \
  -loop 1 -framerate 30 -t 2.0 -i "$HIER/titel.png" \
  -filter_complex "
    [8:v]format=rgba,fade=in:st=0:d=0.2:alpha=1[tt];
    [0:v]$V[s0];
    [1:v]$V[a1];[a1][tt]overlay=format=auto:shortest=1,format=yuv420p[s1];
    [2:v]$V[s2];
    [3:v]$V[s3];
    [4:v]$(still 30)[s4];
    [5:v]$V[s5];
    [6:v]$(still 30)[s6];
    [7:v]$V[s7];
    [s0][s1][s2][s3][s4][s5][s6][s7]concat=n=8:v=1:a=0,format=yuv420p[uit]
  " \
  -map "[uit]" -an -map_metadata -1 -map_chapters -1 \
  -c:v libx264 -preset slow -crf 20 -profile:v high -pix_fmt yuv420p -movflags +faststart \
  "$UIT"

echo "Klaar: $UIT"
