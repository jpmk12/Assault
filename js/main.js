import { loadSprites } from './art.js';
import { makeLevel, hpScale } from './levels.js';
import { sfx, setSound, unlockAudio } from './audio.js';

// ---------------------------------------------------------------- constants
const W = 390;                 // the game is laid out 390 units wide, like the mockups
const LANE_L = 66, LANE_R = 324, MID = 195;
const SCROLL = 70;             // how fast gates and scenery slide down, units per second
const BULLET_SPEED = 640;
const MAX_DRAWN = 120;         // soldiers drawn on screen; the badge shows the real count
const FONT = '"Baloo 2", ui-rounded, system-ui, sans-serif';

const ENEMY = {
  gloop: { sprite: 'gloop', w: 36, r: 14, speed: 55, hp: 1, homing: 22, coin: 1, bite: 1, wall: 1 },
  zippy: { sprite: 'zippy', w: 26, r: 10, speed: 105, hp: 0.5, homing: 0, coin: 1, bite: 1, wall: 1 },
  brute: { sprite: 'brute', w: 72, r: 27, speed: 34, hp: 14, homing: 12, coin: 5, bite: 3, wall: 1 },
  king: { sprite: 'king', w: 150, r: 56, speed: 16, hp: 0, homing: 10, coin: 50, bite: 6, wall: 99 },
};

const GATE_STYLE = {
  add: ['rgba(31,86,184,.88)', '#9cc3ff', '#ffffff'],
  mul: ['rgba(31,86,184,.88)', '#9cc3ff', '#ffffff'],
  sub: ['rgba(184,62,10,.9)', '#ffb48a', '#ffffff'],
  power: ['rgba(255,201,51,.94)', '#fff3c2', '#14275a'],
};
const POWER_LABEL = { faster: ['FASTER', 'FIRE RATE'], double: ['DOUBLE', 'SHOT'], rocket: ['ROCKETS', 'POWER-UP'] };

const UPGRADES = {
  fire: { name: 'Fire rate', max: 10, text: (lv) => `Shoots ${lv * 10}% faster` },
  start: { name: 'Starting squad', max: 10, text: (lv) => `Start with ${1 + lv} soldier${lv ? 's' : ''}` },
  wall: { name: 'Wall hearts', max: 3, text: (lv) => `${3 + lv} hearts` },
};
const upgradeCost = (lv) => Math.round((80 * (lv + 1) * Math.pow(1.35, lv)) / 10) * 10;

// ---------------------------------------------------------------- saved progress
const SAVE_KEY = 'assault-save-v1';
const save = { level: 1, coins: 0, up: { fire: 0, start: 0, wall: 0 }, stars: {}, sound: true };
try {
  const old = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
  Object.assign(save, old, { up: Object.assign(save.up, old.up), stars: old.stars || {} });
} catch { /* a broken save just starts fresh */ }
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* private mode */ } }

// ---------------------------------------------------------------- page elements
const $ = (id) => document.getElementById(id);
const stage = $('stage'), cv = $('game'), ui = $('ui');
const ctx = cv.getContext('2d');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

let H = 844, scale = 1, dpr = 1, safeT = 0, safeB = 0;
let sprites = null;
let mode = 'menu';             // menu | play | paused | over
let g = null;                  // the level being played
let speed = 1;                 // test hook: run the game faster
let bot = null;                // test hook: a function that steers the squad

function resize() {
  const vw = window.innerWidth, vh = window.innerHeight;
  dpr = Math.min(window.devicePixelRatio || 1, 3);
  if (vw / vh > W / 640) { H = 800; scale = vh / H; }             // wide window: fit the height
  else { scale = vw / W; H = Math.min(vh / scale, 960); }          // phone: fit the width
  const cssW = Math.round(W * scale), cssH = Math.round(H * scale);
  stage.style.width = cssW + 'px'; stage.style.height = cssH + 'px';
  stage.style.marginLeft = -cssW / 2 + 'px'; stage.style.marginTop = -cssH / 2 + 'px';
  cv.style.width = cssW + 'px'; cv.style.height = cssH + 'px';
  cv.width = Math.round(cssW * dpr); cv.height = Math.round(cssH * dpr);
  ui.style.height = H + 'px'; ui.style.transform = `scale(${scale})`;
  const probe = getComputedStyle($('safe-probe'));
  safeT = (parseFloat(probe.paddingTop) || 0) / scale;
  safeB = (parseFloat(probe.paddingBottom) || 0) / scale;
  ui.style.setProperty('--safe-t', safeT + 'px');
  ui.style.setProperty('--safe-b', safeB + 'px');
}
const wallTop = () => H - 92 - safeB;
const squadY = () => wallTop() - 150;

