// 50 Levels x 5 Matches = 250 Deterministic 3D Arabian Castle Battles
// Progressive 5-Explosive Unlock System + Multi-Hit Collapsible Structures
// Levels 1-24: Varied 1-hit, 2-hit & 3-hit structures
// Levels 25-50 (Hard Mode): Varied 2-hit, 3-hit, 4-hit & occasional 5-hit Castles, Fortresses, Citadels & Keeps!

export const PLATFORM_TOP = 2.2;
export const TOTAL_LEVELS = 50;
export const MATCHES_PER_LEVEL = 5;

export const AMMO_UNLOCK_LEVEL = {
  standard: 1, // 1. Iron Cannonball (القذيفة الحديدية)
  bomb: 5,     // 2. Fire Bomb (القذيفة النارية)
  triple: 12,  // 3. Triple Scatter (الطلقة الثلاثية)
  cluster: 20, // 4. Cluster Bomblets (القذيفة العنقودية)
  mega: 28,    // 5. Seismic Mega-Nova (القذيفة الزلزالية)
};

export const STRUCTURE_TYPES = {
  gate: { id: 'gate', nameAr: 'بوابة', nameEn: 'Gatehouse' },
  tower: { id: 'tower', nameAr: 'برج', nameEn: 'Watchtower' },
  bridge: { id: 'bridge', nameAr: 'جسر حربي', nameEn: 'Siege Bridge' },
  castle: { id: 'castle', nameAr: 'قلعة كبرى', nameEn: 'Grand Castle' },
  fortress: { id: 'fortress', nameAr: 'حصن مدرّع', nameEn: 'Armored Fortress' },
  citadel: { id: 'citadel', nameAr: 'قلعة جبلية', nameEn: 'Imperial Citadel' },
  stronghold: { id: 'stronghold', nameAr: 'معقل محصّن', nameEn: 'Twin Stronghold' },
  palace: { id: 'palace', nameAr: 'قصر القلعة', nameEn: 'Fortress Palace' },
  bastion: { id: 'bastion', nameAr: 'برج الحصن', nameEn: 'Fortress Bastion' },
};

// Levels 1..24: gates, watchtowers, siege bridges & early castles (1, 2, or 3 hits to topple!)
const EARLY_ROTATION = ['gate', 'tower', 'bridge', 'castle'];

// Levels 25..50: 100% authentic Castles, Fortresses, Citadels, Strongholds, Palaces & Bastions (2..4 hits & occasional 5 hits!)
const HARD_ROTATION = ['castle', 'fortress', 'citadel', 'stronghold', 'palace', 'bastion'];

