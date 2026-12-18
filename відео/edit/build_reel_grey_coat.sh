#!/bin/sh
# ANDRE TAN reel: long grey-taupe coat, avenue crossing + carousel, ~10 s, without sound.
# Run: sh build_reel_grey_coat.sh  (from any folder)
# Every shot is matched on the COAT FABRIC (colour + brightness), then one shared look is applied.
cd "$(dirname "$0")/.." || exit 1

# file start duration | coat patch: time x y w h (reframed shot scaled to 360x640) | reframe: zoom x y (1 0 0 = full frame)
CLIPS="A001_12051459_D182 6.7 1.45 6.8 178 355 80 120 1.2 .12 .14
A001_12051459_D183 8.3 1.3 9.0 140 520 100 80 1.15 0 .13
A001_12051459_D182 11.05 1.4 11.6 100 485 70 100 1 0 0
A001_12051459_D183 0.55 0.85 1.1 108 400 34 140 1 0 0
A001_12051459_D182 13.0 1.4 13.6 130 410 85 130 1 0 0
A001_12051459_D183 10.9 1.4 11.4 112 345 65 160 1 0 0
A001_12051459_D182 15.85 2.1 16.4 140 388 95 105 1.25 .12 .18"

WHITE="126 118 111"  # coat colour in every shot: soft grey-taupe
EXP=0.8             # how far to match blouse brightness (0..1)
WB=0.8              # how far to neutralise its colour cast (0..1; higher = warmer background)

LOOK="curves=all='0/0.01 0.12/0.085 0.5/0.50 0.8/0.83 1/0.98',\
huesaturation=colors=g+c:saturation=-0.6,\
huesaturation=colors=b:saturation=-0.45,\
eq=saturation=0.9,\
colorbalance=rh=0.01:bh=-0.01,\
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
  echo "shot $n: $f.mov @ $s  coat=($FAB)"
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
  edit/andretan_reel_grey_coat.mp4