// ---------------------------------------------------------------- squad shape
// Soldiers stand in a honeycomb blob, filled from the middle outwards.
const HEX = (() => {
  const pts = [];
  for (let r = -8; r <= 8; r++) for (let c = -9; c <= 9; c++) {
    const x = c + (r & 1) * 0.5, y = r * 0.81;
    pts.push({ x, y, d: x * x + y * y * 1.3 });
  }
  return pts.sort((a, b) => a.d - b.d).slice(0, MAX_DRAWN);
})();
const formationCache = new Map();
function formation(n) {
  const drawn = Math.min(n, MAX_DRAWN);
  let f = formationCache.get(drawn);
  if (f) return f;
  const sp = drawn <= 8 ? 30 : drawn <= 30 ? 24 : drawn <= 70 ? 21 : 18;
  const w = sp <= 18 ? 23 : sp <= 21 ? 26 : sp <= 24 ? 30 : 38;
  const h = w * 1.25;
  const pts = HEX.slice(0, drawn).map((p) => ({ x: p.x * sp, y: p.y * sp })).sort((a, b) => a.y - b.y);
  let rx = 0, ry = 0;
  for (const p of pts) { rx = Math.max(rx, Math.abs(p.x)); ry = Math.max(ry, Math.abs(p.y)); }
  f = { pts, w, h, rx: rx + w / 2, ry: ry + h / 2 };
  formationCache.set(drawn, f);
  return f;
}

// ---------------------------------------------------------------- starting a level
function startLevel(L) {
  const lv = makeLevel(L);
  const hearts = 3 + save.up.wall;
  g = {
    L, lv, t: 0, scroll: 0, ei: 0, bi: 0, spawnAcc: 0, fireAcc: 0,
    x: MID, target: MID, n: 1 + save.up.start,
    rate: 2 * (1 + 0.1 * save.up.fire), fast: 0, multi: 0, rocket: 0,
    enemies: [], bullets: [], things: [], bits: [], texts: [],
    hearts, maxHearts: hearts, kills: 0, coins: 0,
    boss: null, bossSpawned: false, over: null, overT: 0,
    shake: 0, dragged: false, keys: 0, badgePop: 0,
  };
  mode = 'play';
  showScreen(null);
  $('hud').hidden = false;
  $('hint').hidden = !(L === 1 && save.level === 1);
  $('hud-level').textContent = 'LEVEL ' + L;
  lastBar = -1; lastCoins = -1;
}

function spawnEnemy(type, x) {
  const spec = ENEMY[type];
  const progress = Math.min(1, g.t / g.lv.dur);
  const mult = hpScale(g.L) * (1 + 1.5 * progress);
  const hp = type === 'king' ? g.lv.bossHp : Math.max(1, Math.round(spec.hp * mult));
  const e = {
    type, spec, hp, maxHp: hp, r: spec.r, w: spec.w,
    x: x ?? LANE_L + spec.r + Math.random() * (LANE_R - LANE_L - spec.r * 2),
    y: -spec.r - 10, phase: Math.random() * 6.28, flash: 0, biteT: 0, passed: false, dead: false,
  };
  g.enemies.push(e);
  return e;
}

function makeGate(def) {
  const kind = def.type === 'add' || def.type === 'mul' || def.type === 'sub' ? def.type : 'power';
  return { kind, type: def.type, val: def.val || 0, base: def.val || 0, charge: 0, bumps: 0, pulse: 0 };
}

function spawnEvent(ev) {
  const y = -50;
  if (ev.kind === 'pair') {
    g.things.push({ kind: 'pair', y, h: 76, left: makeGate(ev.left), right: makeGate(ev.right), used: null, fade: 0 });
  } else if (ev.kind === 'bonus') {
    const x0 = ev.side === 'L' ? LANE_L + 2 : LANE_R - 62;
    for (let i = 0; i < ev.count; i++) g.things.push({ kind: 'mini', y: y - i * 52, h: 34, x0, x1: x0 + 60, used: false, fade: 0 });
    g.things.push({ kind: 'fence', y: y + 26, len: ev.count * 52 + 8, x: ev.side === 'L' ? x0 + 68 : x0 - 8 });
  } else if (ev.kind === 'barricade') {
    const left = ev.side === 'L';
    g.things.push({ kind: 'pair', y: y - 66, h: 60, left: makeGate(left ? ev.prize : ev.other), right: makeGate(left ? ev.other : ev.prize), used: null, fade: 0 });
    g.things.push({ kind: 'crates', y, h: 42, x0: left ? LANE_L + 2 : MID + 2, x1: left ? MID - 2 : LANE_R - 2, hp: ev.hp, maxHp: ev.hp, hit: 0 });
  }
}

// ---------------------------------------------------------------- effects
function pop(x, y, color, count = 6, power = 90) {
  if (g.bits.length > 260) return;
  for (let i = 0; i < count; i++) {
    const a = Math.random() * 6.28, v = power * (0.4 + Math.random() * 0.8);
    g.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, life: 0.35 + Math.random() * 0.25, r: 2 + Math.random() * 3, color });
  }
}
function floatText(x, y, str, color = '#ffffff', size = 22) {
  if (g.texts.length > 40) g.texts.shift();
  g.texts.push({ x, y, str, color, size, t: 0 });
}