function seeded(seed) {
  let s = (seed * 9301 + 49297) % 233280;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

// Deterministic per-block durability helper:
// Levels 1-24 -> returns a varied mix of 1, 2, and 3 hits
function earlyHp(lvl, match, rand, tier = 'main') {
  const r = rand();
  if (tier === 'light') {
    if (lvl <= 6) return 1;
    return r < 0.65 ? 1 : 2;
  }
  if (tier === 'heavy') {
    if (lvl <= 3) return r < 0.5 ? 1 : 2;
    if (lvl <= 10) return r < 0.25 ? 1 : r < 0.72 ? 2 : 3;
    return r < 0.15 ? 1 : r < 0.55 ? 2 : 3;
  }
  // 'main'
  if (lvl <= 2) return match >= 3 && r > 0.6 ? 2 : 1;
  if (lvl <= 8) return r < 0.35 ? 1 : r < 0.8 ? 2 : 3;
  return r < 0.25 ? 1 : r < 0.7 ? 2 : 3;
}

// Levels 25-50 -> returns a varied mix of 2, 3, 4, and occasional 5 hits!
function hardHp(lvl, match, rand, tier = 'main') {
  const r = rand();
  const late = lvl >= 36 || match >= 4;
  if (tier === 'light') {
    return r < 0.7 ? 2 : 3;
  }
  if (tier === 'boss') {
    // Heavy central castle keeps & armored fortress walls: 3-4 hits, and 5 hits frequently on tough matches!
    if (late) return r < 0.2 ? 3 : r < 0.62 ? 4 : 5;
    return r < 0.32 ? 3 : r < 0.78 ? 4 : 5;
  }
  // 'main': 2 to 4 hits (occasionally 5 on late elite levels)
  if (late) return r < 0.18 ? 2 : r < 0.52 ? 3 : r < 0.88 ? 4 : 5;
  return r < 0.26 ? 2 : r < 0.66 ? 3 : r < 0.94 ? 4 : 5;
}

function stone(x, by, z, w, h, d, hp = 2) {
  return { type: 'stone', x, by, z, w, h, d, hp };
}
function basalt(x, by, z, w, h, d, hp = 3) {
  return { type: 'basalt', x, by, z, w, h, d, hp };
}
function plank(x, by, z, w, h, d, hp = 1) {
  return { type: 'plank', x, by, z, w, h, d, hp };
}
function log(x, by, z, r = 0.4, len = 2.6, axis = 'z', hp = 1) {
  return { type: 'log', x, by, z, r, len, axis, hp };
}
function turret(x, by, z, r = 0.62, h = 2.5, dark = false, hp = 3) {
  return { type: 'turret', x, by, z, r, h, dark, hp };
}
function wall(x, by, z, w = 2.4, h = 1.6, d = 0.72, dark = false, isGate = false, hp = 2) {
  return { type: 'wall', x, by, z, w, h, d, dark, isGate, hp };
}
function keep(x, by, z, w = 1.65, h = 2.3, d = 1.25, dark = true, hp = 4) {
  return { type: 'keep', x, by, z, w, h, d, dark, hp };
}
function flag(x, by, z) {
  return { type: 'flag', x, by, z, hp: 1 };
}
function jar(x, by, z, color = 'ruby') {
  return { type: 'jar', x, by, z, color };
}
function barrel(x, by, z) {
  return { type: 'barrel', x, by, z };
}
function dome(x, by, z, r = 0.72) {
  return { type: 'dome', x, by, z, r, hp: 1 };
}

function pickColor(rand, biome) {
  const palettes = [
    ['ruby', 'amber', 'emerald'],
    ['ruby', 'amber', 'emerald'],
    ['sapphire', 'emerald', 'ruby'],
    ['ruby', 'amber', 'ruby'],
    ['sapphire', 'amber', 'ruby', 'emerald'],
  ];
  const p = palettes[biome % palettes.length];
  return p[Math.floor(rand() * p.length)];
}

export function getUnlockedAmmoTypes(levelNum, unlockAll = false) {
  if (unlockAll) return ['standard', 'bomb', 'triple', 'cluster', 'mega'];
  return Object.keys(AMMO_UNLOCK_LEVEL).filter((k) => levelNum >= AMMO_UNLOCK_LEVEL[k]);
}

export function getNewlyUnlockedAmmo(levelNum) {
  for (const [k, req] of Object.entries(AMMO_UNLOCK_LEVEL)) {
    if (req === levelNum && req > 1) return k;
  }
  return null;
}

export function getLevelMeta(levelNum) {
  const lvl = Math.max(1, Math.min(TOTAL_LEVELS, levelNum));
  const hardMode = lvl >= 25;
  const biome = Math.floor((lvl - 1) / 5) % 5;

  const structKey = hardMode
    ? HARD_ROTATION[(lvl - 25) % HARD_ROTATION.length]
    : EARLY_ROTATION[Math.floor((lvl - 1) / 2) % EARLY_ROTATION.length];
  const struct = STRUCTURE_TYPES[structKey];

  return {
    level: lvl,
    biome,
    hardMode,
    structureType: struct,
    nameAr: `${struct.nameAr} ${lvl}`,
    nameEn: `${struct.nameEn} ${lvl}`,
    newlyUnlockedAmmo: getNewlyUnlockedAmmo(lvl),
  };
}

function computeAmmoBudget(lvl, matchNum, hardMode) {
  // Balanced ammo for 1-3 hit collapses (Lv1-24) and 2-5 hit castle sieges (Lv25-50)
  const ammo = {
    standard: hardMode ? 7 + (matchNum >= 3 ? 1 : 0) + (lvl >= 38 ? 1 : 0) : 6 + (lvl >= 10 ? 1 : 0),
    bomb: lvl >= AMMO_UNLOCK_LEVEL.bomb ? (hardMode ? 3 : 2) : 0,
    triple: lvl >= AMMO_UNLOCK_LEVEL.triple ? (hardMode ? 2 : 1) : 0,
    cluster: lvl >= AMMO_UNLOCK_LEVEL.cluster ? (hardMode ? 2 : 1) : 0,
    mega: lvl >= AMMO_UNLOCK_LEVEL.mega ? (matchNum >= 3 ? 2 : 1) : 0,
  };
  return ammo;
}

// ---------- MATHEMATICALLY STACKED 3D CASTLE & FORTRESS BUILDERS ----------

function buildGate(lvl, match, biome, rand, hard) {
  // Levels 1-24 Gatehouse (varied 1, 2, and 3 hit supports!)
  const pieces = [];
  const span = 1.65 + (match % 3) * 0.22;
  const h1 = 2.0 + (match % 2) * 0.25;

  let y0 = 0;
  if (match === 3 || match === 5) {
    for (let lx = -1.6; lx <= 1.61; lx += 1.06) {
      pieces.push(log(lx, 0, 0, 0.4, 2.5, 'z', 1));
    }
    pieces.push(plank(0, 0.8, 0, 4.8, 0.32, 2.2, 1));
    y0 = 1.12;
  }

  pieces.push(stone(-span, y0, 0, 0.82, h1, 0.92, earlyHp(lvl, match, rand, 'main')));
  pieces.push(stone(span, y0, 0, 0.82, h1, 0.92, earlyHp(lvl, match, rand, 'heavy')));

  if (match >= 2) {
    pieces.push(barrel(0, y0, 0));
    pieces.push(jar(-span * 0.48, y0, 0.55, pickColor(rand, biome)));
    pieces.push(jar(span * 0.48, y0, 0.55, pickColor(rand, biome)));
  } else {
    pieces.push(jar(0, y0, 0, pickColor(rand, biome)));
  }

  const deckY = y0 + h1;
  pieces.push(plank(0, deckY, 0, span * 2 + 1.35, 0.34, 1.3, earlyHp(lvl, match, rand, 'light')));
  const y1 = deckY + 0.34;

  pieces.push(jar(-span * 0.72, y1, 0, pickColor(rand, biome)));
  pieces.push(jar(span * 0.72, y1, 0, pickColor(rand, biome)));

  if (match >= 4 || lvl >= 6) {
    pieces.push(stone(-0.95, y1, 0, 0.7, 1.55, 0.82, earlyHp(lvl, match, rand, 'light')));
    pieces.push(stone(0.95, y1, 0, 0.7, 1.55, 0.82, earlyHp(lvl, match, rand, 'main')));
    pieces.push(jar(0, y1, 0, pickColor(rand, biome)));
    pieces.push(plank(0, y1 + 1.55, 0, 2.9, 0.3, 1.1, 1));
    pieces.push(dome(0, y1 + 1.85, 0, 0.72));
    pieces.push(flag(-1.05, y1 + 1.85, 0));
    pieces.push(flag(1.05, y1 + 1.85, 0));
  } else {
    pieces.push(dome(0, y1, 0, 0.74));
    pieces.push(flag(-span, y1, 0));
    pieces.push(flag(span, y1, 0));
  }

  return { platformW: 8.2, platformD: 4.8, pieces };
}

function buildTower(lvl, match, biome, rand, hard) {
  // Levels 1-24 Watchtower with Castle Battlements (varied 1, 2 & 3 hits!)
  const pieces = [];
  const tiers = match >= 3 ? 3 : 2;
  const baseHalf = 1.55;

  let y = 0;
  for (let t = 0; t < tiers; t++) {
    const shrink = t * 0.22;
    const xOff = Math.max(0.95, baseHalf - shrink);
    const h = 1.9 - t * 0.14;
    const tierKind = t === 0 ? 'heavy' : t === 1 ? 'main' : 'light';

    if (t === 0 && lvl >= 6) {
      pieces.push(turret(-xOff, y, 0, 0.5, h, false, earlyHp(lvl, match, rand, tierKind)));
      pieces.push(turret(xOff, y, 0, 0.5, h, false, earlyHp(lvl, match, rand, tierKind)));
    } else {
      pieces.push(stone(-xOff, y, 0, 0.82, h, 0.95, earlyHp(lvl, match, rand, tierKind)));
      pieces.push(stone(xOff, y, 0, 0.82, h, 0.95, earlyHp(lvl, match, rand, tierKind)));
    }

    if ((t + match) % 2 === 1) {
      pieces.push(barrel(0, y, 0));
      if (xOff > 1.25) {
        pieces.push(jar(-xOff * 0.48, y, 0.45, pickColor(rand, biome)));
        pieces.push(jar(xOff * 0.48, y, 0.45, pickColor(rand, biome)));
      }
    } else {
      pieces.push(jar(0, y, 0, pickColor(rand, biome)));
    }

    pieces.push(plank(0, y + h, 0, xOff * 2 + 1.25, 0.32, 1.3, earlyHp(lvl, match, rand, 'light')));
    y += h + 0.32;
  }

  pieces.push(jar(-1.05, y, 0, pickColor(rand, biome)));
  pieces.push(jar(1.05, y, 0, pickColor(rand, biome)));
  pieces.push(dome(0, y, 0, 0.72));
  pieces.push(flag(0, y + 0.82, 0));

  return { platformW: 7.8, platformD: 5.0, pieces };
}

function buildBridge(lvl, match, biome, rand, hard) {
  // Levels 1-24 Siege Bridge on Rolling Logs (1, 2 & 3 hits!)
  const pieces = [];

  for (const lx of [-2.4, -0.8, 0.8, 2.4]) {
    pieces.push(log(lx, 0, 0, 0.42, 2.9, 'z', 1));
  }
  pieces.push(plank(0, 0.84, 0, 6.6, 0.34, 2.5, earlyHp(lvl, match, rand, 'light')));
  const y0 = 1.18;

  for (const [idx, x] of [-2.6, -0.88, 0.88, 2.6].entries()) {
    const kind = idx === 1 || idx === 2 ? 'heavy' : 'main';
    pieces.push(stone(x, y0, 0, 0.78, 2.0, 0.96, earlyHp(lvl, match, rand, kind)));
  }
  pieces.push(jar(-1.74, y0, 0.5, pickColor(rand, biome)));
  pieces.push(barrel(0, y0, -0.4));
  pieces.push(jar(0, y0, 0.6, pickColor(rand, biome)));
  pieces.push(jar(1.74, y0, 0.5, pickColor(rand, biome)));

  const y1 = y0 + 2.0;
  pieces.push(plank(0, y1, 0, 6.3, 0.34, 1.3, 1));
  const y2 = y1 + 0.34;

  pieces.push(jar(-2.4, y2, 0, pickColor(rand, biome)));
  pieces.push(jar(-1.05, y2, 0, pickColor(rand, biome)));
  pieces.push(jar(1.05, y2, 0, pickColor(rand, biome)));
  pieces.push(jar(2.4, y2, 0, pickColor(rand, biome)));
  pieces.push(dome(-1.75, y2, 0, 0.56));
  pieces.push(dome(1.75, y2, 0, 0.56));

  return { platformW: 9.0, platformD: 5.2, pieces };
}

function buildCastle(lvl, match, biome, rand, hard) {
  // GRAND ARABIAN CASTLE (قلعة كبرى) — 1-3 hits (Lv1-24) or 2-5 hits (Lv25-50)!
  const pieces = [];
  const hpFn = (tier) => (hard ? hardHp(lvl, match, rand, tier) : earlyHp(lvl, match, rand, tier));
  const dark = hard;
  const h1 = 2.35;

  pieces.push(turret(-3.25, 0, -0.25, 0.62, h1, dark, hpFn(hard ? 'boss' : 'heavy')));
  pieces.push(turret(3.25, 0, -0.25, 0.62, h1, dark, hpFn(hard ? 'boss' : 'heavy')));
  pieces.push(hard ? basalt(-1.15, 0, -0.25, 0.86, h1, 1.0, hpFn('main')) : stone(-1.15, 0, -0.25, 0.86, h1, 1.0, hpFn('main')));
  pieces.push(hard ? basalt(1.15, 0, -0.25, 0.86, h1, 1.0, hpFn('main')) : stone(1.15, 0, -0.25, 0.86, h1, 1.0, hpFn('main')));

  pieces.push(jar(-2.2, 0, -0.25, pickColor(rand, biome)));
  pieces.push(match % 2 === 0 ? barrel(0, 0, -0.25) : jar(0, 0, -0.25, pickColor(rand, biome)));
  pieces.push(jar(2.2, 0, -0.25, pickColor(rand, biome)));

  pieces.push(plank(-2.2, h1, -0.25, 3.05, 0.34, 1.35, hpFn('light')));
  pieces.push(plank(0, h1, -0.25, 2.3, 0.34, 1.35, hard ? 2 : 1));
  pieces.push(plank(2.2, h1, -0.25, 3.05, 0.34, 1.35, hpFn('light')));

  const y1 = h1 + 0.34;
  const h2 = 1.9;
  pieces.push(turret(-2.7, y1, -0.25, 0.52, h2, dark, hpFn('main')));
  pieces.push(stone(-0.95, y1, -0.25, 0.78, h2, 0.92, hpFn('light')));
  pieces.push(stone(0.95, y1, -0.25, 0.78, h2, 0.92, hpFn('light')));
  pieces.push(turret(2.7, y1, -0.25, 0.52, h2, dark, hpFn('main')));

  pieces.push(barrel(-1.8, y1, -0.25));
  pieces.push(jar(0, y1, -0.25, pickColor(rand, biome)));
  pieces.push(barrel(1.8, y1, -0.25));

  const y2 = y1 + h2;
  pieces.push(plank(-1.82, y2, -0.25, 2.75, 0.32, 1.25, hard ? 2 : 1));
  pieces.push(plank(1.82, y2, -0.25, 2.75, 0.32, 1.25, hard ? 2 : 1));

  const y3 = y2 + 0.32;
  pieces.push(jar(-2.25, y3, -0.25, pickColor(rand, biome)));
  pieces.push(jar(2.25, y3, -0.25, pickColor(rand, biome)));
  pieces.push(dome(-1.25, y3, -0.25, 0.62));
  pieces.push(dome(1.25, y3, -0.25, 0.62));
  pieces.push(flag(-2.85, y3, -0.25));
  pieces.push(flag(2.85, y3, -0.25));

  if (hard) {
    pieces.push(wall(-2.15, 0, 1.25, 2.1, 1.45, 0.72, true, false, hardHp(lvl, match, rand, 'main')));
    pieces.push(wall(2.15, 0, 1.25, 2.1, 1.45, 0.72, true, false, hardHp(lvl, match, rand, 'main')));
    pieces.push(jar(-2.15, 1.45, 1.25, pickColor(rand, biome)));
    pieces.push(jar(2.15, 1.45, 1.25, pickColor(rand, biome)));
    if (match >= 3) {
      pieces.push(wall(0, 0, 1.25, 1.8, 1.3, 0.7, true, true, hardHp(lvl, match, rand, 'boss')));
      pieces.push(jar(0, 1.3, 1.25, pickColor(rand, biome)));
    }
  }

  return { platformW: 9.4, platformD: 5.5, pieces };
}

function buildFortress(lvl, match, biome, rand, hard) {
  // ARMORED BASALT FORTRESS (حصن مدرّع) — 2 to 4 hits, with 5-hit central armored keeps!
  const pieces = [];

  pieces.push(turret(-3.3, 0, -0.85, 0.64, 2.5, true, hardHp(lvl, match, rand, 'boss')));
  pieces.push(basalt(-1.15, 0, -0.85, 0.94, 2.5, 1.05, hardHp(lvl, match, rand, 'main')));
  pieces.push(basalt(1.15, 0, -0.85, 0.94, 2.5, 1.05, hardHp(lvl, match, rand, 'main')));
  pieces.push(turret(3.3, 0, -0.85, 0.64, 2.5, true, hardHp(lvl, match, rand, 'boss')));

  pieces.push(jar(-2.2, 0, -0.85, pickColor(rand, biome)));
  pieces.push(barrel(0, 0, -0.85));
  pieces.push(jar(2.2, 0, -0.85, pickColor(rand, biome)));

  // Front Armored Crenellated Fortress Wall & Gatehouse (3-5 hits!)
  pieces.push(wall(-2.45, 0, 1.05, 2.05, 1.85, 0.76, true, false, hardHp(lvl, match, rand, 'main')));
  pieces.push(wall(0, 0, 1.05, 1.9, 1.85, 0.76, true, true, hardHp(lvl, match, rand, 'boss')));
  pieces.push(wall(2.45, 0, 1.05, 2.05, 1.85, 0.76, true, false, hardHp(lvl, match, rand, 'main')));

  pieces.push(jar(-1.25, 0, 0.15, pickColor(rand, biome)));
  pieces.push(jar(1.25, 0, 0.15, pickColor(rand, biome)));

  if (match >= 2) {
    pieces.push(jar(-2.45, 1.85, 1.05, pickColor(rand, biome)));
    pieces.push(jar(2.45, 1.85, 1.05, pickColor(rand, biome)));
  }

  pieces.push(plank(-2.2, 2.5, -0.85, 3.15, 0.36, 1.35, hardHp(lvl, match, rand, 'light')));
  pieces.push(plank(2.2, 2.5, -0.85, 3.15, 0.36, 1.35, hardHp(lvl, match, rand, 'light')));

  const y1 = 2.86;
  pieces.push(keep(-1.85, y1, -0.85, 1.05, 2.05, 1.05, true, hardHp(lvl, match, rand, 'boss')));
  pieces.push(keep(1.85, y1, -0.85, 1.05, 2.05, 1.05, true, hardHp(lvl, match, rand, 'boss')));
  pieces.push(barrel(-0.62, y1, -0.85));
  pieces.push(barrel(0.62, y1, -0.85));
  pieces.push(jar(-3.15, y1, -0.85, pickColor(rand, biome)));
  pieces.push(jar(3.15, y1, -0.85, pickColor(rand, biome)));

  pieces.push(plank(0, y1 + 2.05, -0.85, 4.7, 0.34, 1.25, 2));
  const y2 = y1 + 2.39;
  pieces.push(jar(-1.35, y2, -0.85, pickColor(rand, biome)));
  pieces.push(jar(1.35, y2, -0.85, pickColor(rand, biome)));
  pieces.push(dome(0, y2, -0.85, 0.8));
  pieces.push(flag(-2.1, y2, -0.85));
  pieces.push(flag(2.1, y2, -0.85));

  return { platformW: 9.6, platformD: 5.7, pieces };
}

function buildCitadel(lvl, match, biome, rand, hard) {
  // IMPERIAL CITADEL (قلعة جبلية) — 2 to 5 hits across tiers!
  const pieces = [];

  pieces.push(turret(-3.4, 0, -0.3, 0.64, 2.3, true, hardHp(lvl, match, rand, 'boss')));
  pieces.push(basalt(-1.25, 0, -0.3, 0.88, 2.3, 1.05, hardHp(lvl, match, rand, 'main')));
  pieces.push(basalt(1.25, 0, -0.3, 0.88, 2.3, 1.05, hardHp(lvl, match, rand, 'main')));
  pieces.push(turret(3.4, 0, -0.3, 0.64, 2.3, true, hardHp(lvl, match, rand, 'boss')));

  pieces.push(jar(-2.32, 0, -0.3, pickColor(rand, biome)));
  pieces.push(barrel(0, 0, -0.3));
  pieces.push(jar(2.32, 0, -0.3, pickColor(rand, biome)));

  pieces.push(wall(0, 0, 1.2, 2.6, 1.5, 0.72, true, true, hardHp(lvl, match, rand, 'boss')));
  pieces.push(jar(-1.85, 0, 1.1, pickColor(rand, biome)));
  pieces.push(jar(1.85, 0, 1.1, pickColor(rand, biome)));

  pieces.push(plank(-2.32, 2.3, -0.3, 3.1, 0.34, 1.35, hardHp(lvl, match, rand, 'light')));
  pieces.push(plank(0, 2.3, -0.3, 2.4, 0.34, 1.35, hardHp(lvl, match, rand, 'light')));
  pieces.push(plank(2.32, 2.3, -0.3, 3.1, 0.34, 1.35, hardHp(lvl, match, rand, 'light')));

  const y1 = 2.64;
  pieces.push(turret(-2.2, y1, -0.3, 0.56, 2.0, true, hardHp(lvl, match, rand, 'main')));
  pieces.push(keep(0, y1, -0.3, 1.15, 2.0, 1.0, true, hardHp(lvl, match, rand, 'boss')));
  pieces.push(turret(2.2, y1, -0.3, 0.56, 2.0, true, hardHp(lvl, match, rand, 'main')));
  pieces.push(jar(-1.15, y1, -0.3, pickColor(rand, biome)));
  pieces.push(jar(1.15, y1, -0.3, pickColor(rand, biome)));
  if (match >= 3) {
    pieces.push(barrel(-3.2, y1, -0.3));
    pieces.push(barrel(3.2, y1, -0.3));
  }

  const y2 = y1 + 2.0;
  pieces.push(plank(0, y2, -0.3, 5.5, 0.34, 1.25, 2));
  const y3 = y2 + 0.34;

  pieces.push(stone(-1.35, y3, -0.3, 0.78, 1.65, 0.9, hardHp(lvl, match, rand, 'light')));
  pieces.push(stone(1.35, y3, -0.3, 0.78, 1.65, 0.9, hardHp(lvl, match, rand, 'light')));
  pieces.push(jar(0, y3, -0.3, pickColor(rand, biome)));
  pieces.push(jar(-2.35, y3, -0.3, pickColor(rand, biome)));
  pieces.push(jar(2.35, y3, -0.3, pickColor(rand, biome)));

  pieces.push(plank(0, y3 + 1.65, -0.3, 3.7, 0.3, 1.15, 2));
  pieces.push(dome(0, y3 + 1.95, -0.3, 0.85));
  pieces.push(flag(-1.55, y3 + 1.95, -0.3));
  pieces.push(flag(1.55, y3 + 1.95, -0.3));

  return { platformW: 9.8, platformD: 5.7, pieces };
}

function buildStronghold(lvl, match, biome, rand, hard) {
  // TWIN FORTIFIED STRONGHOLD (معقل محصّن) — 2 to 5 hits!
  const pieces = [];

  for (const side of [-1, 1]) {
    const cx = side * 2.5;
    pieces.push(turret(cx - 0.95, 0, -0.3, 0.56, 2.4, true, hardHp(lvl, match, rand, 'main')));
    pieces.push(keep(cx + 0.95, 0, -0.3, 0.92, 2.4, 1.05, true, hardHp(lvl, match, rand, 'boss')));
    pieces.push(jar(cx, 0, -0.3, pickColor(rand, biome)));
    pieces.push(plank(cx, 2.4, -0.3, 2.95, 0.34, 1.35, hardHp(lvl, match, rand, 'light')));

    const y1 = 2.74;
    pieces.push(stone(cx - 0.85, y1, -0.3, 0.78, 1.9, 0.95, hardHp(lvl, match, rand, 'main')));
    pieces.push(stone(cx + 0.85, y1, -0.3, 0.78, 1.9, 0.95, hardHp(lvl, match, rand, 'main')));
    pieces.push(barrel(cx, y1, -0.3));
    pieces.push(plank(cx, y1 + 1.9, -0.3, 2.75, 0.32, 1.22, 2));

    const y2 = y1 + 2.22;
    pieces.push(jar(cx - 0.85, y2, -0.3, pickColor(rand, biome)));
    pieces.push(jar(cx + 0.85, y2, -0.3, pickColor(rand, biome)));
    pieces.push(dome(cx, y2, -0.3, 0.56));
    pieces.push(flag(cx, y2 + 0.7, -0.3));
  }

  pieces.push(wall(0, 0, -0.3, 1.85, 2.4, 0.95, true, true, hardHp(lvl, match, rand, 'boss')));
  pieces.push(plank(0, 2.4, -0.3, 2.25, 0.34, 1.2, 2));
  pieces.push(jar(0, 2.74, -0.3, pickColor(rand, biome)));

  pieces.push(wall(-1.55, 0, 1.2, 1.65, 1.55, 0.72, true, false, hardHp(lvl, match, rand, 'main')));
  pieces.push(wall(1.55, 0, 1.2, 1.65, 1.55, 0.72, true, false, hardHp(lvl, match, rand, 'main')));
  pieces.push(jar(0, 0, 1.2, pickColor(rand, biome)));
  if (match >= 3) {
    pieces.push(jar(-1.55, 1.55, 1.2, pickColor(rand, biome)));
    pieces.push(jar(1.55, 1.55, 1.2, pickColor(rand, biome)));
  }

  return { platformW: 9.8, platformD: 5.7, pieces };
}

function buildPalace(lvl, match, biome, rand, hard) {
  // ROYAL FORTRESS PALACE (قصر القلعة) — 2 to 5 hits!
  const pieces = [];

  pieces.push(turret(-3.45, 0, -0.45, 0.62, 2.25, false, hardHp(lvl, match, rand, 'boss')));
  pieces.push(basalt(-1.2, 0, -0.45, 0.9, 2.25, 1.1, hardHp(lvl, match, rand, 'main')));
  pieces.push(basalt(1.2, 0, -0.45, 0.9, 2.25, 1.1, hardHp(lvl, match, rand, 'main')));
  pieces.push(turret(3.45, 0, -0.45, 0.62, 2.25, false, hardHp(lvl, match, rand, 'boss')));

  pieces.push(jar(-2.32, 0, -0.45, pickColor(rand, biome)));
  pieces.push(barrel(0, 0, -0.45));
  pieces.push(jar(2.32, 0, -0.45, pickColor(rand, biome)));

  pieces.push(wall(-2.05, 0, 1.15, 2.0, 1.35, 0.7, false, false, hardHp(lvl, match, rand, 'light')));
  pieces.push(wall(2.05, 0, 1.15, 2.0, 1.35, 0.7, false, false, hardHp(lvl, match, rand, 'light')));
  pieces.push(jar(-2.05, 1.35, 1.15, pickColor(rand, biome)));
  pieces.push(jar(2.05, 1.35, 1.15, pickColor(rand, biome)));
  pieces.push(jar(0, 0, 1.15, pickColor(rand, biome)));

  pieces.push(plank(-2.32, 2.25, -0.45, 3.15, 0.34, 1.35, hardHp(lvl, match, rand, 'light')));
  pieces.push(plank(0, 2.25, -0.45, 2.35, 0.34, 1.35, 2));
  pieces.push(plank(2.32, 2.25, -0.45, 3.15, 0.34, 1.35, hardHp(lvl, match, rand, 'light')));

  const y1 = 2.59;
  pieces.push(keep(-2.2, y1, -0.45, 0.95, 1.95, 1.0, false, hardHp(lvl, match, rand, 'main')));
  pieces.push(keep(0, y1, -0.45, 1.0, 1.95, 1.0, true, hardHp(lvl, match, rand, 'boss')));
  pieces.push(keep(2.2, y1, -0.45, 0.95, 1.95, 1.0, false, hardHp(lvl, match, rand, 'main')));
  pieces.push(jar(-1.1, y1, -0.45, pickColor(rand, biome)));
  pieces.push(jar(1.1, y1, -0.45, pickColor(rand, biome)));
  if (match >= 3) {
    pieces.push(barrel(-3.25, y1, -0.45));
    pieces.push(barrel(3.25, y1, -0.45));
  }

  const y2 = y1 + 1.95;
  pieces.push(plank(0, y2, -0.45, 5.6, 0.34, 1.25, 2));
  const y3 = y2 + 0.34;

  pieces.push(turret(-2.15, y3, -0.45, 0.48, 1.5, false, hardHp(lvl, match, rand, 'light')));
  pieces.push(turret(2.15, y3, -0.45, 0.48, 1.5, false, hardHp(lvl, match, rand, 'light')));
  pieces.push(jar(-1.1, y3, -0.45, pickColor(rand, biome)));
  pieces.push(jar(0, y3, -0.45, pickColor(rand, biome)));
  pieces.push(jar(1.1, y3, -0.45, pickColor(rand, biome)));

  pieces.push(plank(0, y3 + 1.5, -0.45, 5.1, 0.3, 1.1, 2));
  pieces.push(dome(0, y3 + 1.8, -0.45, 0.86));
  pieces.push(dome(-1.9, y3 + 1.8, -0.45, 0.54));
  pieces.push(dome(1.9, y3 + 1.8, -0.45, 0.54));
  pieces.push(flag(0, y3 + 2.75, -0.45));

  return { platformW: 9.8, platformD: 5.7, pieces };
}

function buildBastion(lvl, match, biome, rand, hard) {
  // FORTRESS BASTION (برج الحصن) — Colossal Siege Keep (2 to 5 hits!)
  const pieces = [];

  pieces.push(keep(-1.75, 0, -0.25, 1.05, 2.35, 1.15, true, hardHp(lvl, match, rand, 'boss')));
  pieces.push(keep(1.75, 0, -0.25, 1.05, 2.35, 1.15, true, hardHp(lvl, match, rand, 'boss')));
  pieces.push(barrel(0, 0, -0.25));
  pieces.push(jar(-0.85, 0, 0.35, pickColor(rand, biome)));
  pieces.push(jar(0.85, 0, 0.35, pickColor(rand, biome)));

  pieces.push(turret(-3.45, 0, 0.25, 0.62, 2.15, true, hardHp(lvl, match, rand, 'main')));
  pieces.push(turret(3.45, 0, 0.25, 0.62, 2.15, true, hardHp(lvl, match, rand, 'main')));
  pieces.push(jar(-3.45, 2.15, 0.25, pickColor(rand, biome)));
  pieces.push(jar(3.45, 2.15, 0.25, pickColor(rand, biome)));

  pieces.push(wall(0, 0, 1.25, 2.4, 1.55, 0.72, true, true, hardHp(lvl, match, rand, 'boss')));

  pieces.push(plank(0, 2.35, -0.25, 4.9, 0.36, 1.4, hardHp(lvl, match, rand, 'light')));
  const y1 = 2.71;
  pieces.push(turret(-1.55, y1, -0.25, 0.56, 2.0, true, hardHp(lvl, match, rand, 'main')));
  pieces.push(turret(1.55, y1, -0.25, 0.56, 2.0, true, hardHp(lvl, match, rand, 'main')));
  pieces.push(jar(0, y1, -0.25, pickColor(rand, biome)));
  pieces.push(jar(-2.35, y1, -0.25, pickColor(rand, biome)));
  pieces.push(jar(2.35, y1, -0.25, pickColor(rand, biome)));

  const y2 = y1 + 2.0;
  pieces.push(plank(0, y2, -0.25, 4.3, 0.34, 1.3, 2));
  const y3 = y2 + 0.34;
  pieces.push(stone(-1.25, y3, -0.25, 0.82, 1.75, 0.95, hardHp(lvl, match, rand, 'light')));
  pieces.push(stone(1.25, y3, -0.25, 0.82, 1.75, 0.95, hardHp(lvl, match, rand, 'light')));
  pieces.push(barrel(0, y3, -0.25));

  const y4 = y3 + 1.75;
  pieces.push(plank(0, y4, -0.25, 3.6, 0.32, 1.2, 2));
  const y5 = y4 + 0.32;
  pieces.push(jar(-1.15, y5, -0.25, pickColor(rand, biome)));
  pieces.push(jar(1.15, y5, -0.25, pickColor(rand, biome)));
  pieces.push(dome(0, y5, -0.25, 0.78));
  pieces.push(flag(-1.6, y5, -0.25));
  pieces.push(flag(1.6, y5, -0.25));

  return { platformW: 9.8, platformD: 5.7, pieces };
}

export function getMatchData(levelNum, matchNum = 1) {
  const meta = getLevelMeta(levelNum);
  const match = Math.max(1, Math.min(MATCHES_PER_LEVEL, matchNum));
  const rand = seeded(meta.level * 37 + match * 131 + 7);

  let built;
  switch (meta.structureType.id) {
    case 'tower':
      built = buildTower(meta.level, match, meta.biome, rand, meta.hardMode);
      break;
    case 'castle':
      built = buildCastle(meta.level, match, meta.biome, rand, meta.hardMode);
      break;
    case 'fortress':
      built = buildFortress(meta.level, match, meta.biome, rand, meta.hardMode);
      break;
    case 'citadel':
      built = buildCitadel(meta.level, match, meta.biome, rand, meta.hardMode);
      break;
    case 'bridge':
      built = buildBridge(meta.level, match, meta.biome, rand, meta.hardMode);
      break;
    case 'palace':
      built = buildPalace(meta.level, match, meta.biome, rand, meta.hardMode);
      break;
    case 'stronghold':
      built = buildStronghold(meta.level, match, meta.biome, rand, meta.hardMode);
      break;
    case 'bastion':
      built = buildBastion(meta.level, match, meta.biome, rand, meta.hardMode);
      break;
    default:
      built = buildGate(meta.level, match, meta.biome, rand, meta.hardMode);
      break;
  }

  return {
    id: meta.level,
    level: meta.level,
    match,
    biome: meta.biome,
    hardMode: meta.hardMode,
    structureType: meta.structureType,
    nameAr: meta.nameAr,
    nameEn: meta.nameEn,
    newlyUnlockedAmmo: match === 1 ? meta.newlyUnlockedAmmo : null,
    ammo: computeAmmoBudget(meta.level, match, meta.hardMode),
    platformW: built.platformW,
    platformD: built.platformD,
    pieces: built.pieces,
  };
}
