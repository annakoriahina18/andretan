// ANDRE TAN reel (black piece with lace back + pearls), dynamic edit with speed ramps. No sound.
// Run: node build_reel_pearl_v2.js
const { execFileSync } = require('child_process'), path = require('path');
process.chdir(path.join(__dirname, '..'));
const F = { 151: 'A001_12051242_D151', 152: 'A001_12051243_D152', 153: 'A001_12051243_D153', 154: 'A001_12051244_D154', 155: 'A001_12051244_D155', 173: 'A001_12051404_D173' };
// white balance per file (set on the pearls): gains r,g,b + shadow neutralising
const WB = { 152: [1.02, 1, .99, .01], 153: [1.02, 1, 1, 0], 155: [1.11, 1, .93, .02], 173: [1.04, .99, .97, .045] };
// file, source start, source length, length in the edit, ramp, [fabric patch: time,x,y,w,h in a 360x640 frame], optional extra brightness
// ramp: 'in' = starts at 1x and accelerates, 'out' = starts fast and settles to 1x, '' = constant
const SHOTS = [
  [155, 6.5, 4.5, 1.9, 'in', [8.8, 200, 230, 110, 160], 1.18],
  [155, 1.72, .9, .7, '', [2.4, 195, 375, 100, 180]],
  [153, 1.6, 1.1, .9, '', [2.6, 120, 530, 90, 90]],
  [153, 3.25, 1.05, .8, '', [3.7, 80, 530, 130, 90]],
  [152, 31.4, 1.0, .9, '', [32.0, 175, 340, 50, 110]],
  [173, 14.9, 2.7, 1.7, 'out', [15.54, 140, 400, 150, 180]],
  [173, 45.1, .42, .42, '', [45.2, 140, 420, 90, 140]],
  [155, 4.3, .42, .42, '', [3.4, 280, 380, 60, 130]],
  [173, 34.05, .42, .42, '', [34.4, 115, 450, 80, 150]],
  [173, 10.9, 2.1, 1.5, 'out', [12.8, 175, 400, 80, 160]],
  [173, 19.9, 2.7, 1.6, 'in', [20.8, 255, 380, 50, 130]],
  [173, 23.5, 2.5, 2.2, 'out', [25, 140, 420, 45, 70]],
];
const FABRIC = 36; // brightness of the black fabric in every shot (0..255)
const LOOK = "curves=all='0/0.01 0.14/0.125 0.5/0.53 0.8/0.87 1/1',huesaturation=colors=g+c+b:saturation=-0.4,huesaturation=colors=y:saturation=-0.25,eq=saturation=0.84,colorbalance=rh=0.02:bh=-0.02,unsharp=5:5:0.4:5:5:0,vignette=angle=PI/10,noise=alls=3:allf=t";

const inputs = []; let fc = '', cat = '', frames = 0;
SHOTS.forEach(([f, s, D, T, ramp, p, lift = 1], i) => {
  const b = execFileSync('ffmpeg', ['-v', 'error', '-ss', p[0], '-i', F[f] + '.mov', '-frames:v', 1, '-vf', `scale=360:640,crop=${p[3]}:${p[4]}:${p[1]}:${p[2]},scale=1:1:flags=area,format=rgb24`, '-f', 'rawvideo', '-'].map(String));
  const l = .2126 * b[0] + .7152 * b[1] + .0722 * b[2];
  const g = Math.min(1.3, Math.max(.85, Math.log(l / 255) / Math.log(FABRIC / 255))) * lift;
  const a = T / D, A = 2 - a, B = 1 - a;                       // ease whose slow end runs at exactly 1x
  const ease = q => `((${A}-sqrt(${A * A}-${4 * B}*${q}))/${2 * B})`;
  const q = `clip((T-STARTT)/${D},0,1)`;
  const x = ramp === 'out' ? ease(q) : ramp === 'in' ? `(1-${ease(`(1-${q})`)})` : q;
  const n = Math.round(T * 24), w = WB[f];
  inputs.push('-ss', s, '-t', D + .1, '-i', F[f] + '.mov');
  fc += `[${i}:v]scale=1080:1920,setsar=1,setpts='${x}*${T}/TB',fps=24,tpad=stop_mode=clone:stop=12,trim=end_frame=${n},settb=1/24,setpts=N,`
     + `colorchannelmixer=rr=${w[0]}:gg=${w[1]}:bb=${w[2]},colorbalance=rs=${w[3]}:bs=-${w[3]},eq=gamma=${g.toFixed(4)}[v${i}];`;
  cat += `[v${i}]`; frames += n;
  console.log(`shot ${i + 1}: D${f} @ ${s}  ${D}s -> ${T}s ${ramp}  cut at ${(frames / 24).toFixed(2)}  gamma ${g.toFixed(2)}`);
});
const total = frames / 24;
execFileSync('ffmpeg', ['-v', 'error', '-y', ...inputs, '-filter_complex',
  `${fc}${cat}concat=n=${SHOTS.length}:v=1:a=0,${LOOK},fade=t=out:st=${total - .35}:d=0.35,format=yuv420p[out]`,
  '-map', '[out]', '-an', '-r', 24, '-c:v', 'libx264', '-preset', 'slow', '-crf', 16, '-profile:v', 'high',
  '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', 'edit/andretan_reel_pearl_v2.mp4'].map(String), { stdio: 'inherit' });