// ---------------------------------------------------------------- rules
function applyGate(gate, x, y) {
  const before = g.n;
  if (gate.kind === 'add') { g.n += gate.val; floatText(x, y, '+' + gate.val, '#bcd6ff', 34); sfx.gate(); }
  else if (gate.kind === 'mul') { g.n *= gate.val; floatText(x, y, '×' + gate.val, '#bcd6ff', 34); sfx.gate(); }
  else if (gate.kind === 'sub') { g.n = Math.max(1, g.n - gate.val); floatText(x, y, '−' + gate.val, '#ffb48a', 34); sfx.bad(); }
  else {
    if (gate.type === 'faster') { g.rate *= 1.2; g.fast++; }
    if (gate.type === 'double') g.multi++;
    if (gate.type === 'rocket') g.rocket++;
    floatText(x, y, POWER_LABEL[gate.type][0] + '!', '#ffe38a', 30); sfx.power();
  }
  g.n = Math.min(g.n, 999);
  if (g.n !== before) g.badgePop = 0.25;
}

// How much shooting a gate needs before its number goes up by one (0 = it cannot grow).
// Plus gates grow quickly, times gates slowly, and minus gates shrink towards 1.
function gateNeed(gate) {
  const tough = hpScale(g.L);
  if (gate.kind === 'add') return gate.val < gate.base + 4 + Math.floor(g.L / 2) ? 8 * (gate.bumps + 1) * tough : 0;
  if (gate.kind === 'sub') return gate.val > 1 ? 8 * (gate.bumps + 1) * tough : 0;
  if (gate.kind === 'mul') return gate.val < gate.base + 2 ? 60 * (gate.bumps + 1) * (gate.bumps + 1) * tough : 0;
  return 0;
}

function hurtEnemy(e, dmg) {
  if (e.dead) return;
  e.hp -= dmg; e.flash = 0.07;
  if (e.hp > 0) return;
  e.dead = true;
  g.kills++; g.coins += e.spec.coin;
  pop(e.x, e.y, e.type === 'zippy' ? '#c356c9' : '#8e4bd8', e.type === 'king' ? 40 : e.type === 'brute' ? 16 : 6, e.type === 'king' ? 260 : 110);
  sfx.pop();
  if (e.type === 'brute') floatText(e.x, e.y, '+5', '#ffe38a', 22);
  if (e.type === 'king') {
    g.boss = null; g.over = 'win'; g.overT = 0; sfx.win();
    for (const o of g.enemies) if (!o.dead) { o.dead = true; g.kills++; g.coins += o.spec.coin; pop(o.x, o.y, '#8e4bd8'); }
  }
}

function loseHeart(count) {
  g.hearts = Math.max(0, g.hearts - count);
  g.shake = reduceMotion.matches ? 0 : 0.3;
  sfx.hurt();
  if (g.hearts <= 0 && !g.over) { g.over = 'lose'; g.overT = 0; sfx.lose(); }
}

function loseSoldiers(count) {
  const lost = Math.min(g.n - 1, count);
  if (lost > 0) { g.n -= lost; g.badgePop = 0.25; floatText(g.x + (Math.random() - 0.5) * 40, squadY() - 30, '−' + lost, '#ffb48a', 22); }
  return lost;
}

