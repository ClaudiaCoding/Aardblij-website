#!/usr/bin/env bash
# Aardblij Workshops · kerst-reel in duistere anime-stijl (1080 × 1920, 30 fps, zonder geluid)
# Een knipoog: zwart-wit met alleen rood, korrel, harde flitsen en zooms, gotische letters.
#
# Bron: de map met IMG_1628/1642/1658/1660.MP4, IMG_1649.JPEG en kat-tafel.jpg
# Gebruik (vanuit de hoofdmap van de site):
#   node tools/media/render.js instagram/kerst-reel-duister/lagen.html
#   bash instagram/kerst-reel-duister/maak-reel.sh "/pad/naar/iCloud Photos"
#
# Uitkomst: instagram/kerst-reel-duister/kerst-reel-duister.mp4 (geen geluid, geen metadata).
# De filmkorrel verandert elk beeld; daarom is de bitrate begrensd (anders wordt het bestand > 100 MB).
set -euo pipefail
BRON="${1:?Geef de map met de foto's en video's mee}"
HIER="$(cd "$(dirname "$0")" && pwd)"
STER="$HIER/../kerst-reel/ster.png"
UIT="$HIER/kerst-reel-duister.mp4"

V="scale=1080:1920:flags=lanczos,setsar=1,fps=30"
# Langzaam (of snel) inzoomen op video; $1 = zoom per beeld
push() { echo "$V,scale=2160:3840:flags=bicubic,zoompan=z='1+$1*in':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1080x1920:fps=30,setsar=1"; }
# Foto: bijsnijden tot 9:16 en inzoomen; $1 = aantal beelden, $2 = zoom per beeld
still() { echo "scale=-2:3840:flags=lanczos,crop=2160:3840,zoompan=z='1+$2*on':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=$1:s=1080x1920:fps=30,setsar=1"; }

# Kleur: alles zwart-wit en koel, alleen echt rood blijft over; hard contrast, vignet en korrel
G="colorhold=color=0xc4161c:similarity=0.13:blend=0.08,eq=contrast=1.3:gamma=1.15:saturation=1.4,colorbalance=rs=-0.06:bs=0.10:rm=-0.04:gm=0.01:bm=0.05,vignette=PI/4.5,noise=alls=14:allf=t"
# Helemaal rood (voor het gezicht)
R="hue=s=0,eq=contrast=1.45:gamma=1.35,lutrgb=r='val':g='val*0.22':b='val*0.2',vignette=PI/4.5,noise=alls=14:allf=t"
# Inslag: drie beelden negatief
N="hue=s=0,negate,eq=contrast=2"
FLITS="fade=in:st=0:d=0.15:color=white"
TEKST="format=rgba,fade=in:st=0:d=0.25:alpha=1"

# Twinkelend wit sterretje (zelfde beweging als in de gewone kerst-reel)
twinkel() {
  local G="sin(2*PI*T/$1+$2)" K
  K="(1+0.08*$G)"
  echo "format=rgba,geq=r=255:g=255:b=255:a='alpha(120+(X-120)/$K\\,120+(Y-120)/$K)*(0.8+0.2*$G)',scale=120:120:flags=lanczos"
}

# Volgorde en duur (harde cuts)
#  0 zwarte kaart: Eerste regel             2,5 s
#  1 kat tussen het lint (flits, zoom)      1,7 s
#  2 kerstballen + Merry Christmas          3,5 s
#  3 lijmen + Tweede regel                  2,5 s
#  4 foto: bijna klaar (snelle zoom)        1,5 s
#  5 inslag (negatief)                      0,1 s
#  6 krans voor het gezicht, rood + tekst   1,5 s
#  7 foto: kat onder de tafel + tekst       2,5 s
#  8 slot met twinkelende sterretjes        8,0 s
ffmpeg -v error -stats -y \
  -loop 1 -framerate 30 -t 2.5 -i "$HIER/regel1.png" \
  -ss 0.5 -t 1.7 -i "$BRON/IMG_1628.MP4" \
  -ss 0.0 -t 3.5 -i "$BRON/IMG_1658.MP4" \
  -ss 1.0 -t 2.5 -i "$BRON/IMG_1642.MP4" \
  -i "$BRON/IMG_1649.JPEG" \
  -ss 4.3 -t 0.1 -i "$BRON/IMG_1660.MP4" \
  -ss 4.3 -t 1.5 -i "$BRON/IMG_1660.MP4" \
  -i "$BRON/kat-tafel.jpg" \
  -loop 1 -framerate 30 -t 8.0 -i "$HIER/slot-basis.png" \
  -loop 1 -framerate 30 -t 3.5 -i "$HIER/titel.png" \
  -loop 1 -framerate 30 -t 2.5 -i "$HIER/regel2.png" \
  -loop 1 -framerate 30 -t 1.5 -i "$HIER/plan.png" \
  -loop 1 -framerate 30 -t 2.5 -i "$HIER/getuige.png" \
  -loop 1 -framerate 30 -t 8.0 -i "$STER" \
  -filter_complex "
    [0:v]$V,noise=alls=10:allf=t,fade=in:st=0:d=0.6,format=yuv420p[s0];
    [1:v]$(push 0.0025),$G,$FLITS,format=yuv420p[s1];
    [9:v]$TEKST[t2];[2:v]$(push 0.0012),$G,$FLITS[a2];[a2][t2]overlay=format=auto:shortest=1,format=yuv420p[s2];
    [10:v]$TEKST[t3];[3:v]$(push 0.0015),$G[a3];[a3][t3]overlay=format=auto:shortest=1,format=yuv420p[s3];
    [4:v]$(still 45 0.006),$G,format=yuv420p[s4];
    [5:v]$V,$N,format=yuv420p[s5];
    [11:v]$TEKST[t6];[6:v]$(push 0.006),$R,$FLITS[a6];[a6][t6]overlay=format=auto:shortest=1,format=yuv420p[s6];
    [12:v]$TEKST[t7];[7:v]crop=956:1700:330:300,$(still 75 0.0015),$G[a7];[a7][t7]overlay=format=auto:shortest=1,format=yuv420p[s7];
    [13:v]split[st1][st2];
    [st1]$(twinkel 1.6 0)[sa];
    [st2]$(twinkel 2.1 1.5)[sb];
    [8:v]$V,noise=alls=8:allf=t[b8];
    [b8][sa]overlay=660:330:format=auto[b9];
    [b9][sb]overlay=300:580:format=auto,fade=in:st=0:d=0.6,fade=out:st=7.2:d=0.8,format=yuv420p[s8];
    [s0][s1][s2][s3][s4][s5][s6][s7][s8]concat=n=9:v=1:a=0,format=yuv420p[uit]
  " \
  -map "[uit]" -an -map_metadata -1 -map_chapters -1 \
  -c:v libx264 -preset slow -crf 21 -maxrate 10M -bufsize 20M -profile:v high -pix_fmt yuv420p -movflags +faststart \
  "$UIT"

echo "Klaar: $UIT"
