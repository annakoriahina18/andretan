// ANDRE TAN reel: black suit with tulle train. Natural speed only (no ramps), no sound.
// Run: node build_reel_suit_v3.js
const { execFileSync } = require('child_process'), path = require('path');
process.chdir(path.join(__dirname, '..'));
const F = { 137: 'A001_12051221_D137', 138: 'A001_12051222_D138', 139: 'A001_12051222_D139', 140: 'A001_12051223_D140' };
// file, start, duration, fabric patch [time,x,y,w,h] in a 360x640 frame
const SHOTS = [
  [137, 19.95, 1.1, [20.2, 205, 330, 80, 120]],  // close: look to camera, jacket cut
  [138, 15.05, 2.2, [15.0, 140, 350, 80, 100]],  // back, turn, full-length pose
  [137, 12.95, .65, [13.2, 180, 340, 110, 120]], // close: shoulder and waist
  [137, 22.15, 2.2, [22.0, 185, 325, 50, 100]],  // pull-out, tulle swings
  [138, 8.65, .8, [8.9, 115, 260, 40, 70]],      // flower at the waist
  [140, 1.55, 1.5, [2.0, 130, 235, 40, 50]],     // walks to camera
  [139, 8.35, .8, [8.8, 115, 330, 80, 100]],     // close: back of the jacket
  [139, 2.1, .85, [2.6, 170, 330, 40, 60]],      // half length, tulle
  [137, 24.7, 3.1, [26.4, 205, 300, 35, 60]],    // finale: pose, steps out, tulle flies, profile
];
const FABRIC = 38;
const LOOK = "curves=all='0/0.01 0.14/0.135 0.3/0.36 0.5/0.62 0.8/0.91 1/1',huesaturation=colors=m+b:saturation=-0.9:strength=4,huesaturation=colors=g+c:saturation=-0.4,huesaturation=colors=y:hue=-8:saturation=-0.1,eq=saturation=0.95:contrast=1.05,colorbalance=rm=0.03:bm=-0.02:rh=0.03:bh=-0.03,unsharp=5:5:0.4:5:5:0,vignette=angle=PI/10,noise=alls=3:allf=t";
const inputs = []; let fc = '', cat = '', frames = 0;
SHOTS.forEach(([f, s, D, p], i) => {
  const b = execFileSync('ffmpeg', ['-v', 'error', '-ss', p[0], '-i', F[f] + '.mov', '-frames:v', 1, '-vf', `scale=360:640,crop=${p[3]}:${p[4]}:${p[1]}:${p[2]},scale=1:1:flags=area,format=rgb24`, '-f', 'rawvideo', '-'].map(String));
  const l = .2126 * b[0] + .7152 * b[1] + .0722 * b[2];
  const g = Math.min(1.5, Math.max(.85, Math.log(l / 255) / Math.log(FABRIC / 255)));
  // pull the black fabric most of the way to neutral
  const k = c => Math.min(1.1, Math.max(.9, Math.pow(l / c, .35))).toFixed(3);
  const n = Math.round(D * 24);
  inputs.push('-ss', s, '-t', D + .3, '-i', F[f] + '.mov');
  fc += `[${i}:v]scale=1080:1920,setsar=1,fps=24,trim=end_frame=${n},settb=1/24,setpts=N,colorchannelmixer=rr=${k(b[0])}:gg=${k(b[1])}:bb=${k(b[2])},eq=gamma=${g.toFixed(4)}[v${i}];`;
  cat += `[v${i}]`; frames += n;
  console.log(`shot ${i + 1}: D${f} @ ${s} ${D}s cut ${(frames / 24).toFixed(2)} fabric ${[...b]} gamma ${g.toFixed(2)} wb ${k(b[0])}/${k(b[1])}/${k(b[2])}`);
});
execFileSync('ffmpeg', ['-v', 'error', '-y', ...inputs, '-filter_complex',
  `${fc}${cat}concat=n=${SHOTS.length}:v=1:a=0,${LOOK},fade=t=out:st=${frames / 24 - .4}:d=0.4,format=yuv420p[out]`,
  '-map', '[out]', '-an', '-r', 24, '-c:v', 'libx264', '-preset', 'slow', '-crf', 16, '-profile:v', 'high',
  '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', 'edit/andretan_reel_suit_v3.mp4'].map(String), { stdio: 'inherit' });
