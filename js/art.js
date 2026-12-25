// All artwork lives here as small SVG drawings, so it can be swapped out later
// without touching the game code. Each sprite is drawn once into an offscreen
// canvas and then stamped onto the screen.

// Shading: every figure gets a soft highlight top-left and a darker edge bottom-right,
// which is what makes the flat shapes look rounded.
const shade = (id, a, b, c) => `<radialGradient id="${id}" cx=".35" cy=".27" r=".9"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`;
const SHADOW = (cx, cy, rx) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${rx * 0.3}" fill="#0a0820" opacity=".4"/>`;

// Astronauts are seen from behind: helmet, backpack, and a blaster held up on the right.
const BLASTER = '<rect x="27" y="2" width="6" height="26" rx="3" fill="#1f8fa0"/><rect x="28.5" y="3.5" width="2" height="21" rx="1" fill="#8ff0ff"/>';
const ASTRONAUT = (weapon) => `<defs>${shade('s', '#ffffff', '#dfe5f5', '#8e99bf')}${shade('p', '#ffc08a', '#f08a3c', '#c9541a')}</defs>${SHADOW(20, 46, 14)}${weapon}<rect x="5" y="22" width="26" height="25" rx="12" fill="url(#s)"/><rect x="9.5" y="26" width="17" height="15" rx="5" fill="url(#p)"/><rect x="12.5" y="29" width="8" height="2.5" rx="1.25" fill="#ffe0c4" opacity=".8"/><circle cx="18" cy="14" r="12.5" fill="url(#s)"/><path d="M6 15a12.5 12.5 0 0 0 24 0" fill="#7f8ab3" opacity=".4"/><ellipse cx="13.5" cy="9" rx="4.5" ry="2.8" fill="#fff" opacity=".9" transform="rotate(-25 13.5 9)"/>`;

// Aliens face the player. One body shape, recoloured and dressed up for each kind.
const ANTENNAE = (stalk, ball) => `<path d="M13 16q-4-10-9-12M31 16q4-10 9-12" stroke="${stalk}" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="4" cy="4" r="4" fill="${ball}"/><circle cx="40" cy="4" r="4" fill="${ball}"/><circle cx="2.8" cy="2.8" r="1.4" fill="#fff" opacity=".7"/><circle cx="38.800" cy="2.8" r="1.4" fill="#fff" opacity=".7"/>`.replace('38.800', '38.8');
const BLOB = 'M3 42c-3-17 5-30 19-30s22 13 19 30c-1 7-37 7-38 0z';
const GLOSS = '<ellipse cx="14" cy="21" rx="6" ry="3.5" fill="#fff" opacity=".55" transform="rotate(-25 14 21)"/>';
const ONE_EYE = '<circle cx="22" cy="30" r="9" fill="#fff"/><circle cx="22" cy="32" r="5" fill="#1a1440"/><circle cx="23.800" cy="30" r="1.8" fill="#fff"/>'.replace('23.800', '23.8');
const TWO_EYES = (y) => `<circle cx="14.5" cy="${y}" r="5.5" fill="#fff"/><circle cx="29.5" cy="${y}" r="5.5" fill="#fff"/><circle cx="14.5" cy="${y + 1.5}" r="2.8" fill="#1a1440"/><circle cx="29.5" cy="${y + 1.5}" r="2.8" fill="#1a1440"/><path d="M7 ${y - 8}l11 4M37 ${y - 8}l-11 4" stroke="#1a1440" stroke-width="3" stroke-linecap="round"/>`;
const ALIEN = (id, a, b, c, stalk, ball) => `<defs>${shade(id, a, b, c)}</defs>${SHADOW(24, 48, 19)}${ANTENNAE(stalk, ball)}<path d="${BLOB}" fill="url(#${id})"/>${GLOSS}${ONE_EYE}<path d="M17 42.5q5 3 10 0" stroke="#1a1440" stroke-width="2" fill="none" stroke-linecap="round"/>`;
const HEART_PATH = 'M12 20.5C4 14.5 1.5 10.5 1.5 6.8 1.5 3.8 3.8 1.5 6.7 1.5c2 0 3.9 1.1 5.3 3 1.4-1.9 3.3-3 5.3-3 2.9 0 5.2 2.3 5.2 5.3 0 3.7-2.5 7.7-10.5 13.7z';
const HEART = (id, a, b, c, shine) => `<defs>${shade(id, a, b, c)}</defs><path d="${HEART_PATH}" fill="url(#${id})" stroke="#171a48" stroke-width="1.5" stroke-linejoin="round"/><ellipse cx="7" cy="6.5" rx="3" ry="2" fill="#fff" opacity="${shine}" transform="rotate(-25 7 6.5)"/>`;

