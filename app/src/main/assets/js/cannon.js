import * as THREE from '../vendor/three.module.js';

/**
 * 7 Major Artillery Eras spanning Levels 1..50, with continuous per-level
 * visual & mechanical scaling so the cannon visibly evolves on EVERY level!
 */
export const CANNON_ERAS = [
  {
    id: 0,
    minLevel: 1,
    maxLevel: 5,
    nameAr: 'مدفع حديدي بسيط',
    nameEn: 'Simple Militia Cannon',
    badge: '⚙️',
  },
  {
    id: 1,
    minLevel: 6,
    maxLevel: 12,
    nameAr: 'مدفع الحامية الميداني',
    nameEn: 'Garrison Field Cannon',
    badge: '🛡️',
  },
  {
    id: 2,
    minLevel: 13,
    maxLevel: 20,
    nameAr: 'مدفع البرونز العسكري',
    nameEn: 'Military Bronze Culverin',
    badge: '🔱',
  },
  {
    id: 3,
    minLevel: 21,
    maxLevel: 28,
    nameAr: 'مدفع الحصار الفولاذي',
    nameEn: 'Heavy Steel Siege Howitzer',
    badge: '⚔️',
  },
  {
    id: 4,
    minLevel: 29,
    maxLevel: 37,
    nameAr: 'مدفع السلطان المدرّع',
    nameEn: 'Armored Sultan Siege Gun',
    badge: '👑',
  },
  {
    id: 5,
    minLevel: 38,
    maxLevel: 44,
    nameAr: 'مدفع الصاعقة الثنائي',
    nameEn: 'Twin-Coil Thunder Cannon',
    badge: '⚡',
  },
  {
    id: 6,
    minLevel: 45,
    maxLevel: 50,
    nameAr: 'المدفع الإمبراطوري الأسطوري',
    nameEn: 'Imperial Dreadnought Cannon',
    badge: '🔥',
  },
];

export function getCannonSpec(level = 1) {
  const lvl = Math.max(1, Math.min(50, Math.round(level)));
  const p = (lvl - 1) / 49; // 0.0 at Lv1 -> 1.0 at Lv50
  const era = CANNON_ERAS.find((e) => lvl >= e.minLevel && lvl <= e.maxLevel) || CANNON_ERAS[0];
  const eraSpan = Math.max(1, era.maxLevel - era.minLevel);
  const subProgress = (lvl - era.minLevel) / eraSpan; // 0..1 within current era

  return {
    level: lvl,
    progress: p,
    era,
    eraId: era.id,
    isEraUpgrade: lvl === era.minLevel && lvl > 1,
    subProgress,
    // Smoothly grows every single level!
    barrelLen: 2.15 + p * 1.48,       // 2.15m (compact) -> 3.63m (colossal)
    caliber: 0.78 + p * 0.44,         // 0.78 -> 1.22 radius scale
    wheelRadius: 0.48 + p * 0.24,     // 0.48 -> 0.72
    spokeCount: lvl <= 5 ? 6 : lvl <= 14 ? 8 : lvl <= 28 ? 10 : 12,
    ringCount: 2 + Math.floor(p * 5.6), // 2 -> 7 reinforce rings
    fluteCount: lvl >= 29 ? 6 + Math.floor((lvl - 29) / 4) * 2 : 0,
    hasElevationWedge: lvl >= 4 && lvl < 13,
    hasElevationScrew: lvl >= 13,
    hasAmmoRack: lvl >= 6,
    ammoRackTier: lvl < 15 ? 1 : lvl < 30 ? 2 : 3,
    hasDolphins: lvl >= 13 && lvl <= 24,
    hasRecoilPistons: lvl >= 21,
    hasMuzzleBrake: lvl >= 21,
    muzzleBrakeBaffles: lvl < 21 ? 0 : lvl < 32 ? 1 : lvl < 42 ? 2 : 3,
    hasGunShield: lvl >= 17,
    shieldTier: lvl < 17 ? 0 : lvl < 25 ? 1 : lvl < 38 ? 2 : 3,
    hasGroundSpades: lvl >= 22,
    hasSideCoils: lvl >= 38,
    hasPowerGlow: lvl >= 30,
    hasWheelSpikes: lvl >= 32,
    hasRearAxle: lvl >= 29,
    hasSovereignCrown: lvl >= 45,
    isLevel50Master: lvl === 50,
    // Subtle gameplay synergy: slightly faster muzzle velocity & deeper recoil feel
    speedBonus: 1.0 + p * 0.13,
    massBonus: 1.0 + p * 0.16,
  };
}

