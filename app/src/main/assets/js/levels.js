// 50 Levels x 5 Matches = 250 Deterministic 3D Arabian Castle Battles
// Progressive 5-Explosive Unlock System + Multi-Hit Collapsible Structures
// Levels 1-24: 1-2 hits to collapse structures
// Levels 25-50 (Hard Mode): 2-3 hits to shatter & collapse Castles, Fortresses, Citadels & Keeps!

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

// Levels 1..24: approachable gates, watchtowers, siege bridges & early castles (1-2 hits to topple!)
const EARLY_ROTATION = ['gate', 'tower', 'bridge', 'castle'];

// Levels 25..50: 100% authentic Castles, Fortresses, Citadels, Strongholds, Palaces & Bastions (2-3 hits!)
const HARD_ROTATION = ['castle', 'fortress', 'citadel', 'stronghold', 'palace', 'bastion'];

function seeded(seed) {
  let s = (seed * 9301 + 49297) % 233280;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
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
function keep(x, by, z, w = 1.65, h = 2.3, d = 1.25, dark = true, hp = 3) {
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
  // Generous tactical siege budget for 1-2 hit collapses (Lv1-24) and 2-3 hit castle sieges (Lv25-50)
  const ammo = {
    standard: hardMode ? 6 + (matchNum >= 4 ? 1 : 0) : 6 + (lvl <= 4 ? 1 : 0),
    bomb: lvl >= AMMO_UNLOCK_LEVEL.bomb ? (hardMode ? 2 + (matchNum >= 3 ? 1 : 0) : 2) : 0,
    triple: lvl >= AMMO_UNLOCK_LEVEL.triple ? (hardMode ? 2 : 1) : 0,
    cluster: lvl >= AMMO_UNLOCK_LEVEL.cluster ? (hardMode ? 2 : 1) : 0,
    mega: lvl >= AMMO_UNLOCK_LEVEL.mega ? (matchNum >= 3 ? 2 : 1) : 0,
  };

  if (lvl >= 42 && matchNum <= 2) {
    ammo.standard = Math.max(5, ammo.standard - 1);
  }
  return ammo;
}

// ---------- MATHEMATICALLY STACKED 3D CASTLE & FORTRESS BUILDERS ----------

function buildGate(lvl, match, biome, rand, hard) {
  // Levels 1-24 Gatehouse (1-2 hits to collapse entire gate!)
  const pieces = [];
  const hpMain = lvl <= 3 ? 1 : 2;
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

  pieces.push(stone(-span, y0, 0, 0.82, h1, 0.92, hpMain));
  pieces.push(stone(span, y0, 0, 0.82, h1, 0.92, hpMain));

  if (match >= 2) {
    pieces.push(barrel(0, y0, 0));
    pieces.push(jar(-span * 0.48, y0, 0.55, pickColor(rand, biome)));
    pieces.push(jar(span * 0.48, y0, 0.55, pickColor(rand, biome)));
  } else {
    pieces.push(jar(0, y0, 0, pickColor(rand, biome)));
  }

  const deckY = y0 + h1;
  pieces.push(plank(0, deckY, 0, span * 2 + 1.35, 0.34, 1.3, 1));
  const y1 = deckY + 0.34;

  pieces.push(jar(-span * 0.72, y1, 0, pickColor(rand, biome)));
  pieces.push(jar(span * 0.72, y1, 0, pickColor(rand, biome)));

  if (match >= 4 || lvl >= 6) {
    pieces.push(stone(-0.95, y1, 0, 0.7, 1.55, 0.82, 1));
    pieces.push(stone(0.95, y1, 0, 0.7, 1.55, 0.82, 1));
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
  // Levels 1-24 Watchtower with Castle Battlements (1-2 hits to topple!)
  const pieces = [];
  const hpBase = lvl <= 4 ? 1 : 2;
  const tiers = match >= 3 ? 3 : 2;
  const baseHalf = 1.55;

  let y = 0;
  for (let t = 0; t < tiers; t++) {
    const shrink = t * 0.22;
    const xOff = Math.max(0.95, baseHalf - shrink);
    const h = 1.9 - t * 0.14;
    const hp = t === 0 ? hpBase : 1;

    if (t === 0 && lvl >= 6) {
      pieces.push(turret(-xOff, y, 0, 0.5, h, false, hp));
      pieces.push(turret(xOff, y, 0, 0.5, h, false, hp));
    } else {
      pieces.push(stone(-xOff, y, 0, 0.82, h, 0.95, hp));
      pieces.push(stone(xOff, y, 0, 0.82, h, 0.95, hp));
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

    pieces.push(plank(0, y + h, 0, xOff * 2 + 1.25, 0.32, 1.3, 1));
    y += h + 0.32;
  }

  pieces.push(jar(-1.05, y, 0, pickColor(rand, biome)));
  pieces.push(jar(1.05, y, 0, pickColor(rand, biome)));
  pieces.push(dome(0, y, 0, 0.72));
  pieces.push(flag(0, y + 0.82, 0));

  return { platformW: 7.8, platformD: 5.0, pieces };
}

function buildBridge(lvl, match, biome, rand, hard) {
  // Levels 1-24 Siege Bridge on Rolling Logs (1-2 hits to crash the bridge!)
  const pieces = [];
  const hpPier = lvl <= 6 ? 1 : 2;

  for (const lx of [-2.4, -0.8, 0.8, 2.4]) {
    pieces.push(log(lx, 0, 0, 0.42, 2.9, 'z', 1));
  }
  pieces.push(plank(0, 0.84, 0, 6.6, 0.34, 2.5, 1));
  const y0 = 1.18;

  for (const x of [-2.6, -0.88, 0.88, 2.6]) {
    pieces.push(stone(x, y0, 0, 0.78, 2.0, 0.96, hpPier));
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
  // GRAND ARABIAN CASTLE (قلعة كبرى) — Twin Round Corner Turrets + Arched Gatehouse + Battlements + War Flags!
  const pieces = [];
  const baseHp = hard ? 3 : 2;
  const upperHp = hard ? 2 : 1;
  const dark = hard;
  const h1 = 2.35;

  // Flanking Round Crenellated Castle Turrets (Left & Right) + Inner Gate Pillars
  pieces.push(turret(-3.25, 0, -0.25, 0.62, h1, dark, baseHp));
  pieces.push(turret(3.25, 0, -0.25, 0.62, h1, dark, baseHp));
  pieces.push(hard ? basalt(-1.15, 0, -0.25, 0.86, h1, 1.0, baseHp) : stone(-1.15, 0, -0.25, 0.86, h1, 1.0, baseHp));
  pieces.push(hard ? basalt(1.15, 0, -0.25, 0.86, h1, 1.0, baseHp) : stone(1.15, 0, -0.25, 0.86, h1, 1.0, baseHp));

  // Targets & Gunpowder inside Castle Courtyard Archways
  pieces.push(jar(-2.2, 0, -0.25, pickColor(rand, biome)));
  pieces.push(match % 2 === 0 ? barrel(0, 0, -0.25) : jar(0, 0, -0.25, pickColor(rand, biome)));
  pieces.push(jar(2.2, 0, -0.25, pickColor(rand, biome)));

  // Rampart Walkways
  pieces.push(plank(-2.2, h1, -0.25, 3.05, 0.34, 1.35, hard ? 2 : 1));
  pieces.push(plank(0, h1, -0.25, 2.3, 0.34, 1.35, 1));
  pieces.push(plank(2.2, h1, -0.25, 3.05, 0.34, 1.35, hard ? 2 : 1));

  // Level 2: Upper Castle Keeps & Battlement Parapets
  const y1 = h1 + 0.34;
  const h2 = 1.9;
  pieces.push(turret(-2.7, y1, -0.25, 0.52, h2, dark, upperHp));
  pieces.push(stone(-0.95, y1, -0.25, 0.78, h2, 0.92, upperHp));
  pieces.push(stone(0.95, y1, -0.25, 0.78, h2, 0.92, upperHp));
  pieces.push(turret(2.7, y1, -0.25, 0.52, h2, dark, upperHp));

  pieces.push(barrel(-1.8, y1, -0.25));
  pieces.push(jar(0, y1, -0.25, pickColor(rand, biome)));
  pieces.push(barrel(1.8, y1, -0.25));

  // Upper Castle Battlement Roofs
  const y2 = y1 + h2;
  pieces.push(plank(-1.82, y2, -0.25, 2.75, 0.32, 1.25, 1));
  pieces.push(plank(1.82, y2, -0.25, 2.75, 0.32, 1.25, 1));

  const y3 = y2 + 0.32;
  pieces.push(jar(-2.25, y3, -0.25, pickColor(rand, biome)));
  pieces.push(jar(2.25, y3, -0.25, pickColor(rand, biome)));
  pieces.push(dome(-1.25, y3, -0.25, 0.62));
  pieces.push(dome(1.25, y3, -0.25, 0.62));
  pieces.push(flag(-2.85, y3, -0.25));
  pieces.push(flag(2.85, y3, -0.25));

  // Hard Mode (Lv25+): Front Crenellated Castle Outer Curtain Wall + Guarded Targets!
  if (hard) {
    pieces.push(wall(-2.15, 0, 1.25, 2.1, 1.45, 0.72, true, false, 3));
    pieces.push(wall(2.15, 0, 1.25, 2.1, 1.45, 0.72, true, false, 3));
    pieces.push(jar(-2.15, 1.45, 1.25, pickColor(rand, biome)));
    pieces.push(jar(2.15, 1.45, 1.25, pickColor(rand, biome)));
    if (match >= 3) {
      pieces.push(wall(0, 0, 1.25, 1.8, 1.3, 0.7, true, true, 2));
      pieces.push(jar(0, 1.3, 1.25, pickColor(rand, biome)));
    }
  }

  return { platformW: 9.4, platformD: 5.5, pieces };
}

function buildFortress(lvl, match, biome, rand, hard) {
  // ARMORED BASALT FORTRESS (حصن مدرّع) — Front Battlement Walls + Corner Turrets + Central Keep (2-3 hits!)
  const pieces = [];

  // Rear Heavy Bastion Pillars & Corner Turrets
  pieces.push(turret(-3.3, 0, -0.85, 0.64, 2.5, true, 3));
  pieces.push(basalt(-1.15, 0, -0.85, 0.94, 2.5, 1.05, 3));
  pieces.push(basalt(1.15, 0, -0.85, 0.94, 2.5, 1.05, 3));
  pieces.push(turret(3.3, 0, -0.85, 0.64, 2.5, true, 3));

  pieces.push(jar(-2.2, 0, -0.85, pickColor(rand, biome)));
  pieces.push(barrel(0, 0, -0.85));
  pieces.push(jar(2.2, 0, -0.85, pickColor(rand, biome)));

  // Front Armored Crenellated Fortress Wall & Gatehouse (takes 2-3 hits to breach!)
  pieces.push(wall(-2.45, 0, 1.05, 2.05, 1.85, 0.76, true, false, 3));
  pieces.push(wall(0, 0, 1.05, 1.9, 1.85, 0.76, true, true, 3));
  pieces.push(wall(2.45, 0, 1.05, 2.05, 1.85, 0.76, true, false, 3));

  pieces.push(jar(-1.25, 0, 0.15, pickColor(rand, biome)));
  pieces.push(jar(1.25, 0, 0.15, pickColor(rand, biome)));

  if (match >= 2) {
    pieces.push(jar(-2.45, 1.85, 1.05, pickColor(rand, biome)));
    pieces.push(jar(2.45, 1.85, 1.05, pickColor(rand, biome)));
  }

  // Rear Upper Fortress Rampart Deck
  pieces.push(plank(-2.2, 2.5, -0.85, 3.15, 0.36, 1.35, 2));
  pieces.push(plank(2.2, 2.5, -0.85, 3.15, 0.36, 1.35, 2));

  const y1 = 2.86;
  pieces.push(keep(-1.85, y1, -0.85, 1.05, 2.05, 1.05, true, 3));
  pieces.push(keep(1.85, y1, -0.85, 1.05, 2.05, 1.05, true, 3));
  pieces.push(barrel(-0.62, y1, -0.85));
  pieces.push(barrel(0.62, y1, -0.85));
  pieces.push(jar(-3.15, y1, -0.85, pickColor(rand, biome)));
  pieces.push(jar(3.15, y1, -0.85, pickColor(rand, biome)));

  pieces.push(plank(0, y1 + 2.05, -0.85, 4.7, 0.34, 1.25, 1));
  const y2 = y1 + 2.39;
  pieces.push(jar(-1.35, y2, -0.85, pickColor(rand, biome)));
  pieces.push(jar(1.35, y2, -0.85, pickColor(rand, biome)));
  pieces.push(dome(0, y2, -0.85, 0.8));
  pieces.push(flag(-2.1, y2, -0.85));
  pieces.push(flag(2.1, y2, -0.85));

  return { platformW: 9.6, platformD: 5.7, pieces };
}

function buildCitadel(lvl, match, biome, rand, hard) {
  // IMPERIAL CITADEL (قلعة جبلية) — Rising 3-Tier Castle Keep with 4 Turrets & Arched Walls (2-3 hits!)
  const pieces = [];

  // Tier 1: Wide Castle Base with Outer Turrets & Central Arched Gate
  pieces.push(turret(-3.4, 0, -0.3, 0.64, 2.3, true, 3));
  pieces.push(basalt(-1.25, 0, -0.3, 0.88, 2.3, 1.05, 3));
  pieces.push(basalt(1.25, 0, -0.3, 0.88, 2.3, 1.05, 3));
  pieces.push(turret(3.4, 0, -0.3, 0.64, 2.3, true, 3));

  pieces.push(jar(-2.32, 0, -0.3, pickColor(rand, biome)));
  pieces.push(barrel(0, 0, -0.3));
  pieces.push(jar(2.32, 0, -0.3, pickColor(rand, biome)));

  // Front Battlement Barbican
  pieces.push(wall(0, 0, 1.2, 2.6, 1.5, 0.72, true, true, 3));
  pieces.push(jar(-1.85, 0, 1.1, pickColor(rand, biome)));
  pieces.push(jar(1.85, 0, 1.1, pickColor(rand, biome)));

  // Tier 1 Rampart
  pieces.push(plank(-2.32, 2.3, -0.3, 3.1, 0.34, 1.35, 2));
  pieces.push(plank(0, 2.3, -0.3, 2.4, 0.34, 1.35, 2));
  pieces.push(plank(2.32, 2.3, -0.3, 3.1, 0.34, 1.35, 2));

  // Tier 2: Inner Castle Turrets & Keep
  const y1 = 2.64;
  pieces.push(turret(-2.2, y1, -0.3, 0.56, 2.0, true, 2));
  pieces.push(keep(0, y1, -0.3, 1.15, 2.0, 1.0, true, 3));
  pieces.push(turret(2.2, y1, -0.3, 0.56, 2.0, true, 2));
  pieces.push(jar(-1.15, y1, -0.3, pickColor(rand, biome)));
  pieces.push(jar(1.15, y1, -0.3, pickColor(rand, biome)));
  if (match >= 3) {
    pieces.push(barrel(-3.2, y1, -0.3));
    pieces.push(barrel(3.2, y1, -0.3));
  }

  // Tier 2 Deck
  const y2 = y1 + 2.0;
  pieces.push(plank(0, y2, -0.3, 5.5, 0.34, 1.25, 1));
  const y3 = y2 + 0.34;

  // Tier 3: High Sovereign Castle Crown Keep
  pieces.push(stone(-1.35, y3, -0.3, 0.78, 1.65, 0.9, 2));
  pieces.push(stone(1.35, y3, -0.3, 0.78, 1.65, 0.9, 2));
  pieces.push(jar(0, y3, -0.3, pickColor(rand, biome)));
  pieces.push(jar(-2.35, y3, -0.3, pickColor(rand, biome)));
  pieces.push(jar(2.35, y3, -0.3, pickColor(rand, biome)));

  pieces.push(plank(0, y3 + 1.65, -0.3, 3.7, 0.3, 1.15, 1));
  pieces.push(dome(0, y3 + 1.95, -0.3, 0.85));
  pieces.push(flag(-1.55, y3 + 1.95, -0.3));
  pieces.push(flag(1.55, y3 + 1.95, -0.3));

  return { platformW: 9.8, platformD: 5.7, pieces };
}

function buildStronghold(lvl, match, biome, rand, hard) {
  // TWIN FORTIFIED STRONGHOLD (معقل محصّن) — Dual Armored Keeps + Crenellated Skybridge + Front Watch-Walls
  const pieces = [];

  for (const side of [-1, 1]) {
    const cx = side * 2.5;
    pieces.push(turret(cx - 0.95, 0, -0.3, 0.56, 2.4, true, 3));
    pieces.push(keep(cx + 0.95, 0, -0.3, 0.92, 2.4, 1.05, true, 3));
    pieces.push(jar(cx, 0, -0.3, pickColor(rand, biome)));
    pieces.push(plank(cx, 2.4, -0.3, 2.95, 0.34, 1.35, 2));

    const y1 = 2.74;
    pieces.push(stone(cx - 0.85, y1, -0.3, 0.78, 1.9, 0.95, 2));
    pieces.push(stone(cx + 0.85, y1, -0.3, 0.78, 1.9, 0.95, 2));
    pieces.push(barrel(cx, y1, -0.3));
    pieces.push(plank(cx, y1 + 1.9, -0.3, 2.75, 0.32, 1.22, 1));

    const y2 = y1 + 2.22;
    pieces.push(jar(cx - 0.85, y2, -0.3, pickColor(rand, biome)));
    pieces.push(jar(cx + 0.85, y2, -0.3, pickColor(rand, biome)));
    pieces.push(dome(cx, y2, -0.3, 0.56));
    pieces.push(flag(cx, y2 + 0.7, -0.3));
  }

  // Central Fortified Bridge Keep + Front Shield Battlements
  pieces.push(wall(0, 0, -0.3, 1.85, 2.4, 0.95, true, true, 3));
  pieces.push(plank(0, 2.4, -0.3, 2.25, 0.34, 1.2, 2));
  pieces.push(jar(0, 2.74, -0.3, pickColor(rand, biome)));

  pieces.push(wall(-1.55, 0, 1.2, 1.65, 1.55, 0.72, true, false, 3));
  pieces.push(wall(1.55, 0, 1.2, 1.65, 1.55, 0.72, true, false, 3));
  pieces.push(jar(0, 0, 1.2, pickColor(rand, biome)));
  if (match >= 3) {
    pieces.push(jar(-1.55, 1.55, 1.2, pickColor(rand, biome)));
    pieces.push(jar(1.55, 1.55, 1.2, pickColor(rand, biome)));
  }

  return { platformW: 9.8, platformD: 5.7, pieces };
}

function buildPalace(lvl, match, biome, rand, hard) {
  // ROYAL FORTRESS PALACE (قصر القلعة) — 4 Sandstone/Basalt Turrets + Grand Arched Halls + Twin Domes
  const pieces = [];

  // Tier 1: Grand 4-Turret Fortified Palace Hall
  pieces.push(turret(-3.45, 0, -0.45, 0.62, 2.25, false, 3));
  pieces.push(basalt(-1.2, 0, -0.45, 0.9, 2.25, 1.1, 3));
  pieces.push(basalt(1.2, 0, -0.45, 0.9, 2.25, 1.1, 3));
  pieces.push(turret(3.45, 0, -0.45, 0.62, 2.25, false, 3));

  pieces.push(jar(-2.32, 0, -0.45, pickColor(rand, biome)));
  pieces.push(barrel(0, 0, -0.45));
  pieces.push(jar(2.32, 0, -0.45, pickColor(rand, biome)));

  // Front Palace Courtyard Walls
  pieces.push(wall(-2.05, 0, 1.15, 2.0, 1.35, 0.7, false, false, 2));
  pieces.push(wall(2.05, 0, 1.15, 2.0, 1.35, 0.7, false, false, 2));
  pieces.push(jar(-2.05, 1.35, 1.15, pickColor(rand, biome)));
  pieces.push(jar(2.05, 1.35, 1.15, pickColor(rand, biome)));
  pieces.push(jar(0, 0, 1.15, pickColor(rand, biome)));

  // Tier 1 Deck
  pieces.push(plank(-2.32, 2.25, -0.45, 3.15, 0.34, 1.35, 2));
  pieces.push(plank(0, 2.25, -0.45, 2.35, 0.34, 1.35, 2));
  pieces.push(plank(2.32, 2.25, -0.45, 3.15, 0.34, 1.35, 2));

  // Tier 2: Upper Royal Sanctum Keeps
  const y1 = 2.59;
  pieces.push(keep(-2.2, y1, -0.45, 0.95, 1.95, 1.0, false, 2));
  pieces.push(keep(0, y1, -0.45, 1.0, 1.95, 1.0, true, 3));
  pieces.push(keep(2.2, y1, -0.45, 0.95, 1.95, 1.0, false, 2));
  pieces.push(jar(-1.1, y1, -0.45, pickColor(rand, biome)));
  pieces.push(jar(1.1, y1, -0.45, pickColor(rand, biome)));
  if (match >= 3) {
    pieces.push(barrel(-3.25, y1, -0.45));
    pieces.push(barrel(3.25, y1, -0.45));
  }

  // Tier 2 Roof + Triple Royal Domes & Banners
  const y2 = y1 + 1.95;
  pieces.push(plank(0, y2, -0.45, 5.6, 0.34, 1.25, 1));
  const y3 = y2 + 0.34;

  pieces.push(turret(-2.15, y3, -0.45, 0.48, 1.5, false, 2));
  pieces.push(turret(2.15, y3, -0.45, 0.48, 1.5, false, 2));
  pieces.push(jar(-1.1, y3, -0.45, pickColor(rand, biome)));
  pieces.push(jar(0, y3, -0.45, pickColor(rand, biome)));
  pieces.push(jar(1.1, y3, -0.45, pickColor(rand, biome)));

  pieces.push(plank(0, y3 + 1.5, -0.45, 5.1, 0.3, 1.1, 1));
  pieces.push(dome(0, y3 + 1.8, -0.45, 0.86));
  pieces.push(dome(-1.9, y3 + 1.8, -0.45, 0.54));
  pieces.push(dome(1.9, y3 + 1.8, -0.45, 0.54));
  pieces.push(flag(0, y3 + 2.75, -0.45));

  return { platformW: 9.8, platformD: 5.7, pieces };
}

function buildBastion(lvl, match, biome, rand, hard) {
  // FORTRESS BASTION (برج الحصن) — Colossal Armored Multi-Story Siege Keep Flanked by Battlement Wings!
  const pieces = [];

  // Heavy Central Bastion Tower (3-hit armored foundation -> collapses towering keep!)
  pieces.push(keep(-1.75, 0, -0.25, 1.05, 2.35, 1.15, true, 3));
  pieces.push(keep(1.75, 0, -0.25, 1.05, 2.35, 1.15, true, 3));
  pieces.push(barrel(0, 0, -0.25));
  pieces.push(jar(-0.85, 0, 0.35, pickColor(rand, biome)));
  pieces.push(jar(0.85, 0, 0.35, pickColor(rand, biome)));

  // Flanking Outer Watch-Turrets & Curtain Walls
  pieces.push(turret(-3.45, 0, 0.25, 0.62, 2.15, true, 3));
  pieces.push(turret(3.45, 0, 0.25, 0.62, 2.15, true, 3));
  pieces.push(jar(-3.45, 2.15, 0.25, pickColor(rand, biome)));
  pieces.push(jar(3.45, 2.15, 0.25, pickColor(rand, biome)));

  // Front Armored Gate Wall
  pieces.push(wall(0, 0, 1.25, 2.4, 1.55, 0.72, true, true, 3));

  // Bastion Tier 2
  pieces.push(plank(0, 2.35, -0.25, 4.9, 0.36, 1.4, 2));
  const y1 = 2.71;
  pieces.push(turret(-1.55, y1, -0.25, 0.56, 2.0, true, 2));
  pieces.push(turret(1.55, y1, -0.25, 0.56, 2.0, true, 2));
  pieces.push(jar(0, y1, -0.25, pickColor(rand, biome)));
  pieces.push(jar(-2.35, y1, -0.25, pickColor(rand, biome)));
  pieces.push(jar(2.35, y1, -0.25, pickColor(rand, biome)));

  // Bastion Tier 3
  const y2 = y1 + 2.0;
  pieces.push(plank(0, y2, -0.25, 4.3, 0.34, 1.3, 2));
  const y3 = y2 + 0.34;
  pieces.push(stone(-1.25, y3, -0.25, 0.82, 1.75, 0.95, 2));
  pieces.push(stone(1.25, y3, -0.25, 0.82, 1.75, 0.95, 2));
  pieces.push(barrel(0, y3, -0.25));

  // Crown Keep Battlement
  const y4 = y3 + 1.75;
  pieces.push(plank(0, y4, -0.25, 3.6, 0.32, 1.2, 1));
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
