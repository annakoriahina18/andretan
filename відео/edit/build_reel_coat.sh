#!/bin/sh
# ANDRE TAN reel: cream cape coat with pearl buttons, ~11.4 s, without sound.
# Run: sh build_reel_coat.sh  (from any folder)
# Every shot is matched on the CREAM COAT (colour + brightness), then one shared look is applied.
cd "$(dirname "$0")/.." || exit 1

# file start duration | coat patch: time x y w h (frame scaled to 360x640) | exposure match 0..1 | haze removal (black point)
CLIPS="в 10.6 1.5 11.4 122 310 30 70 0.7 0.07
в 15.0 1.8 15.8 140 310 90 140 0.7 0.01
ф 2.3 1.5 3.0 110 270 55 70 0.9 0.01
ф 5.1 1.3 5.8 60 420 100 120 0.9 0.01
ф 20.35 2.25 21.4 145 300 55 160 0.9 0.01
ф 31.8 1.6 32.6 115 320 45 90 0.9 0.01
в 23.4 1.4 24.2 180 300 45 120 0.65 0.1"

CREAM="204 196 182"  # coat colour in every shot: warm cream, not green, not yellow
WB=0.8              # how far to correct its colour cast (0..1)

LOOK="curves=all='0/0.01 0.12/0.085 0.5/0.49 0.8/0.82 1/0.98',\
huesaturation=colors=g+c:saturation=-0.65,\
huesaturation=colors=y:saturation=-0.28,\
eq=saturation=0.82,\
colorbalance=rh=0.015:bh=-0.015,\
unsharp=5:5:0.35:5:5:0,\
vignette=angle=PI/8,\
noise=alls=3:allf=t"

IN=""; FC=""; CAT=""; n=0; TOTAL=0
while read f s d pt px py pw ph ex bp; do
  FAB=$(ffmpeg -nostdin -v error -ss $pt -i $f.mov -frames:v 1 -vf "scale=360:640,crop=$pw:$ph:$px:$py,scale=1:1:flags=area,format=rgb24" -f rawvideo - | od -An -tu1 -v)
  MATCH=$(echo $FAB $CREAM | awk -v e=$ex -v h=$bp -v w=$WB '{
    l=0.2126*$1+0.7152*$2+0.0722*$3; t=0.2126*$4+0.7152*$5+0.0722*$6;
    for(i=1;i<=3;i++){ x[i]=$i/255; y[i]=x[i]*((t/l)^e)*((($(i+3)/t)/($i/l))^w) }
    printf "curves=interp=pchip:r='"'0/0 %.4f/0.008 %.4f/%.4f 1/1'"':g='"'0/0 %.4f/0.008 %.4f/%.4f 1/1'"':b='"'0/0 %.4f/0.008 %.4f/%.4f 1/1'"'", h,x[1],y[1],h,x[2],y[2],h,x[3],y[3] }')
  echo "shot $n: $f.mov @ $s  coat=($FAB)"
  IN="$IN -ss $s -t $d -i $f.mov"
  FC="$FC[$n:v]scale=1080:1920,setsar=1,fps=24,settb=1/24,setpts=PTS-STARTPTS,$MATCH[v$n];"
  CAT="$CAT[v$n]"; n=$((n+1)); TOTAL=$(awk "BEGIN{print $TOTAL + $d}")
done <<L
$CLIPS
L
FO=$(awk "BEGIN{print $TOTAL - 0.4}")
echo "total: $TOTAL s"
ffmpeg -nostdin -v error -y $IN -filter_complex "${FC}${CAT}concat=n=$n:v=1:a=0,$LOOK,fade=t=out:st=$FO:d=0.4,format=yuv420p[out]" \
  -map "[out]" -an -c:v libx264 -preset slow -crf 16 -profile:v high -pix_fmt yuv420p \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 -movflags +faststart \
  edit/andretan_reel_coat.mp4
