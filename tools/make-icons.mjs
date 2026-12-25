// Draws the app icon from the game's own artwork. Run: node tools/make-icons.mjs
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { readFileSync } from 'node:fs';
const art = readFileSync(new URL('../js/art.js', import.meta.url), 'utf8');
const { SPRITES } = await import('data:text/javascript,' + encodeURIComponent(art));
const part = (name, x, y, w) => { const [vw, vh, , body] = SPRITES[name]; return `<svg x="${x}" y="${y}" width="${w}" height="${(w * vh) / vw}" viewBox="0 0 ${vw} ${vh}">${body}</svg>`; };
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
<rect width="512" height="512" fill="#1d1650"/><circle cx="60" cy="70" r="120" fill="#e0567c"/>
<path d="M150 0h212l80 512H70z" fill="#8f9dd0"/><path d="M150 0L70 512M362 0l80 512" stroke="#35d6ff" stroke-width="10"/>
${part('gloop', 110, 50, 136)}${part('gloop', 266, 50, 136)}${part('soldier', 156, 210, 200)}
</svg>`;
const browser = await chromium.launch();
for (const size of [180, 192, 512]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<body style="margin:0">${svg.replace('width="512" height="512"', `width="${size}" height="${size}"`)}</body>`);
  await page.screenshot({ path: new URL(`../icons/icon-${size}.png`, import.meta.url).pathname });
  await page.close();
}
await browser.close();