function createMaterials(spec, textures) {
  const { eraId, subProgress, level, isLevel50Master } = spec;

  // Barrel material evolves realistically from rough cast iron -> polished bronze -> forged gunmetal -> Damascus obsidian-gold
  let barrelMat;
  if (eraId === 0) {
    // Levels 1-5: Raw pitted cast iron (visible foundry texture & beveled sheen)
    const col = new THREE.Color(0x6c727d).lerp(new THREE.Color(0x58606d), subProgress);
    barrelMat = new THREE.MeshStandardMaterial({
      map: textures.castIronMap,
      bumpMap: textures.castIronBump,
      bumpScale: 0.065,
      color: col,
      roughness: 0.62 - subProgress * 0.08,
      metalness: 0.62 + subProgress * 0.1,
    });
  } else if (eraId === 1) {
    // Levels 6-12: Heavy garrison tempered iron-steel
    const col = new THREE.Color(0x636e7e).lerp(new THREE.Color(0x788596), subProgress);
    barrelMat = new THREE.MeshStandardMaterial({
      map: textures.castIronMap,
      bumpMap: textures.castIronBump,
      bumpScale: 0.05,
      color: col,
      roughness: 0.48 - subProgress * 0.07,
      metalness: 0.74 + subProgress * 0.06,
    });
  } else if (eraId === 2) {
    // Levels 13-20: Classic military polished bronze culverin
    const col = new THREE.Color(0xb88454).lerp(new THREE.Color(0xdca35c), subProgress);
    barrelMat = new THREE.MeshStandardMaterial({
      map: textures.cannonMap,
      bumpMap: textures.castIronBump,
      bumpScale: 0.035,
      color: col,
      roughness: 0.34 - subProgress * 0.06,
      metalness: 0.78 + subProgress * 0.07,
    });
  } else if (eraId === 3) {
    // Levels 21-28: Forged gunmetal siege steel howitzer
    const col = new THREE.Color(0x6c7a8d).lerp(new THREE.Color(0x56667c), subProgress);
    barrelMat = new THREE.MeshStandardMaterial({
      map: textures.forgedSteelMap,
      bumpMap: textures.forgedSteelBump,
      bumpScale: 0.055,
      color: col,
      roughness: 0.32,
      metalness: 0.84,
    });
  } else if (eraId === 4) {
    // Levels 29-37: Sultan's blued Damascus steel with warm gold sheen
    const col = new THREE.Color(0x566278).lerp(new THREE.Color(0x475066), subProgress);
    barrelMat = new THREE.MeshStandardMaterial({
      map: textures.imperialMetalMap,
      bumpMap: textures.imperialMetalBump,
      bumpScale: 0.055,
      color: col,
      roughness: 0.28,
      metalness: 0.86,
    });
  } else if (eraId === 5) {
    // Levels 38-44: Deep obsidian titanium with crimson-gold accents
    const col = new THREE.Color(0x4b465c).lerp(new THREE.Color(0x5a4552), subProgress);
    barrelMat = new THREE.MeshStandardMaterial({
      map: textures.imperialMetalMap,
      bumpMap: textures.imperialMetalBump,
      bumpScale: 0.06,
      color: col,
      roughness: 0.25,
      metalness: 0.88,
    });
  } else {
    // Levels 45-50: Sovereign Imperial Obsidian-Gold Dreadnought
    const col = isLevel50Master
      ? new THREE.Color(0x4f4338)
      : new THREE.Color(0x463e4a).lerp(new THREE.Color(0x544438), subProgress);
    barrelMat = new THREE.MeshStandardMaterial({
      map: textures.imperialMetalMap,
      bumpMap: textures.imperialMetalBump,
      bumpScale: 0.065,
      color: col,
      roughness: 0.22,
      metalness: 0.9,
    });
  }

  // Trim / Rings material evolves: rusted iron -> dark steel -> aged brass -> bright royal gold
  let trimColor = 0x2c3038;
  let trimRough = 0.56;
  let trimMetal = 0.72;
  if (eraId === 1) {
    trimColor = level >= 10 ? 0x9b7a44 : 0x565d68;
    trimRough = 0.44;
    trimMetal = 0.78;
  } else if (eraId === 2) {
    trimColor = 0xd9a843;
    trimRough = 0.3;
    trimMetal = 0.85;
  } else if (eraId === 3) {
    trimColor = level >= 25 ? 0xdca43b : 0x8d97a6;
    trimRough = 0.28;
    trimMetal = 0.88;
  } else if (eraId >= 4) {
    trimColor = isLevel50Master ? 0xffd54f : 0xf0be46;
    trimRough = 0.22;
    trimMetal = 0.92;
  }
  const trimMat = new THREE.MeshStandardMaterial({
    color: trimColor,
    roughness: trimRough,
    metalness: trimMetal,
  });

  // Carriage wood/armor material: rough light pine -> heavy dark walnut -> armored steel chassis
  let carriageMat;
  if (eraId <= 2) {
    const woodTint =
      eraId === 0
        ? new THREE.Color(0xb8895a).lerp(new THREE.Color(0x9a6d42), subProgress)
        : eraId === 1
          ? new THREE.Color(0x885c36).lerp(new THREE.Color(0x6e4726), subProgress)
          : new THREE.Color(0x5a371d).lerp(new THREE.Color(0x472a15), subProgress);
    carriageMat = new THREE.MeshStandardMaterial({
      map: textures.agedWoodMap,
      bumpMap: textures.agedWoodBump,
      bumpScale: 0.07,
      color: woodTint,
      roughness: 0.82 - eraId * 0.06,
      metalness: 0.08 + eraId * 0.04,
    });
  } else {
    // Levels 21+: Reinforced forged steel artillery carriage
    const steelTint =
      eraId === 3
        ? new THREE.Color(0x3a424d)
        : eraId === 4
          ? new THREE.Color(0x2d313d)
          : new THREE.Color(0x21232c);
    carriageMat = new THREE.MeshStandardMaterial({
      map: textures.forgedSteelMap,
      bumpMap: textures.forgedSteelBump,
      bumpScale: 0.05,
      color: steelTint,
      roughness: 0.42,
      metalness: 0.82,
    });
  }

  const darkIronMat = new THREE.MeshStandardMaterial({
    map: textures.castIronMap,
    color: 0x22252b,
    roughness: 0.48,
    metalness: 0.8,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xcfd7e3,
    roughness: 0.16,
    metalness: 0.94,
  });

  const boreMat = new THREE.MeshStandardMaterial({
    color: 0x090a0d,
    roughness: 0.95,
    metalness: 0.2,
  });

  // Glowing power / molten heat energy color (Levels 30..50)
  const glowHex =
    eraId >= 6 ? (isLevel50Master ? 0xffae22 : 0xff6b1a) : eraId === 5 ? 0x38d8ff : 0xff7b24;
  const glowMat = new THREE.MeshStandardMaterial({
    color: glowHex,
    emissive: glowHex,
    emissiveIntensity: isLevel50Master ? 1.85 : 1.25,
    roughness: 0.2,
    metalness: 0.1,
  });

  return { barrelMat, trimMat, carriageMat, darkIronMat, chromeMat, boreMat, glowMat };
}