// ---------------------------------------------------------------- one step of the game
function update(dt) {
  if (bot) bot(g, dt);
  const lv = g.lv, sy = squadY(), wy = wallTop();
  const f = formation(g.n);

  // effects keep moving even after the level has ended
  for (const b of g.bits) { b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 300 * dt; }
  g.bits = g.bits.filter((b) => b.life > 0);
  for (const t of g.texts) { t.t += dt; t.y -= 40 * dt; }
  g.texts = g.texts.filter((t) => t.t < 0.8);
  g.shake = Math.max(0, g.shake - dt);
  g.badgePop = Math.max(0, g.badgePop - dt);

  if (g.over) {
    g.overT += dt;
    g.enemies = g.enemies.filter((e) => !e.dead);
    g.bullets.length = 0;
    if (g.over === 'win' && g.overT > 1.5) finishLevel();
    if (g.over === 'lose' && g.overT > 1.0) failLevel();
    return;
  }

  g.t += dt; g.scroll += SCROLL * dt;
  const progress = Math.min(1, g.t / lv.dur);

  // --- things arriving from the level recipe
  while (g.ei < lv.events.length && lv.events[g.ei].t <= g.t) spawnEvent(lv.events[g.ei++]);
  let rate = (lv.rate0 + (lv.rate1 - lv.rate0) * progress) * (1 + 0.45 * Math.sin(g.t * 0.7));
  if (g.bossSpawned) rate *= 0.45;
  g.spawnAcc += rate * dt;
  while (g.spawnAcc >= 1) { g.spawnAcc--; spawnEnemy(Math.random() < lv.zippy ? 'zippy' : 'gloop'); }
  while (g.bi < lv.brutes.length && lv.brutes[g.bi] <= g.t) { g.bi++; spawnEnemy('brute'); }
  if (!g.bossSpawned && g.t >= lv.dur) { g.bossSpawned = true; g.boss = spawnEnemy('king', MID); sfx.boss(); floatText(MID, 150 + safeT, 'KING GLOOP!', '#ffe38a', 34); }

  // --- the squad follows the finger
  if (g.keys) g.target += g.keys * 300 * dt;
  const edge = Math.min(f.rx, 118) - 6;
  let lo = LANE_L + edge, hi = LANE_R - edge;
  if (lo > hi) lo = hi = MID;
  for (const th of g.things) {            // unbroken crates shove the squad aside
    if (th.kind !== 'crates' || th.hp <= 0) continue;
    if (th.y + 21 > sy - f.ry - 4 && th.y - 21 < sy + f.ry) {
      const push = Math.min(f.rx, 60);
      if (th.x0 < MID) lo = Math.max(lo, Math.min(MID + push, hi)); else hi = Math.min(hi, Math.max(MID - push, lo));
    }
  }
  g.target = Math.max(lo, Math.min(hi, g.target));
  g.x += (g.target - g.x) * Math.min(1, dt * 22);

  // --- shooting: at most 36 bullets a second on screen; bigger squads hit harder per bullet
  const shots = g.n * g.rate;
  const perSec = Math.min(shots, 36);
  const dmg = (shots / perSec) * (1 + g.multi);
  g.fireAcc += perSec * dt;
  while (g.fireAcc >= 1) {
    g.fireAcc--;
    const p = f.pts[(Math.random() * f.pts.length) | 0];
    g.bullets.push({ x: g.x + p.x + f.w * 0.24, y: sy + p.y - f.h * 0.4, dmg, dead: false });
  }

  // --- bullets
  const step = BULLET_SPEED * dt;
  for (const b of g.bullets) {
    const prev = b.y; b.y -= step;
    if (b.y < -20) { b.dead = true; continue; }
    for (const th of g.things) {
      if (th.kind === 'crates' && th.hp > 0 && b.x > th.x0 && b.x < th.x1 && b.y < th.y + 21 && prev > th.y - 21) {
        th.hp -= b.dmg; th.hit = 0.08; b.dead = true;
        if (th.hp <= 0) { sfx.crate(); g.coins += 5; pop((th.x0 + th.x1) / 2, th.y, '#c48a45', 18, 160); floatText((th.x0 + th.x1) / 2, th.y, '+5', '#ffe38a', 22); }
        break;
      }
      if (th.kind === 'pair' && !th.used && prev > th.y && b.y <= th.y) {
        const gate = b.x < MID ? th.left : th.right;
        const need = gateNeed(gate);
        if (need) {
          gate.charge += b.dmg; gate.pulse = Math.max(gate.pulse, 0.06);
          if (gate.charge >= need) {
            gate.charge -= need; gate.bumps++; gate.pulse = 0.25;
            gate.val += gate.kind === 'sub' ? -1 : 1;
            if (!gateNeed(gate)) gate.charge = 0;
          }
        }
      }
    }
    if (b.dead) continue;
    let hit = null;
    for (const e of g.enemies) {
      if (e.dead || Math.abs(b.x - e.x) > e.r + 4 || b.y > e.y + e.r || prev < e.y - e.r) continue;
      if (!hit || e.y > hit.y) hit = e;
    }
    if (hit) {
      b.dead = true;
      hurtEnemy(hit, b.dmg);
      if (g.rocket) {
        const R = 30 + 12 * g.rocket;
        pop(b.x, b.y, '#ffb347', 5, 120);
        for (const e of g.enemies) if (e !== hit && !e.dead && Math.hypot(e.x - b.x, e.y - b.y) < R + e.r) hurtEnemy(e, b.dmg * 0.5);
      }
    }
  }
  g.bullets = g.bullets.filter((b) => !b.dead);
  if (g.over) return;

  // --- Gloops
  for (const e of g.enemies) {
    if (e.dead) continue;
    e.flash = Math.max(0, e.flash - dt);
    e.y += e.spec.speed * dt;
    if (e.type === 'zippy') e.x += Math.sin(g.t * 5 + e.phase) * 70 * dt;
    else if (e.spec.homing) e.x += Math.max(-1, Math.min(1, (g.x - e.x) / 20)) * e.spec.homing * dt;
    e.x = Math.max(LANE_L + e.r, Math.min(LANE_R - e.r, e.x));

    // bumping into the squad
    if (Math.abs(e.x - g.x) < f.rx + e.r * 0.6 && Math.abs(e.y - sy) < f.ry + e.r * 0.6) {
      if (e.type === 'gloop' || e.type === 'zippy') {
        if (!e.passed) { if (loseSoldiers(1)) hurtEnemy(e, 1e9); else e.passed = true; }
      } else {
        e.biteT -= dt;
        if (e.biteT <= 0) { e.biteT = 0.35; const lost = loseSoldiers(e.spec.bite); if (e.type === 'brute' && lost) hurtEnemy(e, lost * 4 * hpScale(g.L)); }
      }
    }
    // reaching the wall
    if (!e.dead && e.y + e.r * 0.5 >= wy) {
      e.dead = true;
      pop(e.x, wy, '#8e4bd8', 8);
      loseHeart(e.spec.wall);
    }
  }
  g.enemies = g.enemies.filter((e) => !e.dead);

  // --- gates and obstacles slide down the lane
  const front = sy - f.ry;
  for (const th of g.things) {
    th.y += SCROLL * dt;
    if (th.hit) th.hit = Math.max(0, th.hit - dt);
    if (th.kind === 'pair') {
      th.left.pulse = Math.max(0, th.left.pulse - dt); th.right.pulse = Math.max(0, th.right.pulse - dt);
      if (!th.used && th.y + th.h / 2 >= front) {
        th.used = g.x < MID ? 'L' : 'R';
        applyGate(th.used === 'L' ? th.left : th.right, g.x, front - 10);
        if (!g.dragged) { g.dragged = true; $('hint').hidden = true; }
      }
      if (th.used) th.fade += dt;
    } else if (th.kind === 'mini') {
      if (!th.used && th.y + th.h / 2 >= front) {
        th.used = true;
        if (g.x + f.rx * 0.5 > th.x0 && g.x - f.rx * 0.5 < th.x1) { th.got = true; applyGate({ kind: 'add', val: 1 }, (th.x0 + th.x1) / 2, front - 10); }
      }
      if (th.used) th.fade += dt;
    }
  }
  g.things = g.things.filter((th) => th.y - (th.len || 0) < H + 80 && !(th.kind === 'crates' && th.hp <= 0) && !(th.fade > 0.35));
}

