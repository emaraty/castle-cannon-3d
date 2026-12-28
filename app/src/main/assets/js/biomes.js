import * as THREE from '../vendor/three.module.js';

export const BIOMES = [
  {
    id: 'desert',
    nameAr: 'الصحراء الذهبية',
    nameEn: 'Golden Oasis',
    skyTop: '#2b7de9',
    skyMid: '#7cc2f7',
    skyHorizon: '#f8dfab',
    fogColor: 0xeed8a8,
    sunColor: 0xfff1cf,
    sunIntensity: 2.35,
    hemiSky: 0x99d0ff,
    hemiGround: 0xd49c56,
    groundTint: 0xd7b377,
    pedestalTint: 0xc99c62,
    ambientIntensity: 0.72,
    sunPos: [14, 24, 16],
    accentColor: '#f5b93b',
  },
  {
    id: 'autumn',
    nameAr: 'حصن الخريف',
    nameEn: 'Autumn Citadel',
    skyTop: '#2f82e6',
    skyMid: '#8bc8f8',
    skyHorizon: '#f3d8b8',
    fogColor: 0xebd7bc,
    sunColor: 0xffe4b5,
    sunIntensity: 2.25,
    hemiSky: 0x9fd2ff,
    hemiGround: 0xb67442,
    groundTint: 0xba966a,
    pedestalTint: 0x9c8266,
    ambientIntensity: 0.74,
    sunPos: [16, 20, 14],
    accentColor: '#e97324',
  },
  {
    id: 'coastal',
    nameAr: 'القلعة البحرية',
    nameEn: 'Coastal Fortress',
    skyTop: '#1674d6',
    skyMid: '#6fc8f5',
    skyHorizon: '#d9f2fa',
    fogColor: 0xccebf6,
    sunColor: 0xffffff,
    sunIntensity: 2.4,
    hemiSky: 0xa8e0ff,
    hemiGround: 0x5c8c9c,
    groundTint: 0xc4b79b,
    pedestalTint: 0x9aa4ad,
    ambientIntensity: 0.76,
    sunPos: [-14, 24, 16],
    accentColor: '#1fb6d4',
  },
  {
    id: 'sunset',
    nameAr: 'قلعة الغروب',
    nameEn: 'Crimson Keep',
    skyTop: '#321b54',
    skyMid: '#b53f4b',
    skyHorizon: '#ff9d47',
    fogColor: 0xd96e4b,
    sunColor: 0xff9f59,
    sunIntensity: 2.5,
    hemiSky: 0xff8d6b,
    hemiGround: 0x4f2c33,
    groundTint: 0x7e645d,
    pedestalTint: 0x625a63,
    ambientIntensity: 0.62,
    sunPos: [10, 14, -22],
    accentColor: '#ff6433',
  },
  {
    id: 'night',
    nameAr: 'حصن الليل الملكي',
    nameEn: 'Arabian Nights',
    skyTop: '#08102b',
    skyMid: '#182b5c',
    skyHorizon: '#3a4b85',
    fogColor: 0x1a2752,
    sunColor: 0x9fc2ff,
    sunIntensity: 1.55,
    hemiSky: 0x5677cc,
    hemiGround: 0x2a2342,
    groundTint: 0x575e78,
    pedestalTint: 0x69708c,
    ambientIntensity: 0.68,
    sunPos: [-12, 22, 12],
    accentColor: '#8d7dff',
  },
];

