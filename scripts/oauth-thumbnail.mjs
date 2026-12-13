// Writes the YouTube thumbnail for the OAuth demo video to release/:
//   oauth-demo-thumbnail.html, and buzzword-oauth-demo-thumbnail.png (1280x720) if Chrome is installed.
// Run: node scripts/oauth-thumbnail.mjs
// Same parts as store-assets.mjs: the real mascot SVG, bee.css and the honeycomb grid,
// so the thumbnail always matches the extension.

import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const root = new URL('..', import.meta.url).pathname;
const r = (p) => root + p;

const { MASCOT_SVG } = await import('data:text/javascript,' + encodeURIComponent(
  (await build({ entryPoints: [r('src/sidebar/mascot.ts')], bundle: true, write: false, format: 'esm' })).outputFiles[0].text,
));
const beeCss = (await readFile(r('src/sidebar/bee.css'), 'utf8')).replace(/@media[\s\S]*$/, '');
const bee = MASCOT_SVG.replace('<svg class="bee"', '<svg class="bee is-ready"');

// The art is drawn in a 640x360 box and shown at 2x, so the grid matches the store tiles.
const HEX = 'M0 -33 L28 -17 L28 17 L0 33 L-28 17 L-28 -17 Z';
const cell = (col, row) => (row % 2 === 0 ? [28 + 56 * col, 33 + 50 * row] : [56 * col, 33 + 50 * row]);
const cells = (list, cls) =>
  list.map(([c, rw]) => { const [x, y] = cell(c, rw); return `<path class="${cls}" transform="translate(${x} ${y})" d="${HEX}"/>`; }).join('');
const drip = (c, rw, len) => {
  const [x, y] = cell(c, rw);
  const top = y + 26;
  return `<path class="drip" d="M${x - 9} ${top} C${x - 8} ${top + len * 0.6} ${x - 7} ${top + len} ${x} ${top + len} C${x + 7} ${top + len} ${x + 8} ${top + len * 0.6} ${x + 9} ${top} Z"/>`;
};

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Buzzword OAuth demo thumbnail</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Libre+Franklin:wght@600;800;900&display=swap">
<style>
${beeCss}
html, body { margin: 0; padding: 0; background: #ffc629; }
.thumb { position: relative; width: 1280px; height: 720px; overflow: hidden; background: #ffc629; font-family: 'Libre Franklin', Arial, sans-serif; }
.art { position: absolute; inset: 0; }
.comb { fill: none; stroke: rgba(120, 70, 0, .22); stroke-width: 2; }
.full { fill: #e68a00; stroke: rgba(120, 70, 0, .22); stroke-width: 2; }
.half { fill: #f5a300; stroke: rgba(120, 70, 0, .22); stroke-width: 2; }
.drip { fill: #e68a00; }
.trail { fill: none; stroke: #111; stroke-width: 2.2; stroke-dasharray: 2 7; stroke-linecap: round; opacity: .5; }
.badge { position: absolute; left: 64px; top: 150px; width: 430px; height: 430px; border-radius: 50%; background: #fff; border: 7px solid #000; box-shadow: 14px 14px 0 rgba(0,0,0,.18); }
.bee-wrap { position: absolute; left: 52px; top: 190px; width: 470px; transform: rotate(-6deg); }
.bee-wrap svg { width: 100%; height: auto; display: block; }
.text { position: absolute; left: 560px; top: 150px; right: 40px; }
.word { margin: 0; font-weight: 900; font-size: 132px; letter-spacing: -4px; line-height: .95; color: #111; }
.sub { margin: 18px 0 26px; font-weight: 800; font-size: 46px; line-height: 1.12; color: #2a1c00; letter-spacing: -.5px; }
.chip { display: inline-flex; align-items: center; gap: 16px; padding: 14px 24px; background: #fff; border: 4px solid #000; border-radius: 16px; box-shadow: 8px 8px 0 rgba(0,0,0,.18); font-weight: 800; font-size: 34px; }
.chip .old { color: #b3261e; text-decoration: line-through; text-decoration-thickness: 4px; }
.chip .arrow { color: #111; }
.chip .new { color: #137333; text-decoration: underline; text-decoration-thickness: 4px; text-underline-offset: 6px; }
.pill { display: table; margin-top: 34px; padding: 10px 22px; border-radius: 999px; background: #e0262d; color: #fff; font-weight: 800; font-size: 26px; letter-spacing: 1.4px; text-transform: uppercase; border: 4px solid #000; }
</style>
</head>
<body>
<div class="thumb">
  <svg class="art" viewBox="0 0 640 360" width="1280" height="720" aria-hidden="true">
    <defs>
      <pattern id="comb" width="56" height="100" patternUnits="userSpaceOnUse">
        <path class="comb" d="M28 66L0 50L0 16L28 0L56 16L56 50L28 66L28 100"/>
      </pattern>
    </defs>
    <rect width="640" height="360" fill="url(#comb)"/>
    <!-- dripping cells in the top right corner -->
    ${cells([[10, 0], [11, 0], [9, 0], [11, 1], [12, 1]], 'full')}
    ${cells([[10, 1], [8, 0]], 'half')}
    ${drip(10, 0, 30)}${drip(8, 0, 18)}
    <!-- a few cells at the bottom left, under the badge -->
    ${cells([[0, 6], [0, 7], [1, 7], [-1, 7], [11, 7]], 'full')}
    ${cells([[1, 6], [10, 7]], 'half')}
    <!-- Buzz's flight path, looping in from the top left -->
    <path class="trail" d="M-10 40 C40 14 84 40 78 62 C72 84 44 78 50 60 C58 38 110 30 150 52"/>
  </svg>
  <div class="badge"></div>
  <div class="bee-wrap">${bee}</div>
  <div class="text">
    <p class="word">Buzzword</p>
    <p class="sub">How Buzzword uses<br>Google Docs access</p>
    <span class="chip"><span class="old">6:00 pm</span><span class="arrow">→</span><span class="new">6 p.m.</span></span>
    <span class="pill">The Burlingame B</span>
  </div>
</div>
</body>
</html>
`;
await mkdir(r('release'), { recursive: true });
const htmlPath = r('release/oauth-demo-thumbnail.html');
const pngPath = r('release/buzzword-oauth-demo-thumbnail.png');
await writeFile(htmlPath, html);
console.log('Wrote release/oauth-demo-thumbnail.html');

// Screenshot it with headless Chrome (macOS path). The time budget lets Google Fonts load.
const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
if (existsSync(chrome)) {
  execFileSync(chrome, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
    '--window-size=1280,720', '--virtual-time-budget=6000', `--screenshot=${pngPath}`, `file://${htmlPath}`,
  ], { stdio: 'ignore' });
  console.log('Wrote release/buzzword-oauth-demo-thumbnail.png');
} else {
  console.log('Chrome not found: open the HTML file and take a 1280x720 screenshot.');
}