// ---------------------------------------------------------------- drawing
function sprite(name, cx, cy, w, squish = 1) {
  const s = sprites[name];
  const h = w * s.ratio * squish;
  ctx.drawImage(s.img, cx - w / 2, cy + (w * s.ratio) / 2 - h, w, h);
}
function rrect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function text(str, x, y, size, color, weight = 800, stroke = null) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (stroke) { ctx.lineWidth = Math.max(3, size / 6); ctx.strokeStyle = stroke; ctx.lineJoin = 'round'; ctx.strokeText(str, x, y); }
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}

const TREE_X = [6, 338, -8, 352, 10, 340, 2, 346, -6, 350];
function drawGround(scroll) {
  ctx.fillStyle = '#79c257'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#d3bf85'; ctx.fillRect(60, 0, 270, H);
  ctx.fillStyle = '#ecdcaa'; ctx.fillRect(LANE_L, 0, LANE_R - LANE_L, H);
  ctx.fillStyle = '#e2d09a';                       // pebbles, so you can feel the squad marching
  const span = 960;
  for (let i = 0; i < 16; i++) {
    const y = ((i * 60 + scroll) % span) - 20;
    ctx.fillRect(LANE_L + 14 + ((i * 89) % 220), y, 14 + (i % 3) * 6, 5);
  }
  for (let i = 0; i < 10; i++) {
    const y = ((i * 122 + ((i * 37) % 50) + scroll) % 1220) - 60;
    sprite('tree', TREE_X[i] + 22, y, 44);
  }
}

function drawGate(gate, x, y, w, h, alpha, big) {
  const st = GATE_STYLE[gate.kind];
  const s = 1 + Math.min(gate.pulse, 0.25) * 0.6;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x + w / 2, y); ctx.scale(s, s);
  rrect(-w / 2, -h / 2, w, h, 12); ctx.fillStyle = st[0]; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = st[1]; ctx.stroke();
  let top, bottom;
  if (gate.kind === 'add') [top, bottom] = ['+' + gate.val, 'SOLDIERS'];
  else if (gate.kind === 'mul') [top, bottom] = ['×' + gate.val, 'SOLDIERS'];
  else if (gate.kind === 'sub') [top, bottom] = ['−' + gate.val, 'SOLDIERS'];
  else [top, bottom] = POWER_LABEL[gate.type];
  const size = gate.kind === 'power' ? (h < 70 ? 22 : 26) : big;
  text(top, 0, -8, size, st[2]);
  ctx.font = `700 13px ${FONT}`; ctx.fillStyle = st[2];
  ctx.fillText(bottom, 0, h / 2 - 15);
  const need = alpha === 1 ? gateNeed(gate) : 0;     // a little bar shows how close the number is to going up
  if (need && (gate.charge > 0 || gate.bumps)) {
    rrect(-w / 2 + 10, h / 2 - 9, w - 20, 5, 2.5); ctx.fillStyle = 'rgba(11,26,68,.55)'; ctx.fill();
    rrect(-w / 2 + 10, h / 2 - 9, Math.max(5, (w - 20) * Math.min(1, gate.charge / need)), 5, 2.5); ctx.fillStyle = '#ffc933'; ctx.fill();
  }
  ctx.restore();
}

function drawThings() {
  for (const th of g.things) {
    if (th.kind === 'pair') {
      const a = th.used ? Math.max(0, 1 - th.fade / 0.35) : 1;
      const big = th.h < 70 ? 34 : 42;
      drawGate(th.left, LANE_L + 2, th.y, 124, th.h, th.used === 'R' ? a * 0.4 : a, big);
      drawGate(th.right, MID + 3, th.y, 124, th.h, th.used === 'L' ? a * 0.4 : a, big);
    } else if (th.kind === 'mini') {
      ctx.save();
      ctx.globalAlpha = th.used ? Math.max(0, 1 - th.fade / 0.35) * (th.got ? 1 : 0.4) : 1;
      rrect(th.x0, th.y - 17, 60, 34, 8); ctx.fillStyle = GATE_STYLE.add[0]; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = GATE_STYLE.add[1]; ctx.stroke();
      text('+1', th.x0 + 30, th.y + 1, 22, '#ffffff');
      ctx.restore();
    } else if (th.kind === 'fence') {
      rrect(th.x, th.y - th.len, 8, th.len, 4); ctx.fillStyle = '#8f99b0'; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = '#6d7790'; ctx.stroke();
    } else if (th.kind === 'crates') {
      const cw = (th.x1 - th.x0) / 3;
      for (let i = 0; i < 3; i++) sprite('crate', th.x0 + cw * (i + 0.5), th.y, cw - 1, 1);
      if (th.hit) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(th.x0, th.y - 21, th.x1 - th.x0, 42); }
      text(String(Math.ceil(th.hp)), (th.x0 + th.x1) / 2, th.y + 1, 32, '#ffffff', 800, '#14275a');
    }
  }
}

