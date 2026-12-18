// ANDRE TAN reel: black suit with tulle train. Natural speed only (no ramps), no sound.
// Run: node build_reel_suit_v5.js
const { execFileSync } = require('child_process'), path = require('path');
process.chdir(path.join(__dirname, '..'));
const F = { 137: 'A001_12051221_D137', 138: 'A001_12051222_D138', 139: 'A001_12051222_D139', 140: 'A001_12051223_D140' };
// file, start, duration, fabric patch [time,x,y,w,h] in a 360x640 frame
const SHOTS = [ // same rhythm as andretan_reel_blouse: 9 shots, poses to camera, turns, a detail, final pose
  // last item (optional): reframe [zoom, left, top] as fractions of the frame, model stays whole
  [137, 22.75, 1.6, [22.0, 185, 325, 50, 100]],   // pose to camera, tulle swings
  [138, 15.05, 1.15, [15.0, 140, 350, 80, 100]],  // back, turn to camera
  [137, 19.8, 1.15, [20.2, 205, 330, 80, 120]],   // portrait, jacket cut
  [138, 8.3, 1.2, [8.9, 115, 260, 40, 70]],      // detail: flower at the waist
  [140, 5.3, 1.65, [6.4, 205, 275, 28, 50], [1.5, .2, .25]],  // tosses the tulle, full length
  [139, 5.7, 1.4, [6.6, 293, 315, 25, 55], [1.5, .333, .325]], // turn and walk
  [138, 5.1, 1.5, [5.6, 205, 330, 70, 110]],      // raised collar, look to camera
  [137, 25.75, 1.7, [26.4, 205, 300, 35, 60]],    // steps out, tulle flies
  [138, 16.2, 2.3, [15.0, 140, 350, 80, 100]],    // finale: pose, walks to camera
];
const FABRIC = 37;
const LOOK = "curves=all='0/0.01 0.14/0.135 0.3/0.36 0.5/0.62 0.8/0.91 1/1',huesaturation=colors=m+b:saturation=-0.9:strength=4,huesaturation=colors=g+c:saturation=-0.6,huesaturation=colors=y:hue=-5:saturation=-0.25,eq=saturation=0.86,colorbalance=rm=0.015:bm=-0.01:rh=0.015:bh=-0.015,unsharp=5:5:0.4:5:5:0,vignette=angle=PI/10,noise=alls=3:allf=t";
const inputs = []; let fc = '', cat = '', frames = 0;
SHOTS.forEach(([f, s, D, p, z], i) => {
  const b = execFileSync('ffmpeg', ['-v', 'error', '-ss', p[0], '-i', F[f] + '.mov', '-frames:v', 1, '-vf', `scale=360:640,crop=${p[3]}:${p[4]}:${p[1]}:${p[2]},scale=1:1:flags=area,format=rgb24`, '-f', 'rawvideo', '-'].map(String));
  const l = .2126 * b[0] + .7152 * b[1] + .0722 * b[2];
  const g = Math.min(1.5, Math.max(.85, Math.log(l / 255) / Math.log(FABRIC / 255)));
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
  '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', 'edit/andretan_reel_suit_v5.mp4'].map(String), { stdio: 'inherit' });
