#!/bin/sh
# ANDRE TAN reel: caramel dress with black lace and feather sleeves, golden carousel, ~10 s, without sound.
# Run: sh build_reel_dress.sh  (from any folder)
# Every shot is matched on the DRESS FABRIC (colour + brightness), then one shared look is applied.
cd "$(dirname "$0")/.." || exit 1

# file start duration | dress patch: time x y w h (reframed shot scaled to 360x640) | reframe: zoom x y (1 0 0 = full frame)
CLIPS="A001_12051451_D177 24.0 1.1 24.4 110 440 75 100 1 0 0
A001_12051452_D178 1.3 1.4 1.8 130 305 48 50 1.25 .1 .2
A001_12051451_D177 13.6 1.4 14.2 126 465 108 100 1 0 0
A001_12051452_D178 6.5 1.6 7.0 117 305 90 90 1.3 .1 .15
A001_12051451_D177 9.6 1.1 10.0 126 415 70 120 1 0 0
A001_12051451_D177 28.0 1.5 28.6 117 345 108 125 1.5 .07 .205
A001_12051452_D178 10.85 1.85 11.9 130 320 80 40 1.3 .12 .2"

# one fixed correction per clip, so the dress is the same warm caramel in both (lace density makes per-shot metering jump)
M177="curves=interp=pchip:r='0/0 0.43/0.485 1/1':g='0/0 0.35/0.355 1/0.985':b='0/0 0.33/0.285 1/0.95'"  # removes the blue-green cast
M178="curves=interp=pchip:r='0/0 0.38/0.50 1/1':g='0/0 0.286/0.375 1/1':b='0/0 0.216/0.295 1/1'"      # lifts the darker clip

LOOK="curves=all='0/0.01 0.12/0.085 0.5/0.50 0.8/0.83 1/0.98',\
huesaturation=colors=g+c:saturation=-0.55,\
huesaturation=colors=b:saturation=-0.45,\
eq=saturation=0.92,\
colorbalance=rh=0.015:bh=-0.015,\
unsharp=5:5:0.35:5:5:0,\
vignette=angle=PI/8,\
noise=alls=3:allf=t"

IN=""; FC=""; CAT=""; n=0; TOTAL=0
while read f s d pt px py pw ph z zx zy; do
  CROP="crop=iw/$z:ih/$z:iw*$zx:ih*$zy"
  case $f in
    *D177) MATCH=$M177;;
    *) MATCH=$M178;;
  esac
  echo "shot $n: $f.mov @ $s"
  IN="$IN -ss $s -t $d -i $f.mov"
  FC="$FC[$n:v]$CROP,scale=1080:1920:flags=lanczos,setsar=1,fps=24,settb=1/24,setpts=PTS-STARTPTS,$MATCH[v$n];"
  CAT="$CAT[v$n]"; n=$((n+1)); TOTAL=$(awk "BEGIN{print $TOTAL + $d}")
done <<L
$CLIPS
L
FO=$(awk "BEGIN{print $TOTAL - 0.4}")
echo "total: $TOTAL s"
ffmpeg -nostdin -v error -y $IN -filter_complex "${FC}${CAT}concat=n=$n:v=1:a=0,$LOOK,fade=t=out:st=$FO:d=0.4,format=yuv420p[out]" \
  -map "[out]" -an -c:v libx264 -preset slow -crf 16 -profile:v high -pix_fmt yuv420p \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 -movflags +faststart \
  edit/andretan_reel_dress.mp4