/**
 * Builds an authentic multi-spoke artillery wheel with wooden/steel felloe ring,
 * outer forged iron tire band, individual radial spokes, nave hub & optional siege spikes.
 */
function buildSpokedWheel(spec, mats) {
  const wheel = new THREE.Group();
  const R = spec.wheelRadius;
  const rimThick = 0.075 + spec.progress * 0.03;
  const tireWidth = 0.16 + spec.progress * 0.08;

  // Outer forged iron tire band (cylinder around wheel circumference)
  const tire = new THREE.Mesh(
    new THREE.CylinderGeometry(R, R, tireWidth, 24, 1, true),
    mats.darkIronMat
  );
  tire.rotation.z = Math.PI / 2;
  tire.castShadow = true;
  wheel.add(tire);

  // Inner wooden / steel felloe ring
  const felloeMat = spec.eraId >= 4 ? mats.darkIronMat : mats.carriageMat;
  const felloe = new THREE.Mesh(
    new THREE.TorusGeometry(R - rimThick * 0.72, rimThick * 0.78, 10, 24),
    felloeMat
  );
  felloe.rotation.y = Math.PI / 2;
  felloe.castShadow = true;
  wheel.add(felloe);

  // Inner metallic accent ring on mid/high tiers
  if (spec.level >= 10) {
    const accentRing = new THREE.Mesh(
      new THREE.TorusGeometry(R - rimThick * 1.35, 0.022, 8, 24),
      mats.trimMat
    );
    accentRing.rotation.y = Math.PI / 2;
    wheel.add(accentRing);
  }

  // Individual radial spokes!
  const spokeLen = Math.max(0.18, R - rimThick * 1.25);
  const spokeGeo = new THREE.CylinderGeometry(0.026, 0.036, spokeLen, 7);
  const spokeMat = spec.eraId >= 3 ? mats.darkIronMat : mats.carriageMat;
  for (let i = 0; i < spec.spokeCount; i++) {
    const ang = (i / spec.spokeCount) * Math.PI * 2;
    const spoke = new THREE.Mesh(spokeGeo, spokeMat);
    const midR = spokeLen * 0.5;
    spoke.position.set(0, Math.cos(ang) * midR, Math.sin(ang) * midR);
    spoke.rotation.x = ang;
    spoke.castShadow = true;
    wheel.add(spoke);
  }

  // Heavy Central Nave Hub + Outer Cap + Linchpin
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12 + spec.progress * 0.05, 0.14 + spec.progress * 0.05, tireWidth * 1.45, 14),
    mats.darkIronMat
  );
  hub.rotation.z = Math.PI / 2;
  hub.castShadow = true;
  wheel.add(hub);

  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08 + spec.progress * 0.03, 0.1 + spec.progress * 0.03, tireWidth * 1.72, 12),
    mats.trimMat
  );
  cap.rotation.z = Math.PI / 2;
  wheel.add(cap);

  // Siege traction cleats / wheel spikes on Levels 32+
  if (spec.hasWheelSpikes) {
    const spikeCount = spec.eraId >= 6 ? 12 : 8;
    const spikeGeo = new THREE.ConeGeometry(0.042, 0.12, 6);
    for (let i = 0; i < spikeCount; i++) {
      const ang = (i / spikeCount) * Math.PI * 2;
      const sp = new THREE.Mesh(spikeGeo, mats.trimMat);
      sp.position.set(0, Math.cos(ang) * (R + 0.04), Math.sin(ang) * (R + 0.04));
      sp.rotation.x = ang;
      wheel.add(sp);
    }
  }

  return wheel;
}

/**
 * Builds a stepped historical gun carriage cheek using ExtrudeGeometry
 * (authentic naval/siege stepped profile sloping down toward the rear).
 */
