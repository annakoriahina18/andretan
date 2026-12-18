#!/bin/sh
# ANDRE TAN reel: varied angles, details and poses, ~14.7 s, without sound.
# Run: sh build_reel.sh  (from any folder)
# 1) each shot is measured and matched (white balance by frame, exposure by the black fabric),
# 2) one shared look is applied to the whole edit.
cd "$(dirname "$0")/.." || exit 1

# file start duration | fabric patch: time x y w h (frame scaled to 360x640)
CLIPS="6 4.25 1.0 4.75 150 300 22 35
3 4.1 1.8 5.0 85 470 60 80
1 40.75 1.5 41.5 140 300 45 150
1 47.0 1.6 47.8 100 300 60 50
4 18.0 1.5 18.7 162 430 25 80
1 21.6 1.3 22.2 125 290 50 60
3 11.5 1.4 12.2 185 470 45 70
2 6.0 1.5 6.7 85 470 25 50
1 43.5 1.1 44.0 115 360 40 50
6 14.0 2.0 15.0 140 340 60 50"

WB_STRENGTH=0.6    # how far to pull each shot's colour cast to neutral (0..1)
FABRIC_TARGET=52   # brightness of the black fabric in every shot (0..255)

# shared look: muted palette, deep but readable blacks for the black fabric,
# warm highlights / neutral-cool shadows, fabric texture, vignette, fine grain
LOOK="curves=all='0/0.02 0.15/0.135 0.5/0.53 0.82/0.87 1/0.985',\
colorbalance=rs=-0.02:bs=0.02:rh=0.03:gh=0.01:bh=-0.03,\
eq=saturation=0.68,\
unsharp=5:5:0.45:5:5:0,\
vignette=angle=PI/8,\
noise=alls=3:allf=t"

IN=""; FC=""; CAT=""; n=0; TOTAL=0
while read f s d pt px py pw ph; do
  RGB=$(ffmpeg -nostdin -v error -ss $s -t $d -i $f.mov -vf "fps=4,scale=1:1:flags=area,format=rgb24" -f rawvideo - \
        | od -An -tu1 -v | tr -s ' ' '\n' | grep -v '^$' \
        | awk '{a[NR%3]+=$1;c++} END{k=c/3; print a[1]/k, a[2]/k, a[0]/k}')
  FAB=$(ffmpeg -nostdin -v error -ss $pt -i $f.mov -frames:v 1 -vf "scale=360:640,crop=$pw:$ph:$px:$py,scale=1:1:flags=area,format=rgb24" -f rawvideo - \
        | od -An -tu1 -v | awk '{print 0.2126*$1+0.7152*$2+0.0722*$3}')
  MATCH=$(echo $RGB | awk -v ws=$WB_STRENGTH -v T=$FABRIC_TARGET -v F=$FAB '{
    R=$1; G=$2; B=$3; L=0.2126*R+0.7152*G+0.0722*B;
    gr=(L/R)^ws; gg=(L/G)^ws; gb=(L/B)^ws;
    gam=log(F/255)/log(T/255); if(gam<0.8)gam=0.8; if(gam>1.35)gam=1.35;
    printf "colorchannelmixer=rr=%.4f:gg=%.4f:bb=%.4f,eq=gamma=%.4f", gr, gg, gb, gam }')
  echo "shot $n: $f.mov @ $s  fabric=$FAB  -> $MATCH"
  IN="$IN -ss $s -t $d -i $f.mov"
  FC="$FC[$n:v]scale=1080:1920,setsar=1,fps=24,settb=1/24,setpts=PTS-STARTPTS,$MATCH[v$n];"
  CAT="$CAT[v$n]"; n=$((n+1)); TOTAL=$(awk "BEGIN{print $TOTAL + $d}")
done <<L
$CLIPS
L
FO=$(awk "BEGIN{print $TOTAL - 0.5}")
echo "total: $TOTAL s"

ffmpeg -nostdin -v error -stats -y $IN -filter_complex "${FC}${CAT}concat=n=$n:v=1:a=0,$LOOK,fade=t=out:st=$FO:d=0.5,format=yuv420p[out]" \
  -map "[out]" -an -c:v libx264 -preset slow -crf 16 -profile:v high -pix_fmt yuv420p \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 -movflags +faststart \
  edit/andretan_reel_v3_mix.mp4
