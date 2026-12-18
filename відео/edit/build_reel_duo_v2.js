// ANDRE TAN reel: two models, pearl coat + suit with a tie waist and white gloves. Natural speed, no sound.
// Run: node build_reel_duo_v2.js
const { execFileSync } = require('child_process'), path = require('path');
process.chdir(path.join(__dirname, '..'));
const F = { 128: 'A001_12051147_D128', 131: 'A001_12051159_D131', 133: 'A001_12051201_D133' };
// file, start, duration, fabric patch [time,x,y,w,h] in a 360x640 frame
const SHOTS = [ // one golden location, longer moves, natural speed
  [131, 61.85, 1.7, [62.4, 130, 540, 110, 70]],   // opener: pearl back, hands to the hips, push-in
  [131, 15.9, 1.5, [16.6, 228, 385, 30, 110]],   // both turn to camera
  [131, 34.15, 1.4, [34.8, 225, 445, 70, 110]],  // coat walks, suit follows behind
  [131, 36.45, 1.1, [37.0, 200, 375, 45, 140], [1.2, .167, .1]], // suit walks to camera
  [131, 43.85, 1.3, [44.4, 125, 515, 75, 90]],   // hair toss opens the pearls
  [131, 6.4, 1.4, [7.0, 285, 380, 40, 90]],      // both, half length
  [131, 47.05, 1.05, [47.4, 292, 365, 35, 110]], // both, full length
  [131, 56.95, 1.1, [57.4, 80, 535, 100, 80]],   // lifts and drops the hair, lapels
  [131, 17.5, 2.5, [18.4, 225, 405, 70, 130]],   // finale: both turn and walk in
];
const FABRIC = 37;
const LOOK = "curves=all='0/0.01 0.14/0.135 0.3/0.36 0.5/0.62 0.8/0.91 1/1',huesaturation=colors=m+b:saturation=-0.9:strength=4,huesaturation=colors=g+c:saturation=-0.75:strength=2,huesaturation=colors=y:saturation=-0.4,huesaturation=colors=r:saturation=-0.12,eq=saturation=0.86,colorbalance=rm=0.015:bm=-0.01:rh=0.015:bh=-0.015,unsharp=5:5:0.3:5:5:0";
const inputs = []; let fc = '', cat = '', frames = 0;
SHOTS.forEach(([f, s, D, p, z], i) => {
  const b = execFileSync('ffmpeg', ['-v', 'error', '-ss', p[0], '-i', F[f] + '.mov', '-frames:v', 1, '-vf', `scale=360:640,crop=${p[3]}:${p[4]}:${p[1]}:${p[2]},scale=1:1:flags=area,format=rgb24`, '-f', 'rawvideo', '-'].map(String));
  const l = .2126 * b[0] + .7152 * b[1] + .0722 * b[2];
  const g = Math.min(1.17, Math.max(1.04, Math.log(l / 255) / Math.log(FABRIC / 255)));
  // pull the black fabric most of the way to neutral
  const k = c => Math.min(1.1, Math.max(.9, Math.pow(l / c, .35))).toFixed(3);
  const n = Math.round(D * 24);
  inputs.push('-ss', s, '-t', D + .3, '-i', F[f] + '.mov');
  fc += `[${i}:v]${z ? `crop=iw/${z[0]}:ih/${z[0]}:iw*${z[1]}:ih*${z[2]},` : ''}scale=1080:1920:flags=lanczos,setsar=1,fps=24,trim=end_frame=${n},settb=1/24,setpts=N,colorchannelmixer=rr=${k(b[0])}:gg=${k(b[1])}:bb=${k(b[2])},eq=gamma=${g.toFixed(4)}[v${i}];`;
  cat += `[v${i}]`; frames += n;
  console.log(`shot ${i + 1}: D${f} @ ${s} ${D}s cut ${(frames / 24).toFixed(2)} fabric ${[...b]} gamma ${g.toFixed(2)} wb ${k(b[0])}/${k(b[1])}/${k(b[2])}`);
});
execFileSync('ffmpeg', ['-v', 'error', '-y', ...inputs, '-filter_complex',
  `${fc}${cat}concat=n=${SHOTS.length}:v=1:a=0,${LOOK},format=gbrp,split[a][b];[b]curves=all='0/0 0.55/0 1/1',gblur=sigma=28[g];[a][g]blend=all_mode=screen:all_opacity=0.45,vignette=angle=PI/9,noise=alls=3:allf=t,fade=t=out:st=${frames / 24 - .4}:d=0.4,format=yuv420p[out]`,
  '-map', '[out]', '-an', '-r', 24, '-c:v', 'libx264', '-preset', 'slow', '-crf', 16, '-profile:v', 'high',
  '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', 'edit/andretan_reel_duo_v2.mp4'].map(String), { stdio: 'inherit' });
