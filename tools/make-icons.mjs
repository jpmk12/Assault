// Draws the app icon from the game's own artwork. Run: node tools/make-icons.mjs
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { readFileSync } from 'node:fs';
const art = readFileSync(new URL('../js/art.js', import.meta.url), 'utf8');
const { SPRITES } = await import('data:text/javascript,' + encodeURIComponent(art));
const part = (name, x, y, w) => { const [vw, vh, , body] = SPRITES[name]; return `<svg x="${x}" y="${y}" width="${w}" height="${(w * vh) / vw}" viewBox="0 0 ${vw} ${vh}">${body}</svg>`; };
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
<rect width="512" height="512" fill="#79c257"/><rect x="96" width="320" height="512" fill="#ecdcaa"/>
${part('gloop', 116, 60, 130)}${part('gloop', 266, 60, 130)}${part('soldier', 146, 200, 220)}
</svg>`;
const browser = await chromium.launch();
for (const size of [180, 192, 512]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<body style="margin:0">${svg.replace('width="512" height="512"', `width="${size}" height="${size}"`)}</body>`);
  await page.screenshot({ path: new URL(`../icons/icon-${size}.png`, import.meta.url).pathname });
  await page.close();
}
await browser.close();
