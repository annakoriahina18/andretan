#!/bin/sh
# ANDRE TAN reel: confident walking only, ~13.75 s, without sound.
# Run: sh build_reel.sh  (from any folder)
# 1) each shot is measured and matched (white balance + exposure) to a common base,
# 2) one shared look is applied to the whole edit.
cd "$(dirname "$0")/.." || exit 1

# file start duration
CLIPS="1 0.0 1.5
1 21.4 1.7
1 3.1 1.3
5 1.25 1.5
6 4.25 1.0
5 12.85 1.25
5 8.0 1.5
5 23.95 1.25
6 14.0 2.25"

WB_STRENGTH=0.6    # how far to pull each shot's colour cast to neutral (0..1)
EXP_TARGET=118     # common average brightness (0..255)
EXP_STRENGTH=0.75  # how far to pull exposure to the target (0..1)

# shared look: muted palette, deep but readable blacks for the black fabric,
# warm highlights / neutral-cool shadows, fabric texture, vignette, fine grain
LOOK="curves=all='0/0.03 0.15/0.12 0.5/0.5 0.82/0.85 1/0.96',\
colorbalance=rs=-0.02:bs=0.02:rh=0.03:gh=0.01:bh=-0.03,\
eq=saturation=0.68,\
unsharp=5:5:0.45:5:5:0,\
vignette=angle=PI/5.5,\
noise=alls=3:allf=t"

IN=""; FC=""; CAT=""; n=0; TOTAL=0
while read f s d; do
  RGB=$(ffmpeg -nostdin -v error -ss $s -t $d -i $f.mov -vf "fps=4,scale=1:1:flags=area,format=rgb24" -f rawvideo - \
        | od -An -tu1 -v | tr -s ' ' '\n' | grep -v '^$' \
        | awk '{a[NR%3]+=$1;c++} END{k=c/3; print a[1]/k, a[2]/k, a[0]/k}')
  MATCH=$(echo $RGB | awk -v ws=$WB_STRENGTH -v T=$EXP_TARGET -v es=$EXP_STRENGTH '{
    R=$1; G=$2; B=$3; L=0.2126*R+0.7152*G+0.0722*B;
    gr=(L/R)^ws; gg=(L/G)^ws; gb=(L/B)^ws;
    Tp=L*(T/L)^es; gam=log(L/255)/log(Tp/255); if(gam<0.85)gam=0.85; if(gam>1.35)gam=1.35;
    printf "colorchannelmixer=rr=%.4f:gg=%.4f:bb=%.4f,eq=gamma=%.4f", gr, gg, gb, gam }')
  echo "shot $n: $f.mov @ $s  rgb=($RGB)  -> $MATCH"
  IN="$IN -ss $s -t $d -i $f.mov"
  FC="$FC[$n:v]scale=1080:1920,setsar=1,fps=24,settb=1/24,setpts=PTS-STARTPTS,$MATCH[v$n];"
  CAT="$CAT[v$n]"; n=$((n+1)); TOTAL=$(awk "BEGIN{print $TOTAL + $d}")
done <<L
$CLIPS
L
FO=$(awk "BEGIN{print $TOTAL - 0.5}")
echo "total: $TOTAL s"

ffmpeg -nostdin -v error -stats -y $IN -filter_complex "${FC}${CAT}concat=n=$n:v=1:a=0,$LOOK,fade=t=in:st=0:d=0.3,fade=t=out:st=$FO:d=0.5,format=yuv420p[out]" \
  -map "[out]" -an -c:v libx264 -preset slow -crf 16 -profile:v high -pix_fmt yuv420p \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 -movflags +faststart \
  edit/andretan_reel_v2_walk.mp4
