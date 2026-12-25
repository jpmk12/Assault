// All artwork lives here as small SVG drawings, so it can be swapped out later
// without touching the game code. Each sprite is drawn once into an offscreen
// canvas and then stamped onto the screen.

const SOLDIER = (gun) => `<ellipse cx="16" cy="36" rx="10" ry="3.5" fill="#1d3b1a" opacity=".25"/>${gun}<rect x="7" y="17" width="18" height="18" rx="8" fill="#2f7be8"/><rect x="11" y="21" width="10" height="9" rx="3" fill="#1f56b8"/><circle cx="16" cy="12" r="8.5" fill="#1f56b8"/><path d="M9.5 9.5a8 8 0 0 1 9-5" stroke="#6fa8ff" stroke-width="2" fill="none" stroke-linecap="round"/>`;
const GUN = '<rect x="21.5" y="3" width="4" height="18" rx="2" fill="#2b3142"/>';
const GLOOP = (body, shine) => `<ellipse cx="18" cy="30" rx="13" ry="3.5" fill="#1d3b1a" opacity=".25"/><path d="M4 26c-2-12 4-22 14-22s16 10 14 22c-1 4-27 4-28 0z" fill="${body}"/><path d="M9 12c2-4 5-5 8-5" stroke="${shine}" stroke-width="2.5" stroke-linecap="round" fill="none"/><circle cx="12.5" cy="19" r="4" fill="#fff"/><circle cx="23.5" cy="19" r="4" fill="#fff"/><circle cx="12.5" cy="20.5" r="2" fill="#2a1845"/><circle cx="23.5" cy="20.5" r="2" fill="#2a1845"/><path d="M14 26q4 3 8 0" stroke="#2a1845" stroke-width="2" fill="none" stroke-linecap="round"/>`;
const HEART = (fill) => `<path d="M12 20.5C4 14.5 1.5 10.5 1.5 6.8 1.5 3.8 3.8 1.5 6.7 1.5c2 0 3.9 1.1 5.3 3 1.4-1.9 3.3-3 5.3-3 2.9 0 5.2 2.3 5.2 5.3 0 3.7-2.5 7.7-10.5 13.7z" fill="${fill}" stroke="#14275a" stroke-width="2" stroke-linejoin="round"/>`;

// name: [viewBox width, viewBox height, largest on-screen width, drawing]
export const SPRITES = {
  soldier: [32, 40, 40, SOLDIER(GUN)],
  soldierFast: [32, 40, 40, SOLDIER(GUN + '<rect x="21.5" y="3" width="4" height="6" rx="2" fill="#ffc933"/>')],
  soldierDouble: [32, 40, 40, SOLDIER(GUN + '<rect x="6.5" y="3" width="4" height="18" rx="2" fill="#2b3142"/>')],
  soldierRocket: [32, 40, 40, SOLDIER('<rect x="19.5" y="2" width="7" height="20" rx="3" fill="#2b3142"/><path d="M19.5 5a3.5 4 0 0 1 7 0z" fill="#ff5a6e"/>')],
  gloop: [36, 34, 40, GLOOP('#8e4bd8', '#b98bf0')],
  zippy: [36, 34, 30, GLOOP('#c356c9', '#e59ae8')],
  brute: [36, 34, 76, '<ellipse cx="18" cy="30" rx="14" ry="3.5" fill="#1d3b1a" opacity=".25"/><path d="M7 9l-3-7 8 4zM29 9l3-7-8 4z" fill="#f3e6c8"/><path d="M3 26c-2-13 4-22 15-22s17 9 15 22c-1 4-29 4-30 0z" fill="#5b2a9c"/><path d="M9 12c2-4 5-5 8-5" stroke="#8e4bd8" stroke-width="2.5" stroke-linecap="round" fill="none"/><circle cx="12.5" cy="19" r="4" fill="#fff"/><circle cx="23.5" cy="19" r="4" fill="#fff"/><circle cx="12.5" cy="20" r="2" fill="#2a1845"/><circle cx="23.5" cy="20" r="2" fill="#2a1845"/><path d="M7 13l8 3M29 13l-8 3" stroke="#2a1845" stroke-width="2.5" stroke-linecap="round"/><path d="M13 27h10" stroke="#2a1845" stroke-width="2" stroke-linecap="round"/><path d="M15 27l1.5-3 1.5 3M19 27l1.5-3 1.5 3" fill="#fff"/>'],
  king: [36, 38, 156, '<ellipse cx="18" cy="34" rx="15" ry="3.5" fill="#1d3b1a" opacity=".25"/><path d="M9 11l1-9 4 4 4-6 4 6 4-4 1 9z" fill="#ffc933" stroke="#d99a00" stroke-width="1.5" stroke-linejoin="round"/><path d="M3 30c-2-13 4-22 15-22s17 9 15 22c-1 4-29 4-30 0z" fill="#6a2fb8"/><path d="M8 17c1-3 4-5 7-5" stroke="#9a66e6" stroke-width="2" stroke-linecap="round" fill="none"/><circle cx="12.5" cy="22" r="4" fill="#fff"/><circle cx="23.5" cy="22" r="4" fill="#fff"/><circle cx="12.5" cy="23" r="2" fill="#2a1845"/><circle cx="23.5" cy="23" r="2" fill="#2a1845"/><path d="M7 16l8 3M29 16l-8 3" stroke="#2a1845" stroke-width="2.5" stroke-linecap="round"/><path d="M12 29q6-4 12 0" stroke="#2a1845" stroke-width="2" fill="none" stroke-linecap="round"/>'],
  rock: [56, 48, 56, '<defs><radialGradient id="r" cx=".35" cy=".25" r=".9"><stop offset="0" stop-color="#9a8fd0"/><stop offset="1" stop-color="#3a3170"/></radialGradient></defs><path d="M6 28c-4-14 6-24 20-24s26 8 24 22c-1 10-12 16-24 15s-18-4-20-13z" fill="url(#r)"/><ellipse cx="34" cy="20" rx="6" ry="4" fill="#2c2560" opacity=".7"/><ellipse cx="19" cy="30" rx="4" ry="2.5" fill="#2c2560" opacity=".7"/><ellipse cx="18" cy="13" rx="6" ry="3" fill="#ffffff" opacity=".18"/>'],
  crate: [40, 40, 44, '<rect x="2" y="2" width="36" height="36" rx="4" fill="#c48a45" stroke="#6e4519" stroke-width="3"/><path d="M5 5l30 30M35 5L5 35" stroke="#6e4519" stroke-width="3"/><rect x="2" y="2" width="36" height="36" rx="4" fill="none" stroke="#6e4519" stroke-width="3"/>'],
  heart: [24, 22, 30, HEART('#ff5a6e')],
  heartEmpty: [24, 22, 30, HEART('#c9cfdd')],
};

export function spriteSvg(name, px) {
  const [vw, vh, , body] = SPRITES[name];
  const w = px, h = Math.round((px * vh) / vw);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vw} ${vh}" width="${w}" height="${h}">${body}</svg>`;
}

// Returns { name: { img, ratio } } where img is a canvas and ratio = height / width.
export async function loadSprites(density = 3) {
  const out = {};
  await Promise.all(Object.keys(SPRITES).map((name) => new Promise((resolve, reject) => {
    const [vw, vh, size] = SPRITES[name];
    const px = Math.round(size * density);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = px; c.height = Math.round((px * vh) / vw);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      out[name] = { img: c, ratio: vh / vw };
      resolve();
    };
    img.onerror = () => reject(new Error('sprite failed: ' + name));
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(spriteSvg(name, px));
  })));
  return out;
}
