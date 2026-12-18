// ANDRE TAN reel: black suit with tulle train. Natural speed only (no ramps), no sound.
// Run: node build_reel_suit_v4.js
const { execFileSync } = require('child_process'), path = require('path');
process.chdir(path.join(__dirname, '..'));
const F = { 137: 'A001_12051221_D137', 138: 'A001_12051222_D138', 139: 'A001_12051222_D139', 140: 'A001_12051223_D140' };
// file, start, duration, fabric patch [time,x,y,w,h] in a 360x640 frame
const SHOTS = [ // last item (optional): reframe [zoom, left, top] as fractions of the frame, model stays whole
  [137, 20.4, .6, [20.2, 205, 330, 80, 120]],     // jacket cut, eyes down
  [140, 5.0, .85, [6.4, 205, 275, 28, 50], [1.5, .25, .25]], // tosses the tulle
  [138, 8.85, .7, [8.9, 115, 260, 40, 70]],       // flower at the waist
  [139, 6.7, 1.3, [6.6, 293, 315, 25, 55], [1.5, .3, .32]],  // walk
  [137, 13.0, .6, [13.2, 180, 340, 110, 120]],    // shoulder and waist
  [140, 9.35, 1.1, [6.4, 205, 275, 28, 50], [1.4, .15, .245]], // turn, tulle
  [138, 4.35, .8, [5.6, 205, 330, 70, 110]],      // hand on tulle, profile
  [138, 15.05, .6, [15.0, 140, 350, 80, 100], [1.35, .26, .26]],    // back
  [139, 4.0, 1.15, [6.6, 293, 315, 25, 55], [1.5, .27, .3]], // walk, profile
  [137, 21.7, .7, [22.0, 185, 325, 50, 100]],    // pose, looks aside
  [138, 10.3, .5, [10.4, 65, 300, 45, 70]],       // flower from the side
  [139, 8.1, 1.05, [8.8, 115, 330, 80, 100]],    // passes by, back of the jacket
  [140, 7.05, .65, [6.4, 205, 275, 28, 50], [1.5, .2, .25]], // pose, hand on hip
  [137, 26.6, 2.25, [26.4, 205, 300, 35, 60]],    // finale: walks past, waist to collar
];
const FABRIC = 38;
const LOOK = "curves=all='0/0.01 0.14/0.135 0.3/0.36 0.5/0.62 0.8/0.91 1/1',huesaturation=colors=m+b:saturation=-0.9:strength=4,huesaturation=colors=g+c:saturation=-0.4,huesaturation=colors=y:hue=-8:saturation=-0.1,eq=saturation=0.95:contrast=1.05,colorbalance=rm=0.03:bm=-0.02:rh=0.03:bh=-0.03,unsharp=5:5:0.4:5:5:0,vignette=angle=PI/10,noise=alls=3:allf=t";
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
  '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', 'edit/andretan_reel_suit_v4.mp4'].map(String), { stdio: 'inherit' });