function drawEnemies() {
  for (const e of g.enemies) {
    const squish = 1 + Math.sin(g.t * 7 + e.phase) * 0.06;
    if (e.flash > 0) ctx.globalAlpha = 0.8;
    sprite(e.spec.sprite, e.x, e.y, e.w, squish);
    ctx.globalAlpha = 1;
    if (e.type === 'brute') {
      rrect(e.x - 26, e.y - 44, 52, 7, 3.5); ctx.fillStyle = '#14275a'; ctx.fill();
      rrect(e.x - 26, e.y - 44, Math.max(7, 52 * (e.hp / e.maxHp)), 7, 3.5); ctx.fillStyle = '#ff5a6e'; ctx.fill();
    }
  }
}

function drawBossBar() {
  const e = g.boss;
  if (!e || e.dead) return;
  const by = Math.max(66 + safeT, e.y - 108);
  rrect(e.x - 82, by, 164, 34, 12); ctx.fillStyle = '#14275a'; ctx.fill();
  text('KING GLOOP', e.x, by + 11, 13, '#ffffff');
  rrect(e.x - 72, by + 21, 144, 8, 4); ctx.fillStyle = '#2c4aa0'; ctx.fill();
  rrect(e.x - 72, by + 21, Math.max(8, 144 * (e.hp / e.maxHp)), 8, 4); ctx.fillStyle = '#ff5a6e'; ctx.fill();
}

