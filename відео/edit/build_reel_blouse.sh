#!/bin/sh
# ANDRE TAN reel: white bow blouse + pearl-stripe trousers, ~14 s, without sound.
# Run: sh build_reel_blouse.sh  (from any folder)
# Every shot is matched on the WHITE BLOUSE (colour + brightness), then one shared look is applied.
cd "$(dirname "$0")/.." || exit 1

# file start duration | blouse patch: time x y w h (frame scaled to 360x640)
CLIPS="ц 2.3 1.6 3.0 135 405 65 25
й 23.8 1.3 24.5 170 480 90 70
й 32.9 1.5 33.6 10 410 45 40
у 21.65 1.75 21.9 60 320 180 90
й 26.3 1.0 27.0 140 400 45 60
е 8.8 1.3 9.4 160 300 30 60
н 8.0 1.4 8.6 150 440 110 50
н 16.6 1.5 17.6 100 300 50 80
н 29.4 2.5 30.4 115 395 80 35"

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
while read f s d pt px py pw ph; do
  FAB=$(ffmpeg -nostdin -v error -ss $pt -i $f.mov -frames:v 1 -vf "scale=360:640,crop=$pw:$ph:$px:$py,scale=1:1:flags=area,format=rgb24" -f rawvideo - | od -An -tu1 -v)
  MATCH=$(echo $FAB $WHITE | awk -v e=$EXP -v w=$WB '{
    l=0.2126*$1+0.7152*$2+0.0722*$3; t=0.2126*$4+0.7152*$5+0.0722*$6;
    for(i=1;i<=3;i++){ x[i]=$i/255; y[i]=x[i]*((t/l)^e)*((($(i+3)/t)/($i/l))^w) }
    printf "curves=interp=pchip:r='"'0/0 %.4f/%.4f 1/1'"':g='"'0/0 %.4f/%.4f 1/1'"':b='"'0/0 %.4f/%.4f 1/1'"'", x[1],y[1],x[2],y[2],x[3],y[3] }')
  echo "shot $n: $f.mov @ $s  blouse=($FAB)"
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
  edit/andretan_reel_blouse.mp4
