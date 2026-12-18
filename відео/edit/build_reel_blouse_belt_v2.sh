#!/bin/sh
# ANDRE TAN reel: the ruffle-collar blouse with the black belt is the hero, ~12 s, without sound.
# Same cut rhythm and look as andretan_reel_blouse.
# Run: sh build_reel_blouse_belt_v2.sh  (from any folder)
# Every shot is matched on the WHITE BLOUSE (colour + brightness), then one shared look is applied.
cd "$(dirname "$0")/.." || exit 1

# file start duration | blouse patch: time x y w h (reframed shot scaled to 360x640) | reframe: zoom x y (1 0 0 = full frame)
CLIPS="A001_12051316_D166 2.8 1.6 3.2 140 245 70 60 1.3 .23 .2
A001_12051329_D171 5.4 1.5 6.0 130 395 60 60 1 0 0
A001_12051319_D167 23.55 1.25 23.9 90 420 80 70 1 0 0
A001_12051329_D171 31.3 1.7 32.04 140 285 60 70 1 0 0
A001_12051320_D168 2.68 1.1 3.0 195 300 50 60 1.2 .167 .08
A001_12051329_D171 24.25 1.3 24.6 110 330 80 60 1 0 0
A001_12051316_D166 13.45 1.15 13.6 85 310 50 60 1.12 0 .06
A001_12051329_D171 7.4 2.1 7.95 112 225 55 45 1 0 0"

WHITE="196 194 190"  # blouse colour in every shot: clean, slightly warm white
EXP=0.92             # how far to match blouse brightness (0..1)
WB=0.72              # how far to neutralise its colour cast (0..1; higher = warmer background)

LOOK="curves=all='0/0.01 0.12/0.085 0.5/0.49 0.8/0.82 1/0.98',\
huesaturation=colors=g+c:saturation=-0.65,\
huesaturation=colors=y:saturation=-0.28,\
eq=saturation=0.82,\
colorbalance=rh=0.015:bh=-0.015,\
unsharp=5:5:0.35:5:5:0,\
vignette=angle=PI/8,\
noise=alls=3:allf=t"

IN=""; FC=""; CAT=""; n=0; TOTAL=0
while read f s d pt px py pw ph z zx zy; do
  CROP="crop=iw/$z:ih/$z:iw*$zx:ih*$zy"
  FAB=$(ffmpeg -nostdin -v error -ss $pt -i $f.mov -frames:v 1 -vf "$CROP,scale=360:640,crop=$pw:$ph:$px:$py,scale=1:1:flags=area,format=rgb24" -f rawvideo - | od -An -tu1 -v)
  MATCH=$(echo $FAB $WHITE | awk -v e=$EXP -v w=$WB '{
    l=0.2126*$1+0.7152*$2+0.0722*$3; t=0.2126*$4+0.7152*$5+0.0722*$6;
    for(i=1;i<=3;i++){ x[i]=$i/255; y[i]=x[i]*((t/l)^e)*((($(i+3)/t)/($i/l))^w) }
    printf "curves=interp=pchip:r='"'0/0 %.4f/%.4f 1/1'"':g='"'0/0 %.4f/%.4f 1/1'"':b='"'0/0 %.4f/%.4f 1/1'"'", x[1],y[1],x[2],y[2],x[3],y[3] }')
  echo "shot $n: $f.mov @ $s  blouse=($FAB)"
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
  edit/andretan_reel_blouse_belt_v2.mp4
