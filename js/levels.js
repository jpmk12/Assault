// Level recipes. Every level is made from the same ingredients, in a fixed
// order for that level number, so a level plays the same way each time.

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// How much tougher the Gloops are on level L than on level 1.
export function hpScale(L) { return 1 + 0.3 * (L - 1); }

const add = (val) => ({ type: 'add', val });
const sub = (val) => ({ type: 'sub', val });
const mul = (val) => ({ type: 'mul', val });
const power = (type) => ({ type });

// Level 1 is written by hand so it teaches one idea at a time.
const LEVEL_1 = [
  [add(2), add(1)],
  [add(3), sub(1)],
  [add(2), mul(2)],
  [power('faster'), add(3)],
  [sub(2), add(4)],
  [mul(2), power('double')],
];

export function makeLevel(L) {
  const rnd = rng(L * 9973 + 7);
  const dur = 56 + Math.min(L, 12) * 2;       // seconds until the boss arrives
  const events = [];
  const slots = [];
  for (let t = 2.5; t < dur - 6; t += 9) slots.push(t);

  const powers = L >= 4 ? ['faster', 'double', 'rocket'] : ['faster', 'double'];
  const pickPower = () => power(powers[Math.floor(rnd() * powers.length)]);
  let mulsLeft = 2;
  const lulls = [];

  slots.forEach((t, i) => {
    const big = 2 + Math.floor(L / 2) + Math.floor(i / 2) + Math.floor(rnd() * 3);
    if (L === 1) { events.push({ t, kind: 'pair', left: LEVEL_1[i][0], right: LEVEL_1[i][1] }); return; }
    if (i === 2) {                               // bonus lane of stacked +1 gates
      events.push({ t, kind: 'bonus', side: rnd() < 0.5 ? 'L' : 'R', count: 5 + Math.min(4, Math.floor(L / 2)) });
      return;
    }
    if (L >= 2 && i === 3) {                     // gate rush: a run of plus gates to pump up, with hardly any aliens about
      const n = L >= 5 ? 4 : 3, pairs = [];
      for (let k = 0; k < n; k++) {
        const a = add(1 + Math.floor(rnd() * 3)), b = rnd() < 0.3 ? sub(2 + Math.floor(rnd() * 3)) : add(1 + Math.floor(rnd() * 2));
        pairs.push(rnd() < 0.5 ? [a, b] : [b, a]);
      }
      events.push({ t, kind: 'rush', pairs });
      lulls.push([t - 2, t + 7]);
      return;
    }
    if (L >= 3 && i === 4) {                     // crates guarding a power-up
      events.push({ t, kind: 'barricade', side: rnd() < 0.5 ? 'L' : 'R', hp: Math.round((24 + 10 * L) * hpScale(L)), prize: pickPower(), other: add(Math.max(1, big - 2)) });
      return;
    }
    let good;
    const r = rnd();
    if (i >= 1 && mulsLeft > 0 && r < 0.22) { good = mul(L >= 6 && rnd() < 0.2 ? 3 : 2); mulsLeft--; }
    else if (i >= 1 && r < 0.5) good = pickPower();
    else good = add(big);
    let other;
    const r2 = rnd();
    if (i === 0 || r2 < 0.4) other = add(Math.max(1, big - 2 - Math.floor(rnd() * 2)));
    else if (r2 < 0.78) other = sub(1 + Math.floor(rnd() * (2 + L / 2)) + Math.floor(i / 2));
    else other = good.type === 'add' ? pickPower() : add(big);
    const flip = rnd() < 0.5;
    events.push({ t, kind: 'pair', left: flip ? other : good, right: flip ? good : other });
  });

  const R = Math.min(L, 14);
  const brutes = [];
  if (L === 1) brutes.push(32);
  else for (let t = 12; t < dur - 2; t += 14 - Math.min(L, 6)) brutes.push(t);

  // packs of tiny mites that arrive together in a shape
  const swarms = [];
  const shapes = ['wedge', 'ring', 'wall'];
  for (let t = L === 1 ? 24 : 15; t < dur - 3; t += Math.max(7, 15 - L)) {
    if (lulls.some(([a, b]) => t > a - 1 && t < b)) continue;
    swarms.push({ t, count: Math.min(48, 16 + 3 * L + Math.floor(rnd() * 6)), shape: shapes[Math.floor(rnd() * 3)] });
  }

  return {
    dur, events, brutes, swarms, lulls,
    rate0: 1.4 + 0.15 * (R - 1),               // aliens per second at the start (for a small crew)
    rate1: 5 + 0.8 * (R - 1),                // ...and just before the boss
    splitter: L >= 2 ? Math.min(0.14, 0.04 + 0.015 * L) : 0,
    bomber: L >= 4 ? Math.min(0.1, 0.03 + 0.01 * L) : 0,
    zippy: L >= 2 ? Math.min(0.25, 0.08 + 0.02 * L) : 0,
    bossHp: Math.round((260 + 90 * L) * hpScale(L)),
  };
}
