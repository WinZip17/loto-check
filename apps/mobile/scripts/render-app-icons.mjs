/**
 * Растр иконок из SVG.
 *   node scripts/render-app-icons.mjs
 * Нужен пакет sharp (локально или через NODE_PATH).
 */
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const sharpCandidates = ['sharp'];
if (process.env.SHARP_PATH) sharpCandidates.push(process.env.SHARP_PATH);
let sharp;
for (const id of sharpCandidates) {
  try {
    sharp = require(id);
    break;
  } catch {
    // try next
  }
}
if (!sharp) {
  throw new Error('Установите sharp: pnpm add -D sharp --filter @loto/mobile');
}

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const images = join(root, 'assets', 'images');

async function svgToPng(svgName, pngName, size) {
  const svgPath = join(images, svgName);
  if (!existsSync(svgPath)) throw new Error(`нет файла ${svgPath}`);
  const buf = await sharp(readFileSync(svgPath)).resize(size, size).png().toBuffer();
  writeFileSync(join(images, pngName), buf);
  console.log(`wrote ${pngName} (${size}x${size})`);
}

await svgToPng('icon.svg', 'icon.png', 1024);
await svgToPng('icon.svg', 'favicon.png', 48);
await svgToPng('splash.svg', 'splash-icon.png', 1024);
await svgToPng('android-icon-foreground.svg', 'android-icon-foreground.png', 1024);
await svgToPng('android-icon-background.svg', 'android-icon-background.png', 1024);

const mono = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">
  <rect x="240" y="200" width="456" height="568" rx="64" fill="#ffffff"/>
  <circle cx="312" cy="328" r="32" fill="#000000"/>
  <circle cx="312" cy="444" r="32" fill="#000000"/>
  <circle cx="312" cy="560" r="32" fill="#000000"/>
  <circle cx="688" cy="688" r="150" fill="#ffffff"/>
  <circle cx="688" cy="688" r="90" fill="#000000"/>
</svg>`);
writeFileSync(join(images, 'android-icon-monochrome.png'), await sharp(mono).resize(1024, 1024).png().toBuffer());
console.log('wrote android-icon-monochrome.png (1024x1024)');