function buildSteppedCheek(spec, mats) {
  const len = 1.65 + spec.progress * 0.72;
  const frontH = 0.68 + spec.progress * 0.22;
  const thick = 0.16 + spec.progress * 0.08;

  const shape = new THREE.Shape();
  // Local 2D: X goes front(-len*0.48) -> rear(+len*0.52), Y goes bottom(0) -> top(frontH)
  const xFront = -len * 0.48;
  const xRear = len * 0.52;
  shape.moveTo(xFront, 0);
  shape.lineTo(xRear, 0);
  shape.lineTo(xRear, frontH * 0.34);
  shape.lineTo(xRear - len * 0.18, frontH * 0.34);
  shape.lineTo(xRear - len * 0.18, frontH * 0.56);
  shape.lineTo(xRear - len * 0.4, frontH * 0.56);
  shape.lineTo(xRear - len * 0.4, frontH * 0.78);
  shape.lineTo(xRear - len * 0.64, frontH * 0.78);
  shape.lineTo(xRear - len * 0.64, frontH);
  shape.lineTo(xFront + 0.06, frontH);
  shape.lineTo(xFront, frontH * 0.85);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thick,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  // Center extrusion thickness along Z, then rotate so shape X -> world Z, extrusion -> world X
  geo.translate(0, 0, -thick / 2);
  geo.rotateY(-Math.PI / 2);

  const mesh = new THREE.Mesh(geo, mats.carriageMat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return { mesh, len, frontH, thick };
}

/**
 * Builds the true-to-life cast artillery barrel using LatheGeometry
 * with cascabel, breech ogee, first/second reinforces, chase, muzzle tulip,
 * deep bore, trunnions, reinforce bands, sights, muzzle brake, recoil pistons,
 * and glowing imperial heat vents.
 */
function buildRealisticBarrel(spec, mats) {
  const barrelGroup = new THREE.Group();
  const L = spec.barrelLen;
  const C = spec.caliber;

  // Profile coordinates along barrel axis: y = 0 at rear cascabel tip -> y = L at muzzle face
  // We shift the finished LatheGeometry so trunnion pivot sits at local Z = 0!
  const trunnionY = L * 0.42;

  const baseR = 0.44 * C;
  const midR = 0.37 * C;
  const neckR = 0.275 * C;
  const tulipR = 0.345 * C;
  const boreR = 0.215 * C;

  const pts = [
    // Cascabel rear button & neck
    new THREE.Vector2(0.01, -0.32 * C),
    new THREE.Vector2(0.14 * C, -0.29 * C),
    new THREE.Vector2(0.17 * C, -0.19 * C),
    new THREE.Vector2(0.11 * C, -0.10 * C),
    // Breech ogee & base ring
    new THREE.Vector2(baseR * 0.72, -0.02),
    new THREE.Vector2(baseR * 1.08, 0.04),
    new THREE.Vector2(baseR * 1.09, 0.14),
    new THREE.Vector2(baseR * 1.0, 0.19),
    // First Reinforce (thickest cast section)
    new THREE.Vector2(baseR * 0.96, L * 0.34),
    new THREE.Vector2(baseR * 1.02, L * 0.36),
    new THREE.Vector2(midR * 1.04, L * 0.39),
    // Second Reinforce (around trunnions)
    new THREE.Vector2(midR * 0.96, L * 0.62),
    new THREE.Vector2(midR * 1.01, L * 0.64),
    new THREE.Vector2(midR * 0.88, L * 0.67),
    // Long tapering Chase
    new THREE.Vector2(neckR * 1.04, L * 0.88),
    new THREE.Vector2(neckR * 1.12, L * 0.90),
    new THREE.Vector2(neckR * 0.98, L * 0.92),
    // Swelled Muzzle Tulip
    new THREE.Vector2(tulipR * 1.02, L * 0.97),
    new THREE.Vector2(tulipR * 0.96, L),
    // Lip folding inward into deep dark cannon bore!
    new THREE.Vector2(boreR, L),
    new THREE.Vector2(boreR * 0.92, L * 0.74),
    new THREE.Vector2(0.01, L * 0.74),
  ];

  const latheGeo = new THREE.LatheGeometry(pts, 28);
  // Shift trunnion to origin & rotate so +Y points along -Z (toward the castle!)
  latheGeo.translate(0, -trunnionY, 0);
  latheGeo.rotateX(-Math.PI / 2);

  const barrelMesh = new THREE.Mesh(latheGeo, mats.barrelMat);
  barrelMesh.castShadow = true;
  barrelMesh.receiveShadow = true;
  barrelGroup.add(barrelMesh);

  // Dark inner bore liner cylinder for deep realistic shadow inside muzzle
  const boreLiner = new THREE.Mesh(
    new THREE.CylinderGeometry(boreR * 0.96, boreR * 0.88, L * 0.28, 18),
    mats.boreMat
  );
  boreLiner.rotation.x = Math.PI / 2;
  boreLiner.position.set(0, 0, -(L - trunnionY - L * 0.145));
  barrelGroup.add(boreLiner);

  // Forged Side Trunnions (axle cylinders connecting barrel to carriage cheeks)
  const trunnionSpan = 1.24 + spec.progress * 0.34;
  const trunnionBar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11 * C, 0.11 * C, trunnionSpan, 14),
    mats.darkIronMat
  );
  trunnionBar.rotation.z = Math.PI / 2;
  trunnionBar.position.set(0, -0.04 * C, 0);
  trunnionBar.castShadow = true;
  barrelGroup.add(trunnionBar);

  // Progressive Reinforce Rings & Riveted Bands along barrel (grows 2 -> 7 across levels 1..50!)
  const ringFracs = [0.06, 0.22, 0.36, 0.52, 0.65, 0.79, 0.90];
  const activeRings = Math.min(ringFracs.length, spec.ringCount);
  for (let i = 0; i < activeRings; i++) {
    const f = ringFracs[i];
    const zPos = -(f * L - trunnionY);
    const localR = THREE.MathUtils.lerp(baseR * 1.04, neckR * 1.07, f);
    const tubeR = 0.026 + (i === 0 || i === activeRings - 1 ? 0.015 : 0.008) * C;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(localR, tubeR, 10, 26),
      i % 2 === 0 || spec.eraId >= 2 ? mats.trimMat : mats.darkIronMat
    );
    ring.position.set(0, 0, zPos);
    barrelGroup.add(ring);
  }

  // Longitudinal Armored Fluting Ribs on Sultan / Imperial barrels (Levels 29..50)
  if (spec.fluteCount > 0) {
    const fluteLen = L * 0.44;
    const fluteGeo = new THREE.BoxGeometry(0.042 * C, 0.042 * C, fluteLen);
    const fluteZ = -(L * 0.61 - trunnionY);
    for (let i = 0; i < spec.fluteCount; i++) {
      const ang = (i / spec.fluteCount) * Math.PI * 2;
      const r = midR * 0.96;
      const rib = new THREE.Mesh(fluteGeo, mats.trimMat);
      rib.position.set(Math.cos(ang) * r, Math.sin(ang) * r, fluteZ);
      rib.rotation.z = ang;
      barrelGroup.add(rib);
    }
  }

  // Front Iron Sight Post & Rear Tangent Sight (authentic aiming line visible from behind!)
  const rearSight = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.14 * C, 0.055), mats.trimMat);
  rearSight.position.set(0, baseR * 1.04 + 0.04, trunnionY - L * 0.1);
  barrelGroup.add(rearSight);

  const frontSight = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.14 * C, 6), mats.trimMat);
  frontSight.position.set(0, tulipR * 0.95 + 0.05, -(L * 0.95 - trunnionY));
  barrelGroup.add(frontSight);

  // Touch-hole vent + LIVE Burning Fuse (Levels 1..20) OR Breech Mechanism & Ignition Core (Levels 21..50)
  let fuseSpark = null;
  const glowMeshes = [];
  if (spec.level <= 20) {
    // Braided fuse curling from touch-hole at rear top of breech!
    const ventBase = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.06, 10), mats.trimMat);
    ventBase.position.set(0, baseR * 0.98, trunnionY - L * 0.14);
    barrelGroup.add(ventBase);

    const fuseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, baseR * 1.0, trunnionY - L * 0.14),
      new THREE.Vector3(0.07, baseR * 1.18, trunnionY - L * 0.05),
      new THREE.Vector3(0.04, baseR * 1.24, trunnionY + 0.1),
    ]);
    const fuseMesh = new THREE.Mesh(
      new THREE.TubeGeometry(fuseCurve, 10, 0.022, 7, false),
      new THREE.MeshStandardMaterial({ color: 0xc29e68, roughness: 0.92 })
    );
    barrelGroup.add(fuseMesh);

    fuseSpark = new THREE.Mesh(
      new THREE.SphereGeometry(0.062, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffd24d })
    );
    fuseSpark.position.set(0.04, baseR * 1.24, trunnionY + 0.11);
    barrelGroup.add(fuseSpark);
  } else {
    // Heavy steel sliding breech block & brass firing handle (real modern siege artillery!)
    const breechBlock = new THREE.Mesh(
      new THREE.BoxGeometry(baseR * 1.35, baseR * 0.72, 0.24),
      mats.darkIronMat
    );
    breechBlock.position.set(0, 0.02, trunnionY + 0.06);
    barrelGroup.add(breechBlock);

    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.42, 8), mats.trimMat);
    handle.rotation.z = Math.PI / 3;
    handle.position.set(baseR * 0.72, 0.16, trunnionY + 0.14);
    barrelGroup.add(handle);

    // Optical brass rangefinder sight on right side (Levels 26+)
    if (spec.level >= 26) {
      const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.48, 12), mats.trimMat);
      scope.rotation.x = Math.PI / 2;
      scope.position.set(baseR * 0.78, baseR * 0.76, trunnionY - L * 0.16);
      barrelGroup.add(scope);
    }
  }

  // Ornate Curved Lifting Dolphins (authentic historical bronze cannons, Levels 13..24)
  if (spec.hasDolphins) {
    for (const side of [-1, 1]) {
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(0.14 * C, 0.032 * C, 8, 16, Math.PI),
        mats.trimMat
      );
      arch.rotation.y = Math.PI / 2;
      arch.position.set(side * midR * 0.56, midR * 0.85, -0.05);
      barrelGroup.add(arch);
    }
  }

  // Heavy Hydraulic Recoil Cylinders flanking the barrel (Levels 21..50)
  if (spec.hasRecoilPistons) {
    const cylLen = L * 0.42;
    const pistonZ = -(L * 0.48 - trunnionY);
    for (const side of [-1, 1]) {
      const sleeve = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085 * C, 0.095 * C, cylLen, 12),
        mats.darkIronMat
      );
      sleeve.rotation.x = Math.PI / 2;
      sleeve.position.set(side * (baseR * 0.94), -baseR * 0.34, pistonZ);
      sleeve.castShadow = true;
      barrelGroup.add(sleeve);

      const rod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.048 * C, 0.048 * C, cylLen * 0.95, 10),
        mats.chromeMat
      );
      rod.rotation.x = Math.PI / 2;
      rod.position.set(side * (baseR * 0.94), -baseR * 0.34, pistonZ - cylLen * 0.36);
      barrelGroup.add(rod);

      // Clamp rings connecting hydraulic cylinder to barrel
      const clamp = new THREE.Mesh(
        new THREE.TorusGeometry(0.1 * C, 0.02, 8, 14),
        mats.trimMat
      );
      clamp.position.set(side * (baseR * 0.94), -baseR * 0.34, pistonZ - cylLen * 0.45);
      barrelGroup.add(clamp);
    }
  }

  // Heavy Perforated Siege Muzzle Brake at barrel tip (Levels 21..50)
  let muzzleEndZ = -(L - trunnionY);
  if (spec.hasMuzzleBrake) {
    const baffles = spec.muzzleBrakeBaffles;
    const brakeLen = 0.24 + baffles * 0.14;
    const brakeR = tulipR * 1.18;
    const brakeGroup = new THREE.Group();
    brakeGroup.position.set(0, 0, muzzleEndZ - brakeLen * 0.46);

    const brakeBody = new THREE.Mesh(
      new THREE.CylinderGeometry(brakeR * 0.92, brakeR, brakeLen, 8),
      spec.eraId >= 5 ? mats.trimMat : mats.darkIronMat
    );
    brakeBody.rotation.x = Math.PI / 2;
    brakeBody.castShadow = true;
    brakeGroup.add(brakeBody);

    // Side recoil vent slots (dark ports carved into muzzle brake)
    for (let b = 0; b < baffles; b++) {
      const bz = (b - (baffles - 1) / 2) * 0.14;
      const vent = new THREE.Mesh(
        new THREE.BoxGeometry(brakeR * 2.08, brakeR * 0.48, 0.075),
        mats.boreMat
      );
      vent.position.set(0, 0, bz);
      brakeGroup.add(vent);
    }

    // Muzzle brake bore opening
    const tipHole = new THREE.Mesh(
      new THREE.CylinderGeometry(boreR * 1.02, boreR * 1.02, 0.08, 16),
      mats.boreMat
    );
    tipHole.rotation.x = Math.PI / 2;
    tipHole.position.set(0, 0, -brakeLen * 0.48);
    brakeGroup.add(tipHole);

    barrelGroup.add(brakeGroup);
    muzzleEndZ -= brakeLen * 0.92;
  }

  // Twin Lateral Imperial Booster Barrels / Coils (Levels 38..50)
  if (spec.hasSideCoils) {
    const coilLen = L * 0.56;
    const coilZ = -(L * 0.52 - trunnionY);
    for (const side of [-1, 1]) {
      const tube = new THREE.Mesh(
        new THREE.CylinderGeometry(0.105 * C, 0.135 * C, coilLen, 12),
        mats.barrelMat
      );
      tube.rotation.x = Math.PI / 2;
      tube.position.set(side * (baseR * 1.18), baseR * 0.18, coilZ);
      tube.castShadow = true;
      barrelGroup.add(tube);

      // Glowing energy rings wrapped around each side coil
      for (const frac of [-0.32, 0, 0.32]) {
        const cr = new THREE.Mesh(
          new THREE.TorusGeometry(0.132 * C, 0.026 * C, 8, 16),
          mats.glowMat
        );
        cr.position.set(side * (baseR * 1.18), baseR * 0.18, coilZ + frac * coilLen);
        barrelGroup.add(cr);
        glowMeshes.push(cr);
      }

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * C, 0.11 * C, 0.12, 10), mats.trimMat);
      cap.rotation.x = Math.PI / 2;
      cap.position.set(side * (baseR * 1.18), baseR * 0.18, coilZ - coilLen * 0.52);
      barrelGroup.add(cap);
    }
  }

  // Glowing Molten Heat Vents & Imperial Crown Crest (Levels 30..50)
  if (spec.hasPowerGlow) {
    const ventRingCount = spec.eraId >= 6 ? 3 : 2;
    for (let i = 0; i < ventRingCount; i++) {
      const f = 0.28 + i * 0.22;
      const zPos = -(f * L - trunnionY);
      const localR = THREE.MathUtils.lerp(baseR * 1.0, midR * 0.94, f);
      const glowBand = new THREE.Mesh(
        new THREE.TorusGeometry(localR + 0.015, 0.022 * C, 8, 24),
        mats.glowMat
      );
      glowBand.position.set(0, 0, zPos);
      barrelGroup.add(glowBand);
      glowMeshes.push(glowBand);
    }
  }

  // Sovereign Imperial Breech Finial: sculpted gold dorsal rails + glowing sight dial (Levels 45..50)
  if (spec.hasSovereignCrown) {
    const crestGroup = new THREE.Group();
    crestGroup.position.set(0, baseR * 0.98, trunnionY - L * 0.24);
    for (const side of [-1, 1]) {
      const dorsalRail = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032 * C, 0.044 * C, 0.56 * C, 10),
        mats.trimMat
      );
      dorsalRail.rotation.x = Math.PI / 2;
      dorsalRail.position.set(side * 0.2 * C, 0.08 * C, -0.06 * C);
      crestGroup.add(dorsalRail);

      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(0.11 * C, 0.025 * C, 8, 16, Math.PI),
        mats.trimMat
      );
      arch.rotation.y = Math.PI / 2;
      arch.position.set(side * 0.2 * C, 0.08 * C, 0.05 * C);
      crestGroup.add(arch);
    }
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.095 * C, 0.11 * C, 0.09 * C, 12), mats.trimMat);
    dial.position.set(0, 0.09 * C, 0.04 * C);
    crestGroup.add(dial);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.065 * C, 12, 10), mats.glowMat);
    core.position.set(0, 0.145 * C, 0.04 * C);
    crestGroup.add(core);
    glowMeshes.push(core);
    barrelGroup.add(crestGroup);
  }

  // Level-Specific Rank Chevrons / Rivet Studs on top breech so every single level shifts detail!
  const chevCount = 1 + ((spec.level - 1) % 5);
  for (let c = 0; c < chevCount; c++) {
    const stud = new THREE.Mesh(new THREE.OctahedronGeometry(0.036 * C, 0), mats.trimMat);
    stud.scale.set(1.2, 0.45, 0.9);
    const offset = (c - (chevCount - 1) / 2) * (0.095 * C);
    stud.position.set(offset, baseR * 0.99, trunnionY - L * 0.2);
    barrelGroup.add(stud);
  }

  return {
    barrelGroup,
    muzzleLocalZ: muzzleEndZ - 0.14,
    fuseSpark,
    glowMeshes,
  };
}

