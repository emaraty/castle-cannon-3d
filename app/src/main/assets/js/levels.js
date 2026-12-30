// 50 Levels x 5 Matches = 250 Deterministic 3D Castle & Fortress Sieges
// v4.0: EVERY target is a real castle / fortress piece (round towers, curtain walls,
//       arched gatehouses & keeps) inspired by classic storybook castles — no flags.
// Levels 1-24: varied 1-hit, 2-hit & 3-hit castle pieces
// Levels 25-50 (Hard Mode): varied 2-hit, 3-hit, 4-hit & occasional 5-hit fortresses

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
  gate: { id: 'gate', nameAr: 'حصن البوابة', nameEn: 'Gate Fort' },
  tower: { id: 'tower', nameAr: 'برج القلعة', nameEn: 'Castle Tower' },
  fort: { id: 'fort', nameAr: 'حصن الأبراج', nameEn: 'Towered Fort' },
  castle: { id: 'castle', nameAr: 'قلعة كبرى', nameEn: 'Grand Castle' },
  fortress: { id: 'fortress', nameAr: 'حصن مدرّع', nameEn: 'Armored Fortress' },
  citadel: { id: 'citadel', nameAr: 'قلعة جبلية', nameEn: 'Imperial Citadel' },
  stronghold: { id: 'stronghold', nameAr: 'معقل محصّن', nameEn: 'Twin Stronghold' },
  palace: { id: 'palace', nameAr: 'قصر القلعة', nameEn: 'Fortress Palace' },
  bastion: { id: 'bastion', nameAr: 'برج الحصن', nameEn: 'Fortress Bastion' },
};

// Levels 1..24: gate forts, castle towers, towered forts & grand castles (1, 2 or 3 hits)
const EARLY_ROTATION = ['gate', 'tower', 'fort', 'castle'];

// Levels 25..50: castles, fortresses, citadels, strongholds, palaces & bastions (2..5 hits)
const HARD_ROTATION = ['castle', 'fortress', 'citadel', 'stronghold', 'palace', 'bastion'];

function seeded(seed) {
  let s = (seed * 9301 + 49297) % 233280;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

// Deterministic per-piece durability helper:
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
    if (late) return r < 0.2 ? 3 : r < 0.62 ? 4 : 5;
    return r < 0.32 ? 3 : r < 0.78 ? 4 : 5;
  }
  // 'main': 2 to 4 hits (occasionally 5 on late elite levels)
  if (late) return r < 0.18 ? 2 : r < 0.52 ? 3 : r < 0.88 ? 4 : 5;
  return r < 0.26 ? 2 : r < 0.66 ? 3 : r < 0.94 ? 4 : 5;
}

// ---------- CASTLE PIECE FACTORIES (every piece is a target) ----------

// Round stone tower. roof: 'crenel' (battlements) | 'cone' (terracotta conical roof)
function tower(x, by, z, r, h, roof, hp, tint) {
  return { type: 'ctower', target: true, x, by, z, r, h, roof, hp, tint };
}