function createSkyTexture(biome) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, biome.skyTop);
  g.addColorStop(0.48, biome.skyMid);
  g.addColorStop(0.76, biome.skyHorizon);
  g.addColorStop(1, biome.skyHorizon);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  if (biome.id === 'night') {
    // Twinkling stars
    for (let i = 0; i < 240; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 290;
      const r = 0.6 + Math.random() * 1.6;
      ctx.fillStyle = `rgba(255,248,225,${0.35 + Math.random() * 0.65})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Soft sun halo
    const sg = ctx.createRadialGradient(340, 175, 10, 340, 175, 150);
    sg.addColorStop(0, 'rgba(255,250,220,0.75)');
    sg.addColorStop(0.4, 'rgba(255,230,170,0.22)');
    sg.addColorStop(1, 'rgba(255,230,170,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, 512, 512);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePalmTree(x, z, scale = 1) {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8a5b32, roughness: 0.9 });
  for (let i = 0; i < 6; i++) {
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22 - i * 0.018, 0.28 - i * 0.018, 1.05, 7),
      trunkMat
    );
    seg.position.set(i * 0.12, 0.5 + i * 0.95, 0);
    seg.rotation.z = -0.09;
    seg.castShadow = true;
    g.add(seg);
  }
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3b8c3e, roughness: 0.75, side: THREE.DoubleSide });
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.8, 5), leafMat);
    leaf.position.set(0.65 + Math.cos(a) * 1.1, 6.0, Math.sin(a) * 1.1);
    leaf.rotation.z = -Math.PI * 0.42;
    leaf.rotation.y = -a;
    g.add(leaf);
  }
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);
  return g;
}

function makeAutumnTree(x, z, colorHex, scale = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.36, 2.8, 7),
    new THREE.MeshStandardMaterial({ color: 0x6b4324, roughness: 0.9 })
  );
  trunk.position.y = 1.4;
  trunk.castShadow = true;
  g.add(trunk);

  const foliageMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.8 });
  const puffs = [
    [0, 3.6, 0, 1.65],
    [-0.9, 3.0, 0.5, 1.2],
    [0.95, 3.1, -0.4, 1.25],
    [0.15, 4.6, 0.1, 1.1],
  ];
  for (const [px, py, pz, r] of puffs) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), foliageMat);
    m.position.set(px, py, pz);
    m.castShadow = true;
    g.add(m);
  }
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);
  return g;
}

function makeDistantFortressTower(x, z, height, wallColor, domeColor, scale = 1) {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.88 });
  const domeMat = new THREE.MeshStandardMaterial({ color: domeColor, roughness: 0.45, metalness: 0.25 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(3.2, height, 3.2), wallMat);
  body.position.y = height / 2;
  g.add(body);

  // Battlement crenels
  for (let cx = -1.2; cx <= 1.21; cx += 1.2) {
    for (const cz of [-1.45, 1.45]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.7, 0.4), wallMat);
      m.position.set(cx, height + 0.35, cz);
      g.add(m);
    }
  }

  // Arabian onion dome
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.35, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.65), domeMat);
  dome.position.y = height + 0.3;
  g.add(dome);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.2, 8), domeMat);
  spire.position.y = height + 2.0;
  g.add(spire);

  g.position.set(x, 0, z);
  g.scale.setScalar(scale);
  return g;
}

function makeCloud(x, y, z, scale = 1) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, flatShading: true });
  const parts = [
    [0, 0, 0, 1.6],
    [-1.4, -0.25, 0.2, 1.15],
    [1.45, -0.2, -0.1, 1.25],
    [0.5, 0.65, 0.1, 1.05],
  ];
  for (const [px, py, pz, r] of parts) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat);
    m.position.set(px, py, pz);
    g.add(m);
  }
  g.position.set(x, y, z);
  g.scale.setScalar(scale);
  return g;
}

function makeLanternPost(x, z) {
  const g = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: 0x3a3245, metalness: 0.6, roughness: 0.4 });
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 3.6, 8), postMat);
  post.position.y = 1.8;
  g.add(post);

  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffd166 });
  const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), glowMat);
  bulb.position.y = 3.85;
  g.add(bulb);

  g.position.set(x, 0, z);
  return g;
}

export function buildBiomeEnvironment(scene, biomeIndex, textures) {
  const biome = BIOMES[biomeIndex % BIOMES.length];
  const envGroup = new THREE.Group();
  envGroup.name = 'biome_env';

  // Sky Dome (fog:false keeps sky vibrant blue/golden/night!)
  const skyGeo = new THREE.SphereGeometry(115, 24, 16);
  const skyMat = new THREE.MeshBasicMaterial({
    map: createSkyTexture(biome),
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  envGroup.add(new THREE.Mesh(skyGeo, skyMat));

  // Subtle Atmospheric Fog (never washes out sky or foreground)
  scene.fog = new THREE.FogExp2(biome.fogColor, biome.id === 'night' ? 0.0065 : 0.0042);

  // Courtyard Ground Plane
  const groundMat = new THREE.MeshStandardMaterial({
    map: textures.groundMap,
    bumpMap: textures.groundBump,
    bumpScale: 0.15,
    color: biome.groundTint,
    roughness: 0.92,
    metalness: 0.04,
  });
  const ground = new THREE.Mesh(new THREE.CylinderGeometry(75, 75, 1, 32), groundMat);
  ground.position.y = -0.5;
  ground.receiveShadow = true;
  envGroup.add(ground);

  // Decorative perimeter courtyard parapet walls behind pedestal
  const wallMat = new THREE.MeshStandardMaterial({
    map: textures.sandstoneMap,
    color: biome.pedestalTint,
    roughness: 0.85,
  });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(28, 2.0, 1.4), wallMat);
  backWall.position.set(0, 1.0, -14.5);
  backWall.receiveShadow = true;
  envGroup.add(backWall);

  // Rolling Hills / Mountains in distance
  const hillColors = {
    desert: 0xdca763,
    autumn: 0x6f8f5e,
    coastal: 0x5c8568,
    sunset: 0x59293f,
    night: 0x1c2548,
  };
  const hillMat = new THREE.MeshStandardMaterial({
    color: hillColors[biome.id],
    roughness: 0.95,
    flatShading: true,
  });
  const hillSpecs = [
    [-26, -34, 16, 11],
    [-10, -40, 20, 14],
    [12, -38, 18, 12],
    [28, -32, 15, 10],
    [-34, -18, 13, 8],
    [34, -18, 14, 9],
  ];
  for (const [hx, hz, r, h] of hillSpecs) {
    const hill = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), hillMat);
    hill.position.set(hx, h * 0.42, hz);
    envGroup.add(hill);
  }

  // Biome-Specific Props
  if (biome.id === 'desert') {
    envGroup.add(makePalmTree(-10.5, -10.5, 1.15));
    envGroup.add(makePalmTree(10.8, -9.8, 1.25));
    envGroup.add(makePalmTree(-13.5, -4.5, 0.9));
    envGroup.add(makePalmTree(13.2, -5.2, 0.95));
    envGroup.add(makeDistantFortressTower(-14, -22, 7.5, 0xd9a86c, 0xd47d2a, 1.1));
    envGroup.add(makeDistantFortressTower(14.5, -23, 8.5, 0xd9a86c, 0x1e8f8f, 1.15));
  } else if (biome.id === 'autumn') {
    const autumnColors = [0xd94e28, 0xe88624, 0xf2b729, 0xb83628];
    const treePos = [
      [-10.5, -10, 1.1],
      [-13.5, -15, 1.35],
      [-7.5, -18, 1.2],
      [10.2, -10.5, 1.15],
      [13.8, -14.5, 1.3],
      [7.8, -18.5, 1.25],
      [-14.5, -4, 0.95],
      [14.5, -4.5, 1.0],
    ];
    treePos.forEach(([tx, tz, sc], idx) => {
      envGroup.add(makeAutumnTree(tx, tz, autumnColors[idx % autumnColors.length], sc));
    });
    envGroup.add(makeDistantFortressTower(-11, -24, 6.5, 0xc29e7a, 0xc4442b, 1.0));
    envGroup.add(makeDistantFortressTower(12, -24, 7.0, 0xc29e7a, 0xd96b27, 1.0));
  } else if (biome.id === 'coastal') {
    // Sparkling Turquoise Sea beyond courtyard
    const sea = new THREE.Mesh(
      new THREE.PlaneGeometry(160, 90),
      new THREE.MeshStandardMaterial({ color: 0x1599c7, roughness: 0.22, metalness: 0.18 })
    );
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(0, 0.08, -56);
    envGroup.add(sea);
    envGroup.add(makePalmTree(-11.5, -10, 1.05));
    envGroup.add(makePalmTree(11.5, -10.5, 1.1));
    envGroup.add(makeDistantFortressTower(-15, -24, 9.0, 0xdce4ea, 0x1e7eb8, 1.1));
    envGroup.add(makeDistantFortressTower(15, -24, 8.0, 0xdce4ea, 0x2ca8a8, 1.05));
  } else if (biome.id === 'sunset') {
    envGroup.add(makeDistantFortressTower(-13, -21, 9.5, 0x5c4756, 0xe8642c, 1.2));
    envGroup.add(makeDistantFortressTower(13.5, -21, 10.5, 0x5c4756, 0xf29f38, 1.2));
    envGroup.add(makeLanternPost(-7.2, -5.5));
    envGroup.add(makeLanternPost(7.2, -5.5));
    envGroup.add(makeLanternPost(-8.5, -11.5));
    envGroup.add(makeLanternPost(8.5, -11.5));
    const torchL = new THREE.PointLight(0xff9438, 16, 22);
    torchL.position.set(-5.5, 5.2, 2.5);
    const torchR = new THREE.PointLight(0xff9438, 16, 22);
    torchR.position.set(5.5, 5.2, 2.5);
    envGroup.add(torchL, torchR);
  } else {
    // Arabian Nights: Glowing Moon + Palace Towers + Golden Lanterns + Warm Castle Lights
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(4.2, 20, 20),
      new THREE.MeshBasicMaterial({ color: 0xfff0c4, fog: false })
    );
    moon.position.set(16, 26, -55);
    envGroup.add(moon);
    envGroup.add(makeDistantFortressTower(-13, -22, 10, 0x3b446e, 0xf2c249, 1.2));
    envGroup.add(makeDistantFortressTower(13.5, -22, 11, 0x3b446e, 0xf2c249, 1.25));
    envGroup.add(makeLanternPost(-6.8, -5.0));
    envGroup.add(makeLanternPost(6.8, -5.0));
    envGroup.add(makeLanternPost(-9.0, -11.0));
    envGroup.add(makeLanternPost(9.0, -11.0));
    const warmL = new THREE.PointLight(0xffc966, 20, 24);
    warmL.position.set(-5.2, 5.5, 3.2);
    const warmR = new THREE.PointLight(0xffc966, 20, 24);
    warmR.position.set(5.2, 5.5, 3.2);
    envGroup.add(warmL, warmR);
  }

  // Stylized Floating Clouds (except dark night has subtle high clouds)
  if (biome.id !== 'night') {
    envGroup.add(makeCloud(-14, 17, -30, 1.4));
    envGroup.add(makeCloud(16, 19, -34, 1.7));
    envGroup.add(makeCloud(2, 22, -40, 1.3));
  }

  scene.add(envGroup);
  return { envGroup, biome };
}
