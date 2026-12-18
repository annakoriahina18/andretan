#!/bin/sh
# ANDRE TAN reel: long black tailored piece with lace back and pearls, ~13.1 s, without sound.
# Run: sh build_reel_pearl.sh  (from any folder)
# Exposure is matched on the BLACK FABRIC, white balance on the PEARLS, then one shared look.
cd "$(dirname "$0")/.." || exit 1

# file start duration | fabric patch: time x y w h (frame scaled to 360x640) | white balance gains r g b | shadow cool->neutral
CLIPS="A001_12051243_D152 31.4 1.0 31.3 150 460 90 100 1.02 1 0.99 0.01
A001_12051243_D153 1.6 1.3 2.6 120 530 90 90 1.02 1 1 0
A001_12051244_D155 3.1 1.7 3.4 280 380 60 130 1.11 1 0.93 0.02
A001_12051404_D173 11.0 1.9 12.8 175 400 80 160 1.04 0.99 0.97 0.04
A001_12051404_D173 33.7 1.4 34.4 115 450 80 150 1.04 0.99 0.97 0.045
A001_12051404_D173 20.2 1.9 20.8 255 380 50 130 1.04 0.99 0.97 0.045
A001_12051404_D173 44.6 1.5 45.2 140 420 90 140 1.04 0.99 0.97 0.05
A001_12051404_D173 23.6 2.4 25.0 140 420 45 70 1.04 0.99 0.97 0.045"

FABRIC=36   # brightness of the black fabric in every shot (0..255)

LOOK="curves=all='0/0.01 0.14/0.125 0.5/0.53 0.8/0.87 1/1',\
huesaturation=colors=g+c+b:saturation=-0.4,\
huesaturation=colors=y:saturation=-0.25,\
eq=saturation=0.84,\
colorbalance=rh=0.02:bh=-0.02,\
unsharp=5:5:0.4:5:5:0,\
vignette=angle=PI/10,\
noise=alls=3:allf=t"

IN=""; FC=""; CAT=""; n=0; TOTAL=0
while read f s d pt px py pw ph wr wg wb sh; do
  F=$(ffmpeg -nostdin -v error -ss $pt -i $f.mov -frames:v 1 -vf "scale=360:640,crop=$pw:$ph:$px:$py,scale=1:1:flags=area,format=rgb24" -f rawvideo - | od -An -tu1 -v | awk '{print 0.2126*$1+0.7152*$2+0.0722*$3}')
  G=$(awk "BEGIN{g=log($F/255)/log($FABRIC/255); if(g<0.85)g=0.85; if(g>1.3)g=1.3; printf \"%.4f\",g}")
  M="colorchannelmixer=rr=$wr:gg=$wg:bb=$wb,colorbalance=rs=$sh:bs=-$sh,eq=gamma=$G"
  echo "shot $n: $f @ $s  fabric=$F gamma=$G"
  IN="$IN -ss $s -t $d -i $f.mov"
  FC="$FC[$n:v]scale=1080:1920,setsar=1,fps=24,settb=1/24,setpts=PTS-STARTPTS,$M[v$n];"
  CAT="$CAT[v$n]"; n=$((n+1)); TOTAL=$(awk "BEGIN{print $TOTAL + $d}")
done <<L
$CLIPS
L
FO=$(awk "BEGIN{print $TOTAL - 0.4}")
echo "total: $TOTAL s"
ffmpeg -nostdin -v error -y $IN -filter_complex "${FC}${CAT}concat=n=$n:v=1:a=0,$LOOK,fade=t=out:st=$FO:d=0.4,format=yuv420p[out]" \
  -map "[out]" -an -c:v libx264 -preset slow -crf 16 -profile:v high -pix_fmt yuv420p \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 -movflags +faststart \
  edit/andretan_reel_pearl.mp4
