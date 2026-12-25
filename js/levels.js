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

  slots.forEach((t, i) => {
    const big = 2 + Math.floor(L / 2) + Math.floor(i / 2) + Math.floor(rnd() * 3);
    if (L === 1) { events.push({ t, kind: 'pair', left: LEVEL_1[i][0], right: LEVEL_1[i][1] }); return; }
    if (i === 2) {                               // bonus lane of stacked +1 gates
      events.push({ t, kind: 'bonus', side: rnd() < 0.5 ? 'L' : 'R', count: 5 + Math.min(4, Math.floor(L / 2)) });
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

  return {
    dur, events, brutes,
    rate0: 0.45 + 0.06 * (R - 1),              // Gloops per second at the start
    rate1: 2.2 + 0.45 * (R - 1),               // ...and just before the boss
    zippy: L >= 2 ? Math.min(0.25, 0.08 + 0.02 * L) : 0,
    bossHp: Math.round((260 + 90 * L) * hpScale(L)),
  };
}
