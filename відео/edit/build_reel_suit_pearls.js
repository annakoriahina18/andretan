// ANDRE TAN reel: long black suit jacket with an open back and pearl strands. One source clip, natural speed, no sound.
// Run: node build_reel_suit_pearls.js
const { execFileSync } = require('child_process'), path = require('path');
process.chdir(path.join(__dirname, '..'));
const SRC = 'A001_12051227_D143.mov';
// start, duration, reframe [zoom, left, top] as fractions of the frame
const SHOTS = [
  [0.5, 1.5, [1.15, .1, .13]],    // front pose, whole look
  [3.45, 1.25, [1.35, .05, .24]], // back: pearls
  [9.95, 1.4, [1.2, 0, .08]],     // portrait, lapel and shoulder
  [2.15, 1.2, [1.1, .08, .09]],   // turns away
  [8.3, 1.1, [1.3, .1, .12]],     // pearls close
  [5.4, 1.2, [1.4, 0, .28]],   // looks over the shoulder
  [12.2, 1.3, [1.2, .05, .17]],   // finale, arms crossed
];
const MATCH = "colorchannelmixer=rr=1.03:gg=0.975:bb=1.0,eq=gamma=1.12"; // same light in the whole clip, so one correction
const LOOK = "curves=all='0/0.005 0.14/0.115 0.3/0.335 0.5/0.6 0.8/0.89 1/0.99',huesaturation=colors=m+r:saturation=-0.22,huesaturation=colors=m:saturation=-0.4,huesaturation=colors=b+c:saturation=-0.6,huesaturation=colors=g:saturation=-0.35,eq=saturation=0.88,colorbalance=rm=0.01:bm=-0.015:rh=0.015:bh=-0.015,unsharp=5:5:0.4:5:5:0,vignette=angle=PI/9,noise=alls=3:allf=t";
const inputs = []; let fc = '', cat = '', frames = 0;
SHOTS.forEach(([s, D, z], i) => {
  const n = Math.round(D * 24);
  inputs.push('-ss', s, '-t', D + .3, '-i', SRC);
  fc += `[${i}:v]crop=iw/${z[0]}:ih/${z[0]}:iw*${z[1]}:ih*${z[2]},scale=1080:1920:flags=lanczos,setsar=1,fps=24,trim=end_frame=${n},settb=1/24,setpts=N,${MATCH}[v${i}];`;
  cat += `[v${i}]`; frames += n;
});
execFileSync('ffmpeg', ['-v', 'error', '-y', ...inputs, '-filter_complex',
  `${fc}${cat}concat=n=${SHOTS.length}:v=1:a=0,${LOOK},fade=t=out:st=${frames / 24 - .4}:d=0.4,format=yuv420p[out]`,
  '-map', '[out]', '-an', '-r', 24, '-c:v', 'libx264', '-preset', 'slow', '-crf', 16, '-profile:v', 'high',
  '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', 'edit/andretan_reel_suit_pearls.mp4'].map(String), { stdio: 'inherit' });
