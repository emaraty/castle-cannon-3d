// 50 Levels x 5 Matches = 250 Deterministic 3D Arabian Castle Battles
// Progressive 5-Explosive Unlock System + Hard Mode & Changing Target Archetypes from Level 25 to 50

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
  castle: { id: 'castle', nameAr: 'قلعة', nameEn: 'Grand Castle' },
  fortress: { id: 'fortress', nameAr: 'حصن', nameEn: 'Armored Fortress' },
  bridge: { id: 'bridge', nameAr: 'جسر حربي', nameEn: 'Siege Bridge' },
  palace: { id: 'palace', nameAr: 'قصر ملكي', nameEn: 'Royal Palace' },
  stronghold: { id: 'stronghold', nameAr: 'معقل محصن', nameEn: 'Twin Stronghold' },
};

const HARD_ROTATION = ['tower', 'castle', 'fortress', 'bridge', 'palace', 'stronghold'];
const EARLY_ROTATION = ['gate', 'tower', 'bridge', 'castle'];

function seeded(seed) {
  let s = (seed * 9301 + 49297) % 233280;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function stone(x, by, z, w, h, d) {
  return { type: 'stone', x, by, z, w, h, d };
}
function basalt(x, by, z, w, h, d) {
  return { type: 'basalt', x, by, z, w, h, d };
}
function plank(x, by, z, w, h, d) {
  return { type: 'plank', x, by, z, w, h, d };
}
function log(x, by, z, r = 0.4, len = 2.6, axis = 'z') {
  return { type: 'log', x, by, z, r, len, axis };
}
function jar(x, by, z, color = 'ruby') {
  return { type: 'jar', x, by, z, color };
}
function barrel(x, by, z) {
  return { type: 'barrel', x, by, z };
}
function dome(x, by, z, r = 0.72) {
  return { type: 'dome', x, by, z, r };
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
  // Cycle through the 5 biomes every 5 levels (1-5, 6-10, 11-15, 16-20, 21-25, then elite cycle 26-50)
  const biome = Math.floor((lvl - 1) / 5) % 5;

  // From Level 25+, EVERY level changes target archetype (tower -> castle -> fortress -> bridge -> palace -> stronghold)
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
  // Levels 1-4: strictly 1 explosive type (Iron Cannonball only!)
  // Level 5+: Fire Bomb unlocks
  // Level 12+: Triple Scatter unlocks
  // Level 20+: Cluster Bomblets unlock
  // Level 28+: Seismic Mega-Nova unlocks
  const ammo = {
    standard: hardMode ? 4 + (matchNum >= 4 ? 1 : 0) : 5 + (lvl <= 4 ? 1 : 0),
    bomb: lvl >= AMMO_UNLOCK_LEVEL.bomb ? (hardMode ? 2 : 1 + (matchNum >= 4 ? 1 : 0)) : 0,
    triple: lvl >= AMMO_UNLOCK_LEVEL.triple ? (hardMode ? 2 : 1) : 0,
    cluster: lvl >= AMMO_UNLOCK_LEVEL.cluster ? (hardMode ? 2 : 1) : 0,
    mega: lvl >= AMMO_UNLOCK_LEVEL.mega ? (matchNum >= 3 ? 2 : 1) : 0,
  };

  // Extra slight pressure on final elite levels 40-50
  if (lvl >= 40 && matchNum <= 3) {
    ammo.standard = Math.max(3, ammo.standard - 1);
  }
  return ammo;
}

// ---------- MATHEMATICALLY STACKED 3D ARCHITECTURAL BUILDERS ----------

function buildGate(lvl, match, biome, rand, hard) {
  const pieces = [];
  const matFn = hard ? basalt : stone;
  const span = 1.65 + (match % 3) * 0.25;
  const h1 = 2.0 + (match % 2) * 0.3;

  // Optional rolling log foundation on matches 3 & 5
  let y0 = 0;
  if (match === 3 || match === 5) {
    for (let lx = -1.6; lx <= 1.61; lx += 1.06) {
      pieces.push(log(lx, 0, 0, 0.4, 2.5, 'z'));
    }
    pieces.push(plank(0, 0.8, 0, 4.8, 0.32, 2.2));
    y0 = 1.12;
  }

  pieces.push(matFn(-span, y0, 0, 0.82, h1, 0.92));
  pieces.push(matFn(span, y0, 0, 0.82, h1, 0.92));

  if (match >= 2) {
    pieces.push(barrel(0, y0, 0));
    pieces.push(jar(-span * 0.48, y0, 0.55, pickColor(rand, biome)));
    pieces.push(jar(span * 0.48, y0, 0.55, pickColor(rand, biome)));
  } else {
    pieces.push(jar(0, y0, 0, pickColor(rand, biome)));
  }

  const deckY = y0 + h1;
  pieces.push(plank(0, deckY, 0, span * 2 + 1.3, 0.34, 1.3));
  const y1 = deckY + 0.34;

  pieces.push(jar(-span * 0.72, y1, 0, pickColor(rand, biome)));
  pieces.push(jar(span * 0.72, y1, 0, pickColor(rand, biome)));

  if (match >= 4 || lvl >= 6) {
    pieces.push(stone(-0.95, y1, 0, 0.7, 1.65, 0.82));
    pieces.push(stone(0.95, y1, 0, 0.7, 1.65, 0.82));
    pieces.push(jar(0, y1, 0, pickColor(rand, biome)));
    pieces.push(plank(0, y1 + 1.65, 0, 2.9, 0.3, 1.1));
    pieces.push(dome(0, y1 + 1.95, 0, 0.72));
  } else {
    pieces.push(dome(0, y1, 0, 0.74));
  }

  return { platformW: 8.2, platformD: 4.8, pieces };
}

function buildTower(lvl, match, biome, rand, hard) {
  // Tall Multi-Tier Watchtower (برج)
  const pieces = [];
  const baseMat = hard ? basalt : stone;
  const tiers = hard ? (match >= 4 ? 4 : 3) : match >= 3 ? 3 : 2;
  const baseHalf = hard ? 1.8 : 1.55;

  let y = 0;
  for (let t = 0; t < tiers; t++) {
    const shrink = t * 0.22;
    const xOff = Math.max(0.95, baseHalf - shrink);
    const h = 1.95 - t * 0.14;
    const pMat = t === 0 ? baseMat : stone;

    pieces.push(pMat(-xOff, y, 0, 0.82, h, 0.95));
    pieces.push(pMat(xOff, y, 0, 0.82, h, 0.95));

    if (t === 0 && hard) {
      // Front armored guard stones in hard mode
      pieces.push(basalt(-0.9, 0, 1.15, 0.72, 1.55, 0.65));
      pieces.push(basalt(0.9, 0, 1.15, 0.72, 1.55, 0.65));
    }

    if ((t + match) % 2 === 1) {
      pieces.push(barrel(0, y, 0));
      if (xOff > 1.25) {
        pieces.push(jar(-xOff * 0.48, y, 0.45, pickColor(rand, biome)));
        pieces.push(jar(xOff * 0.48, y, 0.45, pickColor(rand, biome)));
      }
    } else {
      pieces.push(jar(0, y, 0, pickColor(rand, biome)));
      if (hard && xOff > 1.2) {
        pieces.push(jar(-xOff * 0.52, y, 0, pickColor(rand, biome)));
        pieces.push(jar(xOff * 0.52, y, 0, pickColor(rand, biome)));
      }
    }

    pieces.push(plank(0, y + h, 0, xOff * 2 + 1.25, 0.32, 1.3));
    y += h + 0.32;
  }

  // Crown jars + Royal Arabian Dome
  pieces.push(jar(-1.05, y, 0, pickColor(rand, biome)));
  pieces.push(jar(1.05, y, 0, pickColor(rand, biome)));
  pieces.push(dome(0, y, 0, 0.72));

  // Flanking side target jars on pedestal in hard mode
  if (hard) {
    pieces.push(stone(-3.1, 0, 0, 0.8, 1.6, 0.85));
    pieces.push(jar(-3.1, 1.6, 0, pickColor(rand, biome)));
    pieces.push(stone(3.1, 0, 0, 0.8, 1.6, 0.85));
    pieces.push(jar(3.1, 1.6, 0, pickColor(rand, biome)));
  }

  return { platformW: hard ? 8.8 : 7.8, platformD: 5.0, pieces };
}

function buildCastle(lvl, match, biome, rand, hard) {
  // Wide Twin-Wing Grand Castle (قلعة)
  const pieces = [];
  const pMat = hard ? basalt : stone;
  const h1 = 2.25;

  // 4-pillar base row
  const xs = [-3.1, -1.15, 1.15, 3.1];
  for (const x of xs) {
    pieces.push(pMat(x, 0, -0.35, 0.85, h1, 1.0));
  }

  // Ground targets & barrels inside the 3 archways
  pieces.push(jar(-2.12, 0, -0.35, pickColor(rand, biome)));
  pieces.push(match % 2 === 0 ? barrel(0, 0, -0.35) : jar(0, 0, -0.35, pickColor(rand, biome)));
  pieces.push(jar(2.12, 0, -0.35, pickColor(rand, biome)));

  // Second level decks
  pieces.push(plank(-2.12, h1, -0.35, 2.95, 0.34, 1.3));
  pieces.push(plank(0, h1, -0.35, 2.25, 0.34, 1.3));
  pieces.push(plank(2.12, h1, -0.35, 2.95, 0.34, 1.3));

  const y1 = h1 + 0.34;
  const h2 = 1.85;
  pieces.push(stone(-2.6, y1, -0.35, 0.78, h2, 0.9));
  pieces.push(stone(-0.9, y1, -0.35, 0.78, h2, 0.9));
  pieces.push(stone(0.9, y1, -0.35, 0.78, h2, 0.9));
  pieces.push(stone(2.6, y1, -0.35, 0.78, h2, 0.9));

  pieces.push(barrel(-1.75, y1, -0.35));
  pieces.push(jar(0, y1, -0.35, pickColor(rand, biome)));
  pieces.push(barrel(1.75, y1, -0.35));

  // Upper Battlements
  const y2 = y1 + h2;
  pieces.push(plank(-1.75, y2, -0.35, 2.65, 0.32, 1.2));
  pieces.push(plank(1.75, y2, -0.35, 2.65, 0.32, 1.2));

  const y3 = y2 + 0.32;
  pieces.push(jar(-2.2, y3, -0.35, pickColor(rand, biome)));
  pieces.push(jar(2.2, y3, -0.35, pickColor(rand, biome)));
  pieces.push(dome(-1.25, y3, -0.35, 0.62));
  pieces.push(dome(1.25, y3, -0.35, 0.62));

  // Hard Mode: Front Courtyard Defense Wall + Extra Targets
  if (hard) {
    pieces.push(basalt(-2.2, 0, 1.15, 1.25, 1.45, 0.7));
    pieces.push(basalt(2.2, 0, 1.15, 1.25, 1.45, 0.7));
    pieces.push(jar(-2.2, 1.45, 1.15, pickColor(rand, biome)));
    pieces.push(jar(2.2, 1.45, 1.15, pickColor(rand, biome)));
    if (match >= 3) {
      pieces.push(jar(0, 0, 1.15, pickColor(rand, biome)));
    }
  }

  return { platformW: 9.2, platformD: 5.4, pieces };
}

function buildFortress(lvl, match, biome, rand, hard) {
  // Heavy Armored Basalt Fortress with Front Shields & Inner Vault (حصن)
  const pieces = [];

  // Rear heavy bastion wall
  const rx = [-3.2, -1.1, 1.1, 3.2];
  for (const x of rx) {
    pieces.push(basalt(x, 0, -0.85, 0.92, 2.45, 1.05));
  }
  pieces.push(jar(-2.15, 0, -0.85, pickColor(rand, biome)));
  pieces.push(barrel(0, 0, -0.85));
  pieces.push(jar(2.15, 0, -0.85, pickColor(rand, biome)));

  // Front armored shield row (forces high-arc Cluster/Bomb or heavy breach shots!)
  pieces.push(basalt(-2.6, 0, 0.95, 1.15, 1.95, 0.8));
  pieces.push(basalt(0, 0, 0.95, 1.15, 1.95, 0.8));
  pieces.push(basalt(2.6, 0, 0.95, 1.15, 1.95, 0.8));
  pieces.push(jar(-1.3, 0, 0.95, pickColor(rand, biome)));
  pieces.push(jar(1.3, 0, 0.95, pickColor(rand, biome)));

  // Front parapet plank & jars
  if (match >= 2) {
    pieces.push(plank(-1.3, 1.95, 0.95, 3.6, 0.32, 1.0));
    pieces.push(plank(1.3, 1.95, 0.95, 3.6, 0.32, 1.0));
    pieces.push(jar(-2.4, 2.27, 0.95, pickColor(rand, biome)));
    pieces.push(jar(2.4, 2.27, 0.95, pickColor(rand, biome)));
  }

  // Rear Upper Citadel Deck
  pieces.push(plank(-2.15, 2.45, -0.85, 3.1, 0.36, 1.35));
  pieces.push(plank(2.15, 2.45, -0.85, 3.1, 0.36, 1.35));

  const y1 = 2.81;
  pieces.push(basalt(-1.8, y1, -0.85, 0.85, 2.0, 0.95));
  pieces.push(basalt(1.8, y1, -0.85, 0.85, 2.0, 0.95));
  pieces.push(barrel(-0.6, y1, -0.85));
  pieces.push(barrel(0.6, y1, -0.85));
  pieces.push(jar(-3.0, y1, -0.85, pickColor(rand, biome)));
  pieces.push(jar(3.0, y1, -0.85, pickColor(rand, biome)));

  pieces.push(plank(0, y1 + 2.0, -0.85, 4.6, 0.34, 1.25));
  const y2 = y1 + 2.34;
  pieces.push(jar(-1.3, y2, -0.85, pickColor(rand, biome)));
  pieces.push(jar(1.3, y2, -0.85, pickColor(rand, biome)));
  pieces.push(dome(0, y2, -0.85, 0.8));

  return { platformW: 9.4, platformD: 5.6, pieces };
}

function buildBridge(lvl, match, biome, rand, hard) {
  // Elevated Log & Timber Siege Bridge / Domino Viaduct (جسر حربي)
  const pieces = [];
  const pMat = hard ? basalt : stone;

  // Rolling cedar log rollers underneath!
  const logXs = [-2.5, -0.85, 0.85, 2.5];
  for (const lx of logXs) {
    pieces.push(log(lx, 0, 0, 0.44, 3.0, 'z'));
  }

  // Main Bridge Deck on top of rolling logs
  pieces.push(plank(0, 0.88, 0, 6.8, 0.36, 2.6));
  const y0 = 1.24;

  // Arched Bridge Piers
  pieces.push(pMat(-2.7, y0, 0, 0.8, 2.1, 1.0));
  pieces.push(pMat(-0.9, y0, 0, 0.8, 2.1, 1.0));
  pieces.push(pMat(0.9, y0, 0, 0.8, 2.1, 1.0));
  pieces.push(pMat(2.7, y0, 0, 0.8, 2.1, 1.0));

  pieces.push(jar(-1.8, y0, 0.55, pickColor(rand, biome)));
  pieces.push(barrel(0, y0, -0.45));
  pieces.push(jar(0, y0, 0.65, pickColor(rand, biome)));
  pieces.push(jar(1.8, y0, 0.55, pickColor(rand, biome)));

  if (hard) {
    pieces.push(barrel(-1.8, y0, -0.55));
    pieces.push(barrel(1.8, y0, -0.55));
  }

  // Upper Viaduct Span (continuous bridge beam)
  const y1 = y0 + 2.1;
  pieces.push(plank(0, y1, 0, 6.4, 0.34, 1.3));
  const y2 = y1 + 0.34;

  pieces.push(jar(-2.5, y2, 0, pickColor(rand, biome)));
  pieces.push(jar(-1.1, y2, 0, pickColor(rand, biome)));
  pieces.push(jar(1.1, y2, 0, pickColor(rand, biome)));
  pieces.push(jar(2.5, y2, 0, pickColor(rand, biome)));

  if (hard && match >= 3) {
    pieces.push(jar(0, y2, 0, pickColor(rand, biome)));
    pieces.push(dome(-1.8, y2, 0, 0.56));
    pieces.push(dome(1.8, y2, 0, 0.56));
  } else {
    pieces.push(dome(-1.8, y2, 0, 0.58));
    pieces.push(dome(1.8, y2, 0, 0.58));
  }

  return { platformW: 9.2, platformD: 5.4, pieces };
}

function buildPalace(lvl, match, biome, rand, hard) {
  // Grand 3-Tiered Pyramid Royal Palace (قصر ملكي)
  const pieces = [];
  const pMat = hard ? basalt : stone;

  // Tier 1 (4 wide columns)
  for (const x of [-3.3, -1.1, 1.1, 3.3]) {
    pieces.push(pMat(x, 0, -0.4, 0.88, 2.15, 1.1));
  }
  pieces.push(jar(-2.2, 0, -0.4, pickColor(rand, biome)));
  pieces.push(barrel(0, 0, -0.4));
  pieces.push(jar(2.2, 0, -0.4, pickColor(rand, biome)));

  // Front royal steps with jars
  pieces.push(log(-1.9, 0, 1.1, 0.4, 2.3, 'x'));
  pieces.push(log(1.9, 0, 1.1, 0.4, 2.3, 'x'));
  pieces.push(jar(-1.9, 0.8, 1.1, pickColor(rand, biome)));
  pieces.push(jar(1.9, 0.8, 1.1, pickColor(rand, biome)));
  if (hard) pieces.push(jar(0, 0, 1.1, pickColor(rand, biome)));

  // Tier 1 Deck
  pieces.push(plank(-2.2, 2.15, -0.4, 3.1, 0.34, 1.35));
  pieces.push(plank(0, 2.15, -0.4, 2.2, 0.34, 1.35));
  pieces.push(plank(2.2, 2.15, -0.4, 3.1, 0.34, 1.35));

  // Tier 2 (3 columns)
  const y1 = 2.49;
  for (const x of [-2.1, 0, 2.1]) {
    pieces.push(stone(x, y1, -0.4, 0.82, 1.95, 1.0));
  }
  pieces.push(jar(-1.05, y1, -0.4, pickColor(rand, biome)));
  pieces.push(jar(1.05, y1, -0.4, pickColor(rand, biome)));
  if (match >= 3) {
    pieces.push(barrel(-3.1, y1, -0.4));
    pieces.push(barrel(3.1, y1, -0.4));
  }

  // Tier 2 Deck
  const y2 = y1 + 1.95;
  pieces.push(plank(0, y2, -0.4, 5.4, 0.34, 1.25));
  const y3 = y2 + 0.34;

  // Tier 3 (Royal Dome Sanctum)
  pieces.push(stone(-1.35, y3, -0.4, 0.72, 1.6, 0.85));
  pieces.push(stone(1.35, y3, -0.4, 0.72, 1.6, 0.85));
  pieces.push(jar(0, y3, -0.4, pickColor(rand, biome)));
  pieces.push(jar(-2.2, y3, -0.4, pickColor(rand, biome)));
  pieces.push(jar(2.2, y3, -0.4, pickColor(rand, biome)));

  pieces.push(plank(0, y3 + 1.6, -0.4, 3.6, 0.3, 1.1));
  pieces.push(dome(0, y3 + 1.9, -0.4, 0.85));

  return { platformW: 9.6, platformD: 5.6, pieces };
}

function buildStronghold(lvl, match, biome, rand, hard) {
  // Dual Connected Fortified Keeps with Domino Skybridge (معقل محصن)
  const pieces = [];
  const pMat = hard ? basalt : stone;

  for (const side of [-1, 1]) {
    const cx = side * 2.45;
    pieces.push(pMat(cx - 0.9, 0, -0.25, 0.82, 2.35, 1.05));
    pieces.push(pMat(cx + 0.9, 0, -0.25, 0.82, 2.35, 1.05));
    pieces.push(jar(cx, 0, -0.25, pickColor(rand, biome)));
    pieces.push(plank(cx, 2.35, -0.25, 2.8, 0.34, 1.3));

    const y1 = 2.69;
    pieces.push(stone(cx - 0.85, y1, -0.25, 0.74, 1.9, 0.9));
    pieces.push(stone(cx + 0.85, y1, -0.25, 0.74, 1.9, 0.9));
    pieces.push(barrel(cx, y1, -0.25));
    pieces.push(plank(cx, y1 + 1.9, -0.25, 2.65, 0.32, 1.2));

    const y2 = y1 + 2.22;
    pieces.push(jar(cx - 0.85, y2, -0.25, pickColor(rand, biome)));
    pieces.push(jar(cx + 0.85, y2, -0.25, pickColor(rand, biome)));
    pieces.push(dome(cx, y2, -0.25, 0.52));
  }

  // Center Skybridge + Central Powder Pillar
  pieces.push(basalt(0, 0, -0.25, 0.9, 2.35, 1.0));
  pieces.push(plank(0, 2.35, -0.25, 2.2, 0.34, 1.2));
  pieces.push(jar(0, 2.69, -0.25, pickColor(rand, biome)));
  if (hard) {
    pieces.push(basalt(-1.1, 0, 1.15, 0.85, 1.65, 0.75));
    pieces.push(basalt(1.1, 0, 1.15, 0.85, 1.65, 0.75));
    pieces.push(jar(0, 0, 1.15, pickColor(rand, biome)));
    if (match >= 4) {
      pieces.push(jar(-1.1, 1.65, 1.15, pickColor(rand, biome)));
      pieces.push(jar(1.1, 1.65, 1.15, pickColor(rand, biome)));
    }
  }

  return { platformW: 9.8, platformD: 5.6, pieces };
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
    case 'bridge':
      built = buildBridge(meta.level, match, meta.biome, rand, meta.hardMode);
      break;
    case 'palace':
      built = buildPalace(meta.level, match, meta.biome, rand, meta.hardMode);
      break;
    case 'stronghold':
      built = buildStronghold(meta.level, match, meta.biome, rand, meta.hardMode);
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
