// ANDRE TAN reel: two models, pearl coat + suit with a tie waist and white gloves. Natural speed, no sound.
// Run: node build_reel_duo.js
const { execFileSync } = require('child_process'), path = require('path');
process.chdir(path.join(__dirname, '..'));
const F = { 128: 'A001_12051147_D128', 131: 'A001_12051159_D131', 133: 'A001_12051201_D133' };
// file, start, duration, fabric patch [time,x,y,w,h] in a 360x640 frame
const SHOTS = [ // rhythm of andretan_reel_blouse; natural speed
  [128, 33.75, 1.2, [34.0, 215, 375, 80, 110]],  // both, low angle, gloves
  [128, 26.7, 1.4, [26.6, 155, 265, 130, 200]],  // suit: turn to camera
  [131, 12.1, 1.5, [12.6, 172, 385, 60, 110]],   // both under the golden arch, pearls
  [131, 36.5, 1.15, [37.0, 200, 375, 45, 140]],  // suit walks to camera
  [131, 9.42, 1.3, [9.8, 128, 345, 90, 180]],     // detail: pearl back, pull-out
  [131, 6.5, 1.3, [7.0, 285, 380, 40, 90]],      // both, half length
  [131, 53.0, 1.3, [53.0, 70, 480, 110, 120]],   // coat: turn reveals the pearls
  [133, 16.4, 1.3, [17.0, 40, 470, 110, 120]],   // both at the bronze doors
  [131, 72.2, 1.25, [72.8, 130, 480, 100, 110]], // coat walks to camera
  [131, 17.3, 2.1, [18.4, 225, 405, 70, 130]],   // finale: both turn and walk in
];
const FABRIC = 37;
const LOOK = "curves=all='0/0.01 0.14/0.135 0.3/0.36 0.5/0.62 0.8/0.91 1/1',huesaturation=colors=m+b:saturation=-0.9:strength=4,huesaturation=colors=g+c:saturation=-0.75:strength=2,huesaturation=colors=y:saturation=-0.4,huesaturation=colors=r:saturation=-0.12,eq=saturation=0.86,colorbalance=rm=0.015:bm=-0.01:rh=0.015:bh=-0.015,unsharp=5:5:0.4:5:5:0,vignette=angle=PI/10,noise=alls=3:allf=t";
const inputs = []; let fc = '', cat = '', frames = 0;
SHOTS.forEach(([f, s, D, p, z], i) => {
  const b = execFileSync('ffmpeg', ['-v', 'error', '-ss', p[0], '-i', F[f] + '.mov', '-frames:v', 1, '-vf', `scale=360:640,crop=${p[3]}:${p[4]}:${p[1]}:${p[2]},scale=1:1:flags=area,format=rgb24`, '-f', 'rawvideo', '-'].map(String));
  const l = .2126 * b[0] + .7152 * b[1] + .0722 * b[2];
  const g = Math.min(1.5, Math.max(1.04, Math.log(l / 255) / Math.log(FABRIC / 255)));
  // pull the black fabric most of the way to neutral
  const k = c => Math.min(1.1, Math.max(.9, Math.pow(l / c, .35))).toFixed(3);
  const n = Math.round(D * 24);
  inputs.push('-ss', s, '-t', D + .3, '-i', F[f] + '.mov');
  fc += `[${i}:v]${z ? `crop=iw/${z[0]}:ih/${z[0]}:iw*${z[1]}:ih*${z[2]},` : ''}scale=1080:1920:flags=lanczos,setsar=1,fps=24,trim=end_frame=${n},settb=1/24,setpts=N,colorchannelmixer=rr=${k(b[0])}:gg=${k(b[1])}:bb=${k(b[2])},eq=gamma=${g.toFixed(4)}[v${i}];`;
  cat += `[v${i}]`; frames += n;
  console.log(`shot ${i + 1}: D${f} @ ${s} ${D}s cut ${(frames / 24).toFixed(2)} fabric ${[...b]} gamma ${g.toFixed(2)} wb ${k(b[0])}/${k(b[1])}/${k(b[2])}`);
});
execFileSync('ffmpeg', ['-v', 'error', '-y', ...inputs, '-filter_complex',
  `${fc}${cat}concat=n=${SHOTS.length}:v=1:a=0,${LOOK},fade=t=out:st=${frames / 24 - .4}:d=0.4,format=yuv420p[out]`,
  '-map', '[out]', '-an', '-r', 24, '-c:v', 'libx264', '-preset', 'slow', '-crf', 16, '-profile:v', 'high',
  '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', 'edit/andretan_reel_duo.mp4'].map(String), { stdio: 'inherit' });