// name: [viewBox width, viewBox height, largest on-screen width, drawing]
export const SPRITES = {
  soldier: [36, 50, 46, ASTRONAUT(BLASTER)],
  soldierFast: [36, 50, 46, ASTRONAUT(BLASTER + '<rect x="27" y="2" width="6" height="8" rx="3" fill="#ffc933"/>')],
  soldierDouble: [36, 50, 46, ASTRONAUT(BLASTER + '<rect x="3" y="2" width="6" height="26" rx="3" fill="#1f8fa0"/><rect x="4.5" y="3.5" width="2" height="21" rx="1" fill="#8ff0ff"/>')],
  soldierRocket: [36, 50, 46, ASTRONAUT('<rect x="25" y="1" width="9" height="28" rx="4" fill="#39406a"/><path d="M25 6a4.5 5 0 0 1 9 0z" fill="#ff5a6e"/><rect x="27" y="9" width="2" height="16" rx="1" fill="#8f9dd0"/>')],
  gloop: [44, 52, 48, ALIEN('ga', '#c9ff9c', '#63d94e', '#1f7a34', '#2c8a3a', '#ff6ad5')],
  zippy: [44, 52, 36, ALIEN('za', '#ffd0f1', '#ff6ad5', '#9c1f7e', '#b5348f', '#ffe38a')],
  mite: [28, 30, 24, `<defs>${shade('ma', '#fff6b8', '#ffd84a', '#c98a00')}</defs>${SHADOW(14, 27, 10)}<path d="M9 9l-3-6M19 9l3-6" stroke="#c98a00" stroke-width="2" stroke-linecap="round"/><ellipse cx="14" cy="16" rx="11" ry="10" fill="url(#ma)"/><ellipse cx="9" cy="11" rx="3.5" ry="2" fill="#fff" opacity=".6" transform="rotate(-25 9 11)"/><circle cx="10" cy="17" r="3.2" fill="#fff"/><circle cx="18" cy="17" r="3.2" fill="#fff"/><circle cx="10.5" cy="18" r="1.7" fill="#1a1440"/><circle cx="18.5" cy="18" r="1.7" fill="#1a1440"/>`],
  splitter: [44, 52, 62, `<defs>${shade('sa', '#ffe0b0', '#ff9a3c', '#b3501a')}</defs>${SHADOW(24, 48, 19)}<path d="${BLOB}" fill="url(#sa)"/><path d="M22 12v32" stroke="#b3501a" stroke-width="2" stroke-dasharray="3 3" opacity=".8"/>${GLOSS}<circle cx="13.5" cy="29" r="6.5" fill="#fff"/><circle cx="30.5" cy="29" r="6.5" fill="#fff"/><circle cx="13.5" cy="30.5" r="3.4" fill="#1a1440"/><circle cx="30.5" cy="30.5" r="3.4" fill="#1a1440"/><path d="M9 41q4 2.500 8 0M27 41q4 2.500 8 0" stroke="#1a1440" stroke-width="2" fill="none" stroke-linecap="round"/>`.replace(/\.500/g, '.5')],
  splitling: [44, 46, 34, `<defs>${shade('sb', '#ffe0b0', '#ff9a3c', '#b3501a')}</defs>${SHADOW(24, 42, 17)}<path d="M5 38c-3-15 4-26 17-26s20 11 17 26c-1 6-33 6-34 0z" fill="url(#sb)"/>${GLOSS}<circle cx="22" cy="28" r="7.5" fill="#fff"/><circle cx="22" cy="29.500" r="4" fill="#1a1440"/>`.replace('29.500', '29.5')],
  bomber: [44, 54, 54, `<defs>${shade('oa', '#ffb0a0', '#ff4a4a', '#8f1420')}</defs>${SHADOW(24, 50, 19)}<path d="M22 14q0-8 7-9" stroke="#3a2a20" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="30" cy="4.500" r="4" fill="#ffd84a"/><circle cx="30" cy="4.500" r="2" fill="#fff"/><circle cx="22" cy="30" r="19" fill="url(#oa)"/><rect x="16" y="10" width="12" height="5" rx="2" fill="#3a2a40"/><ellipse cx="13" cy="20" rx="6" ry="3.500" fill="#fff" opacity=".55" transform="rotate(-30 13 20)"/>${TWO_EYES(30)}<path d="M16 41h12" stroke="#1a1440" stroke-width="2.500" stroke-linecap="round"/>`.replace(/\.500/g, '.5')],
  brute: [44, 52, 90, `<defs>${shade('ba', '#c7b3ff', '#7a4fe0', '#2e1670')}${shade('bh', '#ffffff', '#f3e6c8', '#b89c6a')}</defs>${SHADOW(24, 48, 20)}<path d="M9 19l-6-13 13 6zM35 19l6-13-13 6z" fill="url(#bh)"/><path d="${BLOB}" fill="url(#ba)"/>${GLOSS}${TWO_EYES(29)}<path d="M15 41h14" stroke="#1a1440" stroke-width="2.5" stroke-linecap="round"/><path d="M17 41l2-4 2 4M23 41l2-4 2 4" fill="#fff"/>`],
  king: [44, 56, 176, `<defs>${shade('ka', '#ffb3e0', '#d43f9e', '#5e1560')}${shade('kc', '#fff3c2', '#ffc933', '#c98a00')}</defs><g transform="translate(0 4)">${SHADOW(24, 48, 20)}<path d="M10 17l1-13 6 6 5-9 5 9 6-6 1 13z" fill="url(#kc)"/><circle cx="22" cy="12" r="2" fill="#ff5a6e"/><path d="${BLOB}" fill="url(#ka)"/>${GLOSS}${TWO_EYES(28)}<circle cx="22" cy="19.500" r="3.5" fill="#fff"/><circle cx="22" cy="20" r="1.8" fill="#1a1440"/><path d="M14 42q8-5 16 0" stroke="#1a1440" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>`.replace('19.500', '19.5')],
  rock: [56, 48, 56, '<defs><radialGradient id="r" cx=".35" cy=".25" r=".9"><stop offset="0" stop-color="#9a8fd0"/><stop offset="1" stop-color="#3a3170"/></radialGradient></defs><path d="M6 28c-4-14 6-24 20-24s26 8 24 22c-1 10-12 16-24 15s-18-4-20-13z" fill="url(#r)"/><ellipse cx="34" cy="20" rx="6" ry="4" fill="#2c2560" opacity=".7"/><ellipse cx="19" cy="30" rx="4" ry="2.5" fill="#2c2560" opacity=".7"/><ellipse cx="18" cy="13" rx="6" ry="3" fill="#ffffff" opacity=".18"/>'],
  crate: [40, 40, 44, `<defs><linearGradient id="cr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9c4e6"/><stop offset="1" stop-color="#5d6a9c"/></linearGradient></defs><rect x="2" y="3" width="36" height="35" rx="6" fill="#2a3160"/><rect x="2" y="2" width="36" height="33" rx="6" fill="url(#cr)"/><rect x="6" y="6" width="28" height="25" rx="3" fill="#7f8cbc"/><path d="M6 14h28M6 23h28" stroke="#5d6a9c" stroke-width="2"/><rect x="15" y="15.500" width="10" height="6" rx="3" fill="#35d6ff"/><rect x="17" y="17" width="6" height="1.500" rx=".75" fill="#eafcff"/><path d="M5 8a4 4 0 0 1 4-4h8" stroke="#ffffff" stroke-width="2" stroke-linecap="round" fill="none" opacity=".7"/><circle cx="8" cy="29" r="1.500" fill="#39427a"/><circle cx="32" cy="29" r="1.500" fill="#39427a"/><circle cx="32" cy="8" r="1.500" fill="#39427a"/>`.replace(/\.500/g, '.5')],
  heart: [24, 22, 30, HEART('hf', '#ffb0ba', '#ff5a6e', '#b3243c', 0.7)],
  heartEmpty: [24, 22, 30, HEART('he', '#6a74a6', '#49528a', '#2c3364', 0.25)],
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