/**
 * Builds the complete realistic 3D artillery assembly for any level 1..50!
 * Returns { root, yawPivot, pitchPivot, barrelGroup, carriageBody, wheels,
 *           muzzleLocalZ, fuseSpark, glowMeshes, spec }
 */
export function buildEvolvingCannon(level, textures) {
  const spec = getCannonSpec(level);
  const mats = createMaterials(spec, textures);

  const root = new THREE.Group();
  // Carriage sub-group rocks/slides slightly back on wheels during recoil!
  const carriageBody = new THREE.Group();
  root.add(carriageBody);

  const cheekSpread = 0.54 + spec.progress * 0.2;
  const wheelY = -0.62 + (spec.wheelRadius - 0.55) * 0.35;
  const wheels = [];

  // 1. Stepped Left & Right Gun Carriage Cheeks + Forged Trunnion Cap-Squares
  const cheekSample = buildSteppedCheek(spec, mats);
  for (const side of [-1, 1]) {
    const cheekObj = side === -1 ? cheekSample : buildSteppedCheek(spec, mats);
    cheekObj.mesh.position.set(side * cheekSpread, -0.56, 0.14);
    carriageBody.add(cheekObj.mesh);

    // Forged Iron Trunnion Cap-Square Strap bolted on top of cheek
    const capSq = new THREE.Mesh(
      new THREE.BoxGeometry(cheekObj.thick * 1.15, 0.08, 0.36),
      mats.darkIronMat
    );
    capSq.position.set(side * cheekSpread, -0.56 + cheekObj.frontH + 0.02, -0.14);
    carriageBody.add(capSq);

    // Side forged iron reinforcing plates + bolts on Levels 8+
    if (spec.level >= 8) {
      const strap = new THREE.Mesh(
        new THREE.BoxGeometry(0.03, 0.09, cheekObj.len * 0.72),
        mats.trimMat
      );
      strap.position.set(side * (cheekSpread + cheekObj.thick * 0.54), -0.34, 0.12);
      carriageBody.add(strap);
    }
  }

  // 2. Wooden / Steel Cross Transoms & Heavy Axle Tree
  const frontTransom = new THREE.Mesh(
    new THREE.BoxGeometry(cheekSpread * 2, 0.24, 0.34),
    mats.carriageMat
  );
  frontTransom.position.set(0, -0.44, -0.35);
  frontTransom.castShadow = true;
  carriageBody.add(frontTransom);

  const rearTransom = new THREE.Mesh(
    new THREE.BoxGeometry(cheekSpread * 2.1, 0.2, 0.38),
    mats.carriageMat
  );
  rearTransom.position.set(0, -0.46, 0.65);
  rearTransom.castShadow = true;
  carriageBody.add(rearTransom);

  // Main Front Axle Tree
  const axleWidth = cheekSpread * 2 + 0.62;
  const frontAxle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.085, axleWidth, 12),
    mats.darkIronMat
  );
  frontAxle.rotation.z = Math.PI / 2;
  frontAxle.position.set(0, wheelY, -0.22);
  carriageBody.add(frontAxle);

  // 3. Spoked Front Artillery Wheels (spin realistically during recoil!)
  for (const side of [-1, 1]) {
    const w = buildSpokedWheel(spec, mats);
    w.position.set(side * (cheekSpread + 0.26), wheelY, -0.22);
    carriageBody.add(w);
    wheels.push(w);
  }

  // Optional Rear Siege Wheels (smaller pair on heavy 4-wheel siege carriages, Levels 29+)
  if (spec.hasRearAxle) {
    const rearRSpec = { ...spec, wheelRadius: spec.wheelRadius * 0.7, spokeCount: Math.max(8, spec.spokeCount - 2) };
    const rearAxle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.075, axleWidth * 1.04, 10),
      mats.darkIronMat
    );
    rearAxle.rotation.z = Math.PI / 2;
    rearAxle.position.set(0, wheelY - (spec.wheelRadius - rearRSpec.wheelRadius), 0.72);
    carriageBody.add(rearAxle);

    for (const side of [-1, 1]) {
      const rw = buildSpokedWheel(rearRSpec, mats);
      rw.position.set(side * (cheekSpread + 0.28), wheelY - (spec.wheelRadius - rearRSpec.wheelRadius), 0.72);
      carriageBody.add(rw);
      wheels.push(rw);
    }
  }

  // 4. Elevation Mechanism under Breech: Wooden Quoin Wedge (L4-12) -> Brass Screw Handwheel (L13-50)
  if (spec.hasElevationWedge) {
    const wedge = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.42), mats.carriageMat);
    wedge.position.set(0, -0.26, 0.48);
    wedge.rotation.x = -0.24;
    carriageBody.add(wedge);
  } else if (spec.hasElevationScrew) {
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.54, 10), mats.trimMat);
    screw.position.set(0, -0.22, 0.56);
    carriageBody.add(screw);

    const handWheel = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.024, 8, 16), mats.trimMat);
    handWheel.rotation.x = Math.PI / 2;
    handWheel.position.set(0, -0.34, 0.56);
    carriageBody.add(handWheel);
  }

  // 5. Heavy Rear Ground Recoil Anchor Spades (Levels 22..50)
  if (spec.hasGroundSpades) {
    for (const side of [-1, 1]) {
      const trailArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.85), mats.darkIronMat);
      trailArm.position.set(side * (cheekSpread * 0.72), -0.58, 1.02);
      trailArm.rotation.x = -0.35;
      trailArm.rotation.y = side * 0.24;
      carriageBody.add(trailArm);

      const spade = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.08), mats.trimMat);
      spade.position.set(side * (cheekSpread * 0.92), -0.78, 1.38);
      spade.rotation.x = 0.25;
      carriageBody.add(spade);
    }
  }

  // 6. Side Cannonball Pyramid Rack beside carriage (Levels 6..50)
  if (spec.hasAmmoRack) {
    const rackGroup = new THREE.Group();
    rackGroup.position.set(cheekSpread + 0.68, -0.78, 0.35);

    const tray = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.08, 0.62),
      spec.ammoRackTier >= 3 ? mats.darkIronMat : mats.carriageMat
    );
    rackGroup.add(tray);

    const ballGeo = new THREE.SphereGeometry(0.125, 12, 10);
    const ballMat = spec.ammoRackTier >= 3 ? mats.trimMat : mats.darkIronMat;
    const baseOffsets = [
      [-0.14, 0.15, -0.14],
      [0.14, 0.15, -0.14],
      [-0.14, 0.15, 0.14],
      [0.14, 0.15, 0.14],
    ];
    const count = spec.ammoRackTier === 1 ? 3 : 4;
    for (let i = 0; i < count; i++) {
      const b = new THREE.Mesh(ballGeo, ballMat);
      b.position.set(...baseOffsets[i]);
      b.castShadow = true;
      rackGroup.add(b);
    }
    if (spec.ammoRackTier >= 2) {
      const topBall = new THREE.Mesh(ballGeo, spec.ammoRackTier >= 3 ? mats.glowMat : mats.trimMat);
      topBall.position.set(0, 0.34, 0);
      rackGroup.add(topBall);
    }
    carriageBody.add(rackGroup);
  }

  // 7. Yaw & Pitch Swivel Assembly + Realistic Cast Barrel + Armored Gun Shield
  const yawPivot = new THREE.Group();
  yawPivot.position.set(0, 0.14 + spec.progress * 0.1, -0.12);
  carriageBody.add(yawPivot);

  // Armored Steel Gun Shield with rear structural bracing ribs & rivets (rotates with yawPivot!)
  if (spec.hasGunShield) {
    const shW = spec.shieldTier === 1 ? 1.55 : spec.shieldTier === 2 ? 1.95 : 2.25;
    const shH = spec.shieldTier === 1 ? 0.92 : spec.shieldTier === 2 ? 1.12 : 1.24;
    const shieldGroup = new THREE.Group();
    shieldGroup.position.set(0, 0.1, -0.34);

    // Split left & right armored shield wings flanking the barrel opening
    const wingW = shW * 0.34;
    for (const side of [-1, 1]) {
      const wingHolder = new THREE.Group();
      wingHolder.position.set(side * (shW * 0.33), 0, 0);
      wingHolder.rotation.y = side * -0.22;
      wingHolder.rotation.x = -0.14;

      const wing = new THREE.Mesh(new THREE.BoxGeometry(wingW, shH, 0.08), mats.carriageMat);
      wing.castShadow = true;
      wingHolder.add(wing);

      // Gold / Steel beveled trim bar along top & outer edge
      const topEdge = new THREE.Mesh(new THREE.BoxGeometry(wingW + 0.04, 0.07, 0.11), mats.trimMat);
      topEdge.position.set(0, shH * 0.5, 0);
      wingHolder.add(topEdge);

      // Rear forged steel vertical bracing strut + brass rivets visible to the player!
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.065, shH * 0.84, 0.06), mats.trimMat);
      rib.position.set(-side * wingW * 0.22, 0, 0.055);
      wingHolder.add(rib);

      const crossBrace = new THREE.Mesh(new THREE.BoxGeometry(wingW * 0.85, 0.055, 0.05), mats.darkIronMat);
      crossBrace.position.set(0, -shH * 0.12, 0.05);
      wingHolder.add(crossBrace);

      // Rivet bolts along rear armor plate
      for (const ry of [shH * 0.3, 0, -shH * 0.3]) {
        const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.028, 7, 6), mats.trimMat);
        rivet.position.set(side * wingW * 0.34, ry, 0.048);
        wingHolder.add(rivet);
      }

      shieldGroup.add(wingHolder);
    }

    // Lower armored apron plate beneath barrel
    const apron = new THREE.Mesh(new THREE.BoxGeometry(shW * 0.42, shH * 0.44, 0.08), mats.carriageMat);
    apron.position.set(0, -shH * 0.32, 0.02);
    apron.rotation.x = -0.14;
    shieldGroup.add(apron);

    yawPivot.add(shieldGroup);
  }

  const pitchPivot = new THREE.Group();
  yawPivot.add(pitchPivot);

  const builtBarrel = buildRealisticBarrel(spec, mats);
  pitchPivot.add(builtBarrel.barrelGroup);

  return {
    root,
    carriageBody,
    yawPivot,
    pitchPivot,
    barrelGroup: builtBarrel.barrelGroup,
    wheels,
    muzzleLocalZ: builtBarrel.muzzleLocalZ,
    fuseSpark: builtBarrel.fuseSpark,
    glowMeshes: builtBarrel.glowMeshes,
    spec,
  };
}