// Square masonry block. style: 'wall' (curtain wall) | 'gate' (arched double door) | 'keep'
// roof: 'crenel' | 'pyramid'
function block(x, by, z, w, h, d, style, roof, hp, tint) {
  return { type: 'cblock', target: true, x, by, z, w, h, d, style, roof, hp, tint };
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

function computeAmmoBudget(lvl, matchNum, hardMode, pieces) {
  // Iron balls scale with the real HP of the ground-level castle pieces
  // (upper turrets collapse for free when their base is destroyed).
  const baseHp = pieces.filter((p) => p.target && p.by === 0).reduce((s, p) => s + (p.hp || 1), 0);
  const standard = hardMode
    ? Math.max(7, Math.min(16, Math.ceil(baseHp * 0.55) + 2))
    : Math.max(6, Math.min(14, Math.ceil(baseHp * 0.7) + 2));
  return {
    standard,
    bomb: lvl >= AMMO_UNLOCK_LEVEL.bomb ? (hardMode ? 3 : 2) : 0,
    triple: lvl >= AMMO_UNLOCK_LEVEL.triple ? (hardMode ? 2 : 1) : 0,
    cluster: lvl >= AMMO_UNLOCK_LEVEL.cluster ? (hardMode ? 2 : 1) : 0,
    mega: lvl >= AMMO_UNLOCK_LEVEL.mega ? (matchNum >= 3 ? 2 : 1) : 0,
  };
}

// ---------- EARLY CASTLES (Levels 1-24) ----------

function buildGateFort(lvl, match, tint, rand) {
  // حصن البوابة — two round crenellated towers guarding an arched gatehouse
  const P = [];
  const hpE = (t) => earlyHp(lvl, match, rand, t);
  const tr = 0.72;
  const th = 2.5 + (match % 2) * 0.25;
  const roof = match % 2 === 0 ? 'cone' : 'crenel';
  P.push(tower(-2.55, 0, 0, tr, th, roof, hpE('heavy'), tint));
  P.push(tower(2.55, 0, 0, tr, th, roof, hpE('heavy'), tint));
  P.push(block(0, 0, 0.05, 1.8, 2.25, 1.0, 'gate', 'crenel', hpE('main'), tint));
  if (match >= 3 || lvl >= 5) {
    P.push(block(-1.4, 0, -0.1, 1.05, 1.7, 0.66, 'wall', 'crenel', hpE('light'), tint));
    P.push(block(1.4, 0, -0.1, 1.05, 1.7, 0.66, 'wall', 'crenel', hpE('light'), tint));
  }
  return { platformW: 8.4, platformD: 4.8, pieces: P };
}

function buildCastleTower(lvl, match, tint, rand) {
  // برج القلعة — tall conical-roof donjon flanked by battlemented walls & small towers
  const P = [];
  const hpE = (t) => earlyHp(lvl, match, rand, t);
  P.push(tower(0, 0, -0.45, 0.85, 3.3 + (match >= 3 ? 0.3 : 0), 'cone', hpE('heavy'), tint));
  P.push(block(-1.65, 0, 0.25, 1.5, 1.65, 0.66, 'wall', 'crenel', hpE('light'), tint));
  P.push(block(1.65, 0, 0.25, 1.5, 1.65, 0.66, 'wall', 'crenel', hpE('light'), tint));
  const sideRoof = match % 2 === 1 ? 'cone' : 'crenel';
  P.push(tower(-2.95, 0, 0.25, 0.6, 2.25, sideRoof, hpE('main'), tint));
  P.push(tower(2.95, 0, 0.25, 0.6, 2.25, sideRoof, hpE('main'), tint));
  if (match >= 4 || lvl >= 9) {
    P.push(block(0, 0, 0.95, 1.35, 1.55, 0.62, 'gate', 'crenel', hpE('main'), tint));
  }
  return { platformW: 8.6, platformD: 5.0, pieces: P };
}

function buildToweredFort(lvl, match, tint, rand) {
  // حصن الأبراج — asymmetric fort: battlement tower, tall cone tower behind, cone tower & gate
  const P = [];
  const hpE = (t) => earlyHp(lvl, match, rand, t);
  P.push(tower(-2.7, 0, 0.1, 0.72, 2.6, 'crenel', hpE('heavy'), tint));
  P.push(tower(-0.55, 0, -1.0, 0.72, 3.3, 'cone', hpE('heavy'), tint));
  P.push(tower(2.7, 0, 0.1, 0.78, 2.45, 'cone', hpE('main'), tint));
  P.push(block(0.75, 0, 0.55, 1.9, 1.95, 0.85, 'gate', 'crenel', hpE('main'), tint));
  P.push(block(-1.45, 0, 0.45, 1.25, 1.7, 0.62, 'wall', 'crenel', hpE('light'), tint));
  if (match >= 3) {
    P.push(block(2.05, 0, -0.95, 1.3, 2.3, 1.0, 'keep', 'pyramid', hpE('main'), tint));
  }
  return { platformW: 8.8, platformD: 5.2, pieces: P };
}

function buildGrandCastleEarly(lvl, match, tint, rand) {
  // قلعة كبرى — classic storybook castle: big towers, walls, gatehouse & keep
  const P = [];
  const hpE = (t) => earlyHp(lvl, match, rand, t);
  P.push(tower(-3.1, 0, 0, 0.8, 2.9, 'crenel', hpE('heavy'), tint));
  P.push(tower(3.1, 0, 0, 0.8, 2.9, 'crenel', hpE('heavy'), tint));
  P.push(block(-1.75, 0, -0.05, 1.35, 1.9, 0.7, 'wall', 'crenel', hpE('light'), tint));
  P.push(block(1.75, 0, -0.05, 1.35, 1.9, 0.7, 'wall', 'crenel', hpE('light'), tint));
  P.push(block(0, 0, 0.05, 2.1, 2.5, 1.2, 'gate', 'crenel', hpE('main'), tint));
  if (match >= 3) {
    P.push(block(0, 0, -1.4, 1.6, 3.3, 1.0, 'keep', match % 2 ? 'pyramid' : 'crenel', hpE('heavy'), tint));
  }
  if (match >= 5 || lvl >= 16) {
    // Small conical turret crowning the gatehouse (falls when the gate is destroyed!)
    P.push(tower(0, 2.5, 0.05, 0.38, 1.15, 'cone', hpE('light'), tint));
  }
  return { platformW: 9.4, platformD: 5.4, pieces: P };
}

// ---------- HARD FORTRESSES (Levels 25-50) ----------

function buildGrandCastleHard(lvl, match, tint, rand) {
  const P = [];
  const hpH = (t) => hardHp(lvl, match, rand, t);
  const bossTint = lvl >= 36 ? 'dark' : tint;
  P.push(tower(-3.2, 0, 0, 0.82, 3.0, 'crenel', hpH('boss'), bossTint));
  P.push(tower(3.2, 0, 0, 0.82, 3.0, 'crenel', hpH('boss'), bossTint));
  P.push(tower(-3.2, 3.0, 0, 0.5, 1.35, 'cone', hpH('light'), tint));
  P.push(tower(3.2, 3.0, 0, 0.5, 1.35, 'cone', hpH('light'), tint));
  P.push(block(-1.8, 0, -0.05, 1.4, 2.0, 0.72, 'wall', 'crenel', hpH('main'), tint));
  P.push(block(1.8, 0, -0.05, 1.4, 2.0, 0.72, 'wall', 'crenel', hpH('main'), tint));
  P.push(block(0, 0, 0.05, 2.15, 2.6, 1.25, 'gate', 'crenel', hpH('boss'), tint));
  P.push(block(0, 0, -1.45, 1.7, 3.4, 1.0, 'keep', 'pyramid', hpH('main'), bossTint));
  if (match >= 3) P.push(tower(0, 2.6, 0.05, 0.4, 1.2, 'cone', hpH('light'), tint));
  return { platformW: 9.6, platformD: 5.6, pieces: P };
}

function buildFortress(lvl, match, tint, rand) {
  // حصن مدرّع — front curtain wall + gate, rear towers & armored keep with turret
  const P = [];
  const hpH = (t) => hardHp(lvl, match, rand, t);
  const dark = 'dark';
  P.push(block(-2.0, 0, 1.0, 1.9, 1.8, 0.7, 'wall', 'crenel', hpH('main'), tint));
  P.push(block(2.0, 0, 1.0, 1.9, 1.8, 0.7, 'wall', 'crenel', hpH('main'), tint));
  P.push(block(0, 0, 1.0, 1.9, 2.2, 0.9, 'gate', 'crenel', hpH('boss'), dark));
  P.push(tower(-3.4, 0, -0.35, 0.8, 3.0, 'crenel', hpH('boss'), dark));
  P.push(tower(3.4, 0, -0.35, 0.8, 3.0, 'crenel', hpH('boss'), dark));
  P.push(block(0, 0, -1.0, 2.0, 3.1, 1.3, 'keep', 'crenel', hpH('boss'), dark));
  P.push(tower(0, 3.1, -1.0, 0.48, 1.4, 'cone', hpH('light'), tint));
  if (match >= 3) {
    P.push(tower(-3.4, 3.0, -0.35, 0.5, 1.3, 'cone', hpH('light'), tint));
    P.push(tower(3.4, 3.0, -0.35, 0.5, 1.3, 'cone', hpH('light'), tint));
  }
  return { platformW: 9.8, platformD: 5.8, pieces: P };
}

function buildCitadel(lvl, match, tint, rand) {
  // قلعة جبلية — massive terraced base carrying a tower & keep, flanked by towers
  const P = [];
  const hpH = (t) => hardHp(lvl, match, rand, t);
  P.push(block(0, 0, -0.45, 3.6, 1.8, 1.8, 'keep', 'crenel', hpH('boss'), 'dark'));
  P.push(tower(-1.05, 1.8, -0.45, 0.58, 2.1, 'cone', hpH('main'), tint));
  P.push(block(0.75, 1.8, -0.45, 1.25, 2.4, 1.1, 'keep', 'pyramid', hpH('main'), tint));
  P.push(tower(-3.45, 0, 0.25, 0.72, 2.7, 'crenel', hpH('boss'), tint));
  P.push(tower(3.45, 0, 0.25, 0.72, 2.7, 'crenel', hpH('boss'), tint));
  P.push(block(0, 0, 1.1, 1.7, 1.55, 0.62, 'gate', 'crenel', hpH('main'), tint));
  if (match >= 3) {
    P.push(block(-1.95, 0, 1.0, 1.15, 1.35, 0.6, 'wall', 'crenel', hpH('light'), tint));
    P.push(block(1.95, 0, 1.0, 1.15, 1.35, 0.6, 'wall', 'crenel', hpH('light'), tint));
  }
  return { platformW: 9.8, platformD: 5.8, pieces: P };
}

function buildStronghold(lvl, match, tint, rand) {
  // معقل محصّن — twin keeps crowned by turrets, central gate & corner towers
  const P = [];
  const hpH = (t) => hardHp(lvl, match, rand, t);
  for (const s of [-1, 1]) {
    P.push(block(s * 2.0, 0, -0.35, 1.5, 3.0, 1.3, 'keep', 'crenel', hpH('boss'), 'dark'));
    P.push(tower(s * 2.0, 3.0, -0.35, 0.46, 1.35, 'cone', hpH('light'), tint));
    P.push(tower(s * 3.8, 0, 0.55, 0.6, 2.3, match % 2 ? 'cone' : 'crenel', hpH('main'), tint));
  }
  P.push(block(0, 0, 0.1, 2.2, 2.3, 1.0, 'gate', 'crenel', hpH('boss'), tint));
  if (match >= 3) {
    P.push(block(0, 0, -1.55, 1.6, 2.6, 0.9, 'keep', 'pyramid', hpH('main'), tint));
  }
  return { platformW: 9.8, platformD: 5.8, pieces: P };
}

function buildPalace(lvl, match, tint, rand) {
  // قصر القلعة — tall central keep, cone towers, outer walls, gate & battlement towers
  const P = [];
  const hpH = (t) => hardHp(lvl, match, rand, t);
  P.push(block(0, 0, -0.75, 2.0, 3.6, 1.4, 'keep', 'pyramid', hpH('boss'), tint));
  P.push(tower(-1.95, 0, -0.35, 0.72, 3.0, 'cone', hpH('main'), tint));
  P.push(tower(1.95, 0, -0.35, 0.72, 3.0, 'cone', hpH('main'), tint));
  P.push(block(-2.2, 0, 1.1, 1.7, 1.5, 0.6, 'wall', 'crenel', hpH('light'), tint));
  P.push(block(2.2, 0, 1.1, 1.7, 1.5, 0.6, 'wall', 'crenel', hpH('light'), tint));
  P.push(block(0, 0, 1.1, 1.6, 1.9, 0.7, 'gate', 'crenel', hpH('main'), tint));
  P.push(tower(-3.75, 0, 0.45, 0.6, 2.4, 'crenel', hpH('boss'), 'dark'));
  P.push(tower(3.75, 0, 0.45, 0.6, 2.4, 'crenel', hpH('boss'), 'dark'));
  return { platformW: 9.8, platformD: 5.8, pieces: P };
}

function buildBastion(lvl, match, tint, rand) {
  // برج الحصن — colossal three-tier bastion with stacked keeps & crowned side towers
  const P = [];
  const hpH = (t) => hardHp(lvl, match, rand, t);
  P.push(block(0, 0, -0.35, 3.0, 2.2, 2.0, 'keep', 'crenel', hpH('boss'), 'dark'));
  P.push(block(0, 2.2, -0.35, 1.6, 2.0, 1.2, 'keep', 'crenel', hpH('main'), tint));
  P.push(tower(0, 4.2, -0.35, 0.45, 1.35, 'cone', hpH('light'), tint));
  for (const s of [-1, 1]) {
    P.push(tower(s * 3.0, 0, -0.35, 0.76, 3.1, 'crenel', hpH('boss'), tint));
    P.push(tower(s * 3.0, 3.1, -0.35, 0.48, 1.3, 'cone', hpH('light'), tint));
  }
  P.push(block(0, 0, 1.25, 1.6, 1.6, 0.6, 'gate', 'crenel', hpH('main'), tint));
  if (match >= 3) {
    P.push(block(-1.9, 0, 1.2, 1.2, 1.35, 0.55, 'wall', 'crenel', hpH('light'), tint));
    P.push(block(1.9, 0, 1.2, 1.2, 1.35, 0.55, 'wall', 'crenel', hpH('light'), tint));
  }
  return { platformW: 9.8, platformD: 5.8, pieces: P };
}

export function getMatchData(levelNum, matchNum = 1) {
  const meta = getLevelMeta(levelNum);
  const match = Math.max(1, Math.min(MATCHES_PER_LEVEL, matchNum));
  const rand = seeded(meta.level * 37 + match * 131 + 7);
  const lvl = meta.level;
  // Desert biome -> warm sandstone castles, otherwise classic grey castle stone
  const tint = meta.biome === 0 ? 'sand' : 'grey';

  let built;
  switch (meta.structureType.id) {
    case 'gate':
      built = buildGateFort(lvl, match, tint, rand);
      break;
    case 'tower':
      built = buildCastleTower(lvl, match, tint, rand);
      break;
    case 'fort':
      built = buildToweredFort(lvl, match, tint, rand);
      break;
    case 'castle':
      built = meta.hardMode ? buildGrandCastleHard(lvl, match, tint, rand) : buildGrandCastleEarly(lvl, match, tint, rand);
      break;
    case 'fortress':
      built = buildFortress(lvl, match, tint, rand);
      break;
    case 'citadel':
      built = buildCitadel(lvl, match, tint, rand);
      break;
    case 'stronghold':
      built = buildStronghold(lvl, match, tint, rand);
      break;
    case 'palace':
      built = buildPalace(lvl, match, tint, rand);
      break;
    default:
      built = buildBastion(lvl, match, tint, rand);
      break;
  }

  return {
    id: lvl,
    level: lvl,
    match,
    biome: meta.biome,
    hardMode: meta.hardMode,
    structureType: meta.structureType,
    nameAr: meta.nameAr,
    nameEn: meta.nameEn,
    newlyUnlockedAmmo: match === 1 ? meta.newlyUnlockedAmmo : null,
    ammo: computeAmmoBudget(lvl, match, meta.hardMode, built.pieces),
    platformW: built.platformW,
    platformD: built.platformD,
    pieces: built.pieces,
  };
}