function drawSquad() {
  const f = formation(g.n), sy = squadY();
  const name = g.rocket ? 'soldierRocket' : g.multi ? 'soldierDouble' : g.fast ? 'soldierFast' : 'soldier';
  const bob = reduceMotion.matches ? 0 : 1.5;
  for (let i = 0; i < f.pts.length; i++) {
    const p = f.pts[i];
    sprite(name, g.x + p.x, sy + p.y + Math.sin(g.t * 9 + i * 1.7) * bob, f.w);
  }
  if (g.n > 1) {                                    // head-count badge
    const s = 1 + g.badgePop * 1.2, by = sy - f.ry - 24;
    ctx.save(); ctx.translate(g.x, by); ctx.scale(s, s);
    const bw = g.n > 99 ? 78 : 66;
    rrect(-bw / 2, -16, bw, 32, 16); ctx.fillStyle = '#14275a'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    ctx.fillStyle = '#9cc3ff';
    ctx.beginPath(); ctx.arc(-bw / 2 + 18, -4, 4.5, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(-bw / 2 + 18, 10, 7.5, Math.PI, 0); ctx.fill();
    text(String(g.n), 10, 1, 20, '#ffffff');
    ctx.restore();
  }
}

function drawWall(hearts, maxHearts) {
  const wy = wallTop();
  ctx.fillStyle = '#8f99b0'; ctx.fillRect(0, wy + 16, W, H - wy);
  ctx.fillStyle = '#aab3c8';
  const bw = (W - 14 * 7) / 8;
  for (let i = 0; i < 8; i++) { rrect(i * (bw + 14), wy, bw, 26, 4); ctx.fill(); }
  ctx.fillRect(0, wy + 22, W, 10);
  if (maxHearts) {
    const total = 62 + maxHearts * 36;
    let x = MID - total / 2;
    ctx.font = `800 18px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#14275a';
    ctx.fillText('W A L L', x, wy + 60);
    x += 80;
    for (let i = 0; i < maxHearts; i++) sprite(i < hearts ? 'heart' : 'heartEmpty', x + i * 36, wy + 59, 30);
  }
}

function drawPlay() {
  ctx.save();
  if (g.shake > 0) ctx.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);
  drawGround(g.scroll);
  drawEnemies();
  for (const b of g.bullets) {                      // bullets
    const big = g.rocket ? 1.5 : 1;
    ctx.fillStyle = '#fff3c2'; rrect(b.x - 5 * big, b.y - 2, 10 * big, 20 * big, 5 * big); ctx.fill();
    ctx.fillStyle = g.rocket ? '#ff8a3c' : '#ffc933'; rrect(b.x - 3 * big, b.y, 6 * big, 16 * big, 3 * big); ctx.fill();
    if (g.multi) { ctx.fillStyle = '#ffc933'; rrect(b.x - 3 * big - 20, b.y, 6 * big, 16 * big, 3 * big); ctx.fill(); }
  }
  drawThings();                                     // gates sit above bullets so their numbers stay readable
  drawSquad();
  drawBossBar();
  for (const b of g.bits) { ctx.globalAlpha = Math.min(1, b.life * 4); ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 6.29); ctx.fill(); }
  ctx.globalAlpha = 1;
  drawWall(g.hearts, g.maxHearts);
  for (const t of g.texts) { ctx.globalAlpha = Math.min(1, (0.8 - t.t) * 4); text(t.str, t.x, t.y, t.size, t.color, 800, '#14275a'); }
  ctx.globalAlpha = 1;
  ctx.restore();
}

// The picture behind the title screen: a little wedge of soldiers facing a row of Gloops.
function drawMenu(time) {
  drawGround(0);
  const top = 246 + safeT;
  [[95, 0], [145, 0], [195, 0], [245, 0], [295, 0], [120, 38], [170, 38], [220, 38], [270, 38]].forEach(([x, y], i) =>
    sprite('gloop', x, top + y + 19, 40, 1 + Math.sin(time * 4 + i) * 0.06));
  const base = Math.min(H - 430, top + 150);
  [[195, 0], [170, 36], [220, 36], [145, 72], [195, 72], [245, 72], [120, 108], [170, 108], [220, 108], [270, 108]].forEach(([x, y]) =>
    sprite('soldier', x, base + y + 25, 40));
}

// ---------------------------------------------------------------- screens
const SCREENS = ['title', 'pause', 'failed', 'cleared', 'upgrades', 'levels'];
function showScreen(name) { for (const s of SCREENS) $(s).hidden = s !== name; }
const fmt = (n) => n.toLocaleString('en-US');

function goHome() {
  mode = 'menu'; g = null;
  $('hud').hidden = true; $('hint').hidden = true;
  $('title-coins').textContent = fmt(save.coins);
  $('title-level').textContent = 'LEVEL ' + save.level;
  $('title-best').textContent = save.level > 1 ? `Best: Level ${save.level - 1} cleared` : 'Tip: blue gates add soldiers';
  $('btn-sound').setAttribute('aria-pressed', String(save.sound));
  showScreen('title');
}

const STAR = (on) => `<svg aria-hidden="true" viewBox="0 0 24 24" width="60" height="60"><path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.9-6.2-3.3-6.2 3.3 1.2-6.9-5-4.9 6.9-1z" fill="${on ? '#ffc933' : '#2c4aa0'}" stroke="${on ? '#d99a00' : '#5d78c4'}" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
let pendingReward = null;

function finishLevel() {
  const stars = g.hearts >= g.maxHearts ? 3 : g.hearts >= g.maxHearts - 1 ? 2 : 1;
  const earned = g.coins + stars * 10;
  const first = g.L === save.level;
  save.coins += earned;
  save.stars[g.L] = Math.max(save.stars[g.L] || 0, stars);
  if (first) save.level = g.L + 1;
  persist();
  mode = 'over';
  $('hud').hidden = true;
  $('cleared-level').textContent = 'LEVEL ' + g.L;
  $('cleared-stars').innerHTML = STAR(stars >= 2) + STAR(stars >= 1) + STAR(stars >= 3);
  $('cleared-stars').setAttribute('aria-label', `${stars} of 3 stars`);
  $('stat-squad').textContent = g.n;
  $('stat-kills').textContent = g.kills;
  $('stat-coins').textContent = '+' + earned;
  $('reward-block').hidden = !first;
  pendingReward = null;
  if (first) {
    for (const b of document.querySelectorAll('.reward')) {
      b.disabled = save.up[b.dataset.reward] >= UPGRADES[b.dataset.reward].max;
      b.setAttribute('aria-pressed', 'false');
    }
    const firstOpen = document.querySelector('.reward:not(:disabled)');
    if (firstOpen) { firstOpen.setAttribute('aria-pressed', 'true'); pendingReward = firstOpen.dataset.reward; }
  }
  showScreen('cleared');
}
function claimReward() {
  if (pendingReward) { save.up[pendingReward]++; pendingReward = null; persist(); }
}
function failLevel() {
  save.coins += g.coins; persist();
  mode = 'over';
  $('hud').hidden = true;
  showScreen('failed');
}

function renderUpgrades() {
  $('up-coins').textContent = fmt(save.coins);
  $('up-list').innerHTML = '';
  for (const key of Object.keys(UPGRADES)) {
    const u = UPGRADES[key], lv = save.up[key], maxed = lv >= u.max, cost = upgradeCost(lv);
    const row = document.createElement('div');
    row.className = 'up';
    row.innerHTML = `<div class="up-text"><b>${u.name}</b><span>${u.text(lv)}</span></div>`;
    const btn = document.createElement('button');
    btn.className = 'buy';
    btn.disabled = maxed || save.coins < cost;
    btn.innerHTML = maxed ? 'MAX' : `<span class="coin" aria-hidden="true"></span>${cost}`;
    btn.setAttribute('aria-label', maxed ? `${u.name} is at its maximum` : `Upgrade ${u.name} for ${cost} coins`);
    btn.addEventListener('click', () => { save.coins -= cost; save.up[key]++; persist(); sfx.power(); renderUpgrades(); });
    row.appendChild(btn);
    $('up-list').appendChild(row);
  }
}
function renderLevels() {
  const grid = $('level-grid');
  grid.innerHTML = '';
  for (let L = 1; L <= save.level; L++) {
    const b = document.createElement('button');
    b.className = 'lvl' + (L === save.level ? ' current' : '');
    const stars = save.stars[L] || 0;
    b.innerHTML = `<b>${L}</b><span>${stars ? stars + ' / 3' : 'NEW'}</span>`;
    b.setAttribute('aria-label', `Level ${L}` + (stars ? `, ${stars} of 3 stars` : ''));
    b.addEventListener('click', () => { sfx.tap(); startLevel(L); });
    grid.appendChild(b);
  }
}

function wire() {
  const on = (id, fn) => $(id).addEventListener('click', () => { unlockAudio(); sfx.tap(); fn(); });
  on('btn-play', () => startLevel(save.level));
  on('btn-upgrades', () => { renderUpgrades(); showScreen('upgrades'); });
  on('btn-levels', () => { renderLevels(); showScreen('levels'); });
  on('btn-sound', () => { save.sound = !save.sound; setSound(save.sound); persist(); $('btn-sound').setAttribute('aria-pressed', String(save.sound)); });
  on('btn-pause', () => { if (mode === 'play') { mode = 'paused'; showScreen('pause'); } });
  on('btn-resume', () => { mode = 'play'; showScreen(null); });
  on('btn-restart', () => startLevel(g.L));
  on('btn-quit', goHome);
  on('btn-retry', () => startLevel(g.L));
  on('btn-failed-home', goHome);
  on('btn-next', () => { claimReward(); startLevel(g.L + 1); });
  on('btn-cleared-home', () => { claimReward(); goHome(); });
  for (const b of document.querySelectorAll('[data-back]')) b.addEventListener('click', () => { sfx.tap(); goHome(); });
  for (const b of document.querySelectorAll('.reward')) b.addEventListener('click', () => {
    sfx.tap(); pendingReward = b.dataset.reward;
    for (const o of document.querySelectorAll('.reward')) o.setAttribute('aria-pressed', String(o === b));
  });

  // One finger: wherever you touch, sliding left and right moves the squad by the same amount.
  let drag = null;
  cv.addEventListener('pointerdown', (e) => {
    unlockAudio();
    if (mode !== 'play') return;
    drag = { id: e.pointerId, x0: e.clientX, t0: g.target };
    try { cv.setPointerCapture(e.pointerId); } catch { /* not supported */ }
  });
  cv.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id || mode !== 'play') return;
    g.target = drag.t0 + (e.clientX - drag.x0) / scale;
    if (!g.dragged && Math.abs(e.clientX - drag.x0) > 12) { g.dragged = true; $('hint').hidden = true; }
  });
  const end = (e) => { if (drag && e.pointerId === drag.id) drag = null; };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  document.addEventListener('touchmove', (e) => { if (!e.target.closest || !e.target.closest('.grid')) e.preventDefault(); }, { passive: false });
  document.addEventListener('contextmenu', (e) => e.preventDefault());

  // Arrow keys, for playing on a computer.
  const keys = { ArrowLeft: -1, a: -1, ArrowRight: 1, d: 1 };
  let held = {};
  window.addEventListener('keydown', (e) => { if (keys[e.key] && g) { held[e.key] = keys[e.key]; g.keys = Object.values(held).reduce((s, v) => s + v, 0); g.dragged = true; $('hint').hidden = true; } });
  window.addEventListener('keyup', (e) => { delete held[e.key]; if (g) g.keys = Object.values(held).reduce((s, v) => s + v, 0); });

  document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') { mode = 'paused'; showScreen('pause'); } });
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 200));
}

// ---------------------------------------------------------------- main loop
let last = 0, lastBar = -1, lastCoins = -1;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000 || 0);
  last = now;
  if (mode === 'play') {
    const steps = Math.max(1, Math.round(speed));
    for (let i = 0; i < steps && mode === 'play'; i++) update(speed < 1 ? dt * speed : dt);
  }
  const k = scale * dpr;
  ctx.setTransform(k, 0, 0, k, 0, 0);
  if (g) {
    drawPlay();
    const bar = Math.round(Math.min(1, g.t / g.lv.dur) * 100);
    if (bar !== lastBar) { lastBar = bar; $('hud-bar').style.width = bar + '%'; }
    const coins = save.coins + g.coins;
    if (coins !== lastCoins) { lastCoins = coins; $('hud-coins').textContent = fmt(coins); }
  } else {
    drawMenu(now / 1000);
    drawWall(0, 0);
  }
}

async function boot() {
  resize();
  wire();
  setSound(save.sound);
  const fontReady = document.fonts && document.fonts.load ? document.fonts.load(`800 20px "Baloo 2"`).catch(() => {}) : null;
  [sprites] = await Promise.all([loadSprites(3), fontReady]);
  resize();
  goHome();
  requestAnimationFrame(frame);
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

// A small handle for automated play-testing.
window.__assault = {
  get game() { return g; }, get mode() { return mode; }, save, startLevel, formation, squadY,
  set speed(v) { speed = v; }, set bot(fn) { bot = fn; }, setTarget(x) { if (g) { g.target = x; g.dragged = true; } },
};

boot();
