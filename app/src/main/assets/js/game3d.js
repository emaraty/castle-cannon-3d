import * as THREE from '../vendor/three.module.js';
import * as CANNON from '../vendor/cannon-es.js';
import { createTextureLibrary } from './textures.js';
import { BIOMES, buildBiomeEnvironment } from './biomes.js';
import { getMatchData, PLATFORM_TOP } from './levels.js';
import { SoundManager } from './audio.js';
import { buildEvolvingCannon, getCannonSpec } from './cannon.js';

const GRAVITY = -18.5;
const CANNON_POS = new THREE.Vector3(0, 1.58, 11.35);
const AMMO_ORDER = ['standard', 'bomb', 'triple', 'cluster', 'mega'];
const AMMO_SPEED = { standard: 24.5, bomb: 22.5, triple: 25.0, cluster: 23.0, mega: 21.0 };

const JAR_COLORS = {
  ruby: { liquid: 0xe61c34, emissive: 0x6b0714, splash: 0xd9162e },
  amber: { liquid: 0xffa617, emissive: 0x6e3d00, splash: 0xf59a0c },
  emerald: { liquid: 0x16c768, emissive: 0x055428, splash: 0x12b85e },
  sapphire: { liquid: 0x1f8cff, emissive: 0x06346e, splash: 0x177de6 },
};

export class CastleCannonGame {
  constructor(canvas, callbacks) {
    this.canvas = canvas;
    this.cb = callbacks;
    this.sound = new SoundManager();

    // Renderer
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;

    // Scene & Camera
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(48, 1, 0.2, 220);

    // Lighting
    this.hemiLight = new THREE.HemisphereLight(0x9fd0ff, 0xd49c56, 0.82);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1cf, 2.35);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 1024;
    this.sunLight.shadow.mapSize.height = 1024;
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 65;
    const d = 14;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0008;
    this.scene.add(this.sunLight);

    this.muzzleLight = new THREE.PointLight(0xff9c33, 0, 16);
    this.scene.add(this.muzzleLight);

    // Dedicated warm key + cool metallic rim lights so the 3D cannon metallurgy pops realistically
    this.cannonLight = new THREE.PointLight(0xffe6b8, 12, 10);
    this.cannonLight.position.set(1.8, 4.1, 13.1);
    this.scene.add(this.cannonLight);

    this.cannonRimLight = new THREE.PointLight(0x9ec5ff, 6.5, 9);
    this.cannonRimLight.position.set(-2.2, 3.2, 12.6);
    this.scene.add(this.cannonRimLight);

    // Textures & Realistic Metallic Reflection Environment
    this.textures = createTextureLibrary();
    this.scene.environment = this.textures.metalEnvMap;
    this.scene.environmentIntensity = 0.72;

    // Persistent Groups
    this.envGroup = null;
    this.levelGroup = new THREE.Group();
    this.scene.add(this.levelGroup);

    this.vfxGroup = new THREE.Group();
    this.scene.add(this.vfxGroup);

    // Realistic Evolving Cannon 3D Assembly (rebuilt dynamically for each level 1..50!)
    this.cannonGroup = null;
    this.cannonRig = null;
    this.cannonSpec = getCannonSpec(1);
    this.cannonMuzzleLocalZ = -1.6;
    this.cannonWheels = [];
    this.cannonFuseSpark = null;
    this.cannonGlowMeshes = [];
    this.rebuildCannonForLevel(1);

    // Trajectory Arc & Target Reticle
    this.arcDots = [];
    this.arcGroup = this.buildAimIndicators();
    this.scene.add(this.arcGroup);

    // Physics State
    this.world = null;
    this.pendingBodyRemovals = [];
    this.bodies = []; // { mesh, body, type, meta, broken }
    this.projectiles = []; // { mesh, body, ammoType, age, exploded }
    this.particles = []; // { mesh, vx, vy, vz, life, maxLife, rotSpeed, gravity, scaleDecay }
    this.puddles = []; // { mesh, targetScale, age }
    this.shockwaves = []; // { mesh, age, maxAge, maxScale }
    this.debris = []; // { mesh, body, life, maxLife }
    this.castleTexCache = new Map();

    // Gameplay State
    this.currentLevel = 1;
    this.currentMatch = 1;
    this.levelData = null;
    this.ammo = { standard: 6, bomb: 0, triple: 0, cluster: 0, mega: 0 };
    this.selectedAmmo = 'standard';
    this.shotsFired = 0;
    this.totalTargets = 0;
    this.targetsLeft = 0;
    this.score = 0;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.state = 'menu'; // 'menu' | 'playing' | 'settling' | 'won' | 'lost'
    this.settleTimer = 0;
    this.winDelayTimer = 0;

    // Camera / FX State
    this.baseCamPos = new THREE.Vector3(0, 4.5, 16.5);
    this.baseCamLook = new THREE.Vector3(0, 3.6, 0);
    this.peekAngle = 0;
    this.targetPeekAngle = 0;
    this.shakeTime = 0;
    this.shakeIntensity = 0;
    this.slowMoTimer = 0;
    this.cannonRecoil = 0;
    this.cannonYaw = 0;
    this.cannonPitch = 0.25;

    // Aiming Input State
    this.isAiming = false;
    this.aimTarget = new THREE.Vector3(0, 3.8, 0);
    this.raycaster = new THREE.Raycaster();
    this.aimPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);

    this.bindEvents();
    this.resize();
    this.loadMatch(1, 1, false);

    this.lastFrameTime = performance.now();
    this.animate = this.animate.bind(this);
    requestAnimationFrame(this.animate);
  }

  rebuildCannonForLevel(level = 1) {
    if (this.cannonGroup) {
      this.scene.remove(this.cannonGroup);
      this.cannonGroup.traverse((obj) => {
        if (obj.isMesh && obj.geometry) {
          obj.geometry.dispose();
        }
      });
    }

    const rig = buildEvolvingCannon(level, this.textures);
    rig.root.position.copy(CANNON_POS);
    this.scene.add(rig.root);

    this.cannonRig = rig;
    this.cannonGroup = rig.root;
    this.cannonCarriage = rig.carriageBody;
    this.cannonYawPivot = rig.yawPivot;
    this.cannonPitchPivot = rig.pitchPivot;
    this.cannonBarrelGroup = rig.barrelGroup;
    this.cannonWheels = rig.wheels || [];
    this.cannonMuzzleLocalZ = rig.muzzleLocalZ || -1.75;
    this.cannonFuseSpark = rig.fuseSpark || null;
    this.cannonGlowMeshes = rig.glowMeshes || [];
    this.cannonSpec = rig.spec;
    this.cannonRecoil = 0;
  }

  buildAimIndicators() {
    const group = new THREE.Group();
    group.visible = false;

    const dotGeo = new THREE.SphereGeometry(0.12, 10, 10);
    for (let i = 0; i < 18; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xffdf6b : 0xff8a2b,
        transparent: true,
        opacity: 0.95 - (i / 22),
      });
      const m = new THREE.Mesh(dotGeo, mat);
      group.add(m);
      this.arcDots.push(m);
    }

    // 3D Glowing Target Ring
    const ringGroup = new THREE.Group();
    const outer = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.72, 28),
      new THREE.MeshBasicMaterial({ color: 0xffd24c, side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
    );
    const inner = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.28, 20),
      new THREE.MeshBasicMaterial({ color: 0xff4422, side: THREE.DoubleSide, transparent: true, opacity: 0.95 })
    );
    ringGroup.add(outer, inner);
    this.targetReticle = ringGroup;
    group.add(ringGroup);

    return group;
  }

  bindEvents() {
    window.addEventListener('resize', () => this.resize());
    if (window.ResizeObserver) {
      new ResizeObserver(() => this.resize()).observe(this.canvas.parentElement || document.body);
    }

    const onDown = (e) => {
      if (this.state !== 'playing') return;
      if (e.target !== this.canvas) return;
      this.sound.unlock();
      this.isAiming = true;
      this.updateAimFromClient(e.clientX, e.clientY);
      this.arcGroup.visible = true;
    };

    const onMove = (e) => {
      if (!this.isAiming || this.state !== 'playing') return;
      this.updateAimFromClient(e.clientX, e.clientY);
    };

    const onUp = () => {
      if (!this.isAiming) return;
      this.isAiming = false;
      this.arcGroup.visible = false;
      if (this.state === 'playing') {
        this.fireSelectedAmmo();
      }
    };

    this.canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', () => {
      this.isAiming = false;
      this.arcGroup.visible = false;
    });
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (w <= 0 || h <= 0) return;

    this.renderer.setSize(w, h, false);
    const aspect = w / h;
    this.camera.aspect = aspect;

    // Responsive 3D Framing: Portrait / Samsung Z Fold Square / Landscape
    if (aspect < 0.72) {
      // Tall phone Portrait
      this.camera.fov = 56;
      this.baseCamPos.set(0, 4.9, 17.6);
      this.baseCamLook.set(0, 3.6, 0);
    } else if (aspect < 1.15) {
      // Samsung Z Fold Unfolded (square-ish) or tablet portrait
      this.camera.fov = 52;
      this.baseCamPos.set(0, 4.5, 16.8);
      this.baseCamLook.set(0, 3.35, 0);
    } else {
      // Widescreen Landscape
      this.camera.fov = 48;
      this.baseCamPos.set(0, 4.45, 16.4);
      this.baseCamLook.set(0, 3.25, 0);
    }

    this.camera.updateProjectionMatrix();
  }

  togglePeekAngle() {
    if (this.targetPeekAngle === 0) this.targetPeekAngle = 0.42;
    else if (this.targetPeekAngle > 0) this.targetPeekAngle = -0.42;
    else this.targetPeekAngle = 0;
    return this.targetPeekAngle;
  }

  setSelectedAmmo(type) {
    if ((this.ammo[type] || 0) > 0) {
      this.selectedAmmo = type;
      this.emitHud();
    }
  }

  getMuzzleWorldPos() {
    const v = new THREE.Vector3(0, 0, this.cannonMuzzleLocalZ);
    this.cannonBarrelGroup.localToWorld(v);
    return v;
  }

  getAmmoLaunchSpeed(ammoType) {
    const base = AMMO_SPEED[ammoType] || 24.5;
    const bonus = this.cannonSpec ? this.cannonSpec.speedBonus : 1.0;
    return base * bonus;
  }

  computeLaunchVelocity(target, speed) {
    const muzzle = this.getMuzzleWorldPos();
    const dx = target.x - muzzle.x;
    const dy = target.y - muzzle.y;
    const dz = target.z - muzzle.z;
    const horizDist = Math.hypot(dx, dz);
    const flightTime = Math.max(0.28, horizDist / speed);
    const vx = dx / flightTime;
    const vz = dz / flightTime;
    const vy = (dy - 0.5 * GRAVITY * flightTime * flightTime) / flightTime;
    return { muzzle, vel: new THREE.Vector3(vx, vy, vz), flightTime };
  }

  updateAimFromClient(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(new THREE.Vector2(nx, ny), this.camera);

    // First try hitting castle meshes directly for pinpoint targeting!
    const targetMeshes = this.bodies.filter((b) => !b.broken).map((b) => b.mesh);
    const hits = this.raycaster.intersectObjects(targetMeshes, true);

    if (hits.length > 0 && hits[0].point.z < 5) {
      this.aimTarget.copy(hits[0].point);
    } else {
      const hitPt = new THREE.Vector3();
      if (this.raycaster.ray.intersectPlane(this.aimPlane, hitPt)) {
        this.aimTarget.copy(hitPt);
      }
    }

    // Clamp to sensible fortress bounds
    this.aimTarget.x = THREE.MathUtils.clamp(this.aimTarget.x, -5.6, 5.6);
    this.aimTarget.y = THREE.MathUtils.clamp(this.aimTarget.y, 1.5, 9.6);
    this.aimTarget.z = THREE.MathUtils.clamp(this.aimTarget.z, -2.5, 2.5);

    this.orientCannonAndArc();
  }

  orientCannonAndArc() {
    const dx = this.aimTarget.x - CANNON_POS.x;
    const dz = this.aimTarget.z - CANNON_POS.z;
    const dy = this.aimTarget.y - CANNON_POS.y;
    const dist = Math.hypot(dx, dz);

    // Yaw around Y so barrel (-Z) aims toward target
    this.cannonYaw = Math.atan2(-dx, -dz);
    this.cannonPitch = THREE.MathUtils.clamp(Math.atan2(dy + 1.1, dist), -0.05, 0.72);
    this.cannonYawPivot.rotation.y = this.cannonYaw;
    this.cannonPitchPivot.rotation.x = this.cannonPitch;
    this.cannonGroup.updateMatrixWorld(true);

    const speed = this.getAmmoLaunchSpeed(this.selectedAmmo);
    const { muzzle, vel, flightTime } = this.computeLaunchVelocity(this.aimTarget, speed);

    for (let i = 0; i < this.arcDots.length; i++) {
      const frac = (i + 1) / (this.arcDots.length + 0.5);
      const t = frac * flightTime;
      this.arcDots[i].position.set(
        muzzle.x + vel.x * t,
        muzzle.y + vel.y * t + 0.5 * GRAVITY * t * t,
        muzzle.z + vel.z * t
      );
      const s = 0.75 + 0.35 * Math.sin(performance.now() * 0.008 + i * 0.6);
      this.arcDots[i].scale.setScalar(s);
    }

    this.targetReticle.position.copy(this.aimTarget);
    this.targetReticle.position.z += 0.35;
    this.targetReticle.lookAt(this.camera.position);
  }

  clearSceneObjects() {
    this.matchEpoch = (this.matchEpoch || 0) + 1;
    while (this.levelGroup.children.length > 0) {
      this.levelGroup.remove(this.levelGroup.children[0]);
    }
    while (this.vfxGroup.children.length > 0) {
      this.vfxGroup.remove(this.vfxGroup.children[0]);
    }
    if (this.envGroup) {
      this.scene.remove(this.envGroup);
      this.envGroup = null;
    }
    this.bodies = [];
    this.pendingBodyRemovals = [];
    this.projectiles = [];
    this.particles = [];
    this.puddles = [];
    this.shockwaves = [];
    this.debris = [];
  }

  loadMatch(levelNum, matchNum = 1, startPlaying = true) {
    this.currentLevel = levelNum;
    this.currentMatch = matchNum;
    this.levelData = getMatchData(levelNum, matchNum);

    this.clearSceneObjects();

    // Evolve the 3D realistic cannon model for this exact level (1..50)!
    this.rebuildCannonForLevel(levelNum);

    // Build Biome
    const { envGroup, biome } = buildBiomeEnvironment(this.scene, this.levelData.biome, this.textures);
    this.envGroup = envGroup;
    this.hemiLight.color.setHex(biome.hemiSky);
    this.hemiLight.groundColor.setHex(biome.hemiGround);
    this.hemiLight.intensity = biome.ambientIntensity;
    this.sunLight.color.setHex(biome.sunColor);
    this.sunLight.intensity = biome.sunIntensity;
    this.sunLight.position.set(...biome.sunPos);

    // Init Physics World
    this.world = new CANNON.World();
    this.world.gravity.set(0, GRAVITY, 0);
    this.world.allowSleep = true;
    this.world.broadphase = new CANNON.SAPBroadphase(this.world);
    this.world.solver.iterations = 12;

    const defaultMat = new CANNON.Material('default');
    const contactMat = new CANNON.ContactMaterial(defaultMat, defaultMat, {
      friction: 0.55,
      restitution: 0.14,
    });
    this.world.addContactMaterial(contactMat);
    this.world.defaultContactMaterial = contactMat;
    this.defaultPhysMat = defaultMat;

    // Ground collider (y = 0)
    const groundBody = new CANNON.Body({ mass: 0, material: defaultMat });
    groundBody.addShape(new CANNON.Plane());
    groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    groundBody.__isGround = true;
    this.world.addBody(groundBody);

    // Fortress Pedestal Table
    this.buildPedestal(this.levelData.platformW, this.levelData.platformD, biome);

    // Spawn all match pieces
    this.totalTargets = 0;
    for (const p of this.levelData.pieces) {
      this.spawnPiece(p);
    }
    this.linkCastleSupports();
    this.targetsLeft = this.totalTargets;

    // Reset Ammo & Counters
    this.ammo = { ...this.levelData.ammo };
    this.selectedAmmo = 'standard';
    this.shotsFired = 0;
    this.score = 0;
    this.comboCount = 0;
    this.settleTimer = 0;
    this.winDelayTimer = 0;
    this.slowMoTimer = 0;
    this.targetPeekAngle = 0;
    this.state = startPlaying ? 'playing' : 'menu';

    // Default cannon aim at center of castle
    this.aimTarget.set(0, 4.0, 0);
    this.orientCannonAndArc();

    if (startPlaying) {
      // Unique music track per level (1..50), switching to epic war music at Level 25!
      this.sound.startMusic(this.levelData.level);
    }
    this.emitHud();
  }

  buildPedestal(w, d, biome) {
    // Visual Stone Tabletop + Ornate Pillar Column Base
    const topThickness = 0.55;
    const topMat = new THREE.MeshStandardMaterial({
      map: this.textures.sandstoneMap,
      bumpMap: this.textures.sandstoneBump,
      bumpScale: 0.1,
      color: biome.pedestalTint,
      roughness: 0.82,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xd9a843,
      roughness: 0.4,
      metalness: 0.55,
    });

    const topMesh = new THREE.Mesh(new THREE.BoxGeometry(w, topThickness, d), topMat);
    topMesh.position.set(0, PLATFORM_TOP - topThickness / 2, 0);
    topMesh.receiveShadow = true;
    topMesh.castShadow = true;
    this.levelGroup.add(topMesh);

    // Golden Decorative Rim under tabletop
    const rimMesh = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, 0.14, d + 0.18), trimMat);
    rimMesh.position.set(0, PLATFORM_TOP - topThickness - 0.04, 0);
    this.levelGroup.add(rimMesh);

    // Central Pedestal Support Column (classic fortress table aesthetic)
    const colH = PLATFORM_TOP - topThickness;
    const colMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.55, colH, 12), topMat);
    colMesh.position.set(0, colH / 2, 0);
    colMesh.receiveShadow = true;
    colMesh.castShadow = true;
    this.levelGroup.add(colMesh);

    // Physics Static Box for Pedestal Top
    const topBody = new CANNON.Body({ mass: 0, material: this.defaultPhysMat });
    topBody.addShape(new CANNON.Box(new CANNON.Vec3(w / 2, topThickness / 2, d / 2)));
    topBody.position.set(0, PLATFORM_TOP - topThickness / 2, 0);
    topBody.__isGround = true;
    this.world.addBody(topBody);
  }

  // ---------- STORYBOOK CASTLE PIECES (towers, walls, gatehouses, keeps) ----------

  getCastleTex(tint, stage, rx, ry) {
    const qx = Math.max(0.5, Math.round(rx * 2) / 2);
    const qy = Math.max(0.5, Math.round(ry * 2) / 2);
    const key = `${tint}|${stage}|${qx}|${qy}`;
    let tex = this.castleTexCache.get(key);
    if (!tex) {
      const name = tint === 'sand' ? 'castleSand' : tint === 'dark' ? 'castleDark' : 'castleGrey';
      const src = stage === 0 ? this.textures[`${name}Map`] : this.textures[`${name}Crack${stage}`];
      tex = src.clone();
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(qx, qy);
      tex.needsUpdate = true;
      this.castleTexCache.set(key, tex);
    }
    return tex;
  }

  makeCastleMat(tint, rx, ry) {
    const mat = new THREE.MeshStandardMaterial({
      map: this.getCastleTex(tint, 0, rx, ry),
      bumpMap: this.textures.castleBump,
      bumpScale: 0.12,
      roughness: 0.86,
      metalness: 0.04,
    });
    mat.userData.crackSet = [this.getCastleTex(tint, 1, rx, ry), this.getCastleTex(tint, 2, rx, ry)];
    return mat;
  }

  // Arched opening shape (rectangle + semicircle top), base at y=0
  makeArchGeo(w, h, depth) {
    const r = w / 2;
    const s = new THREE.Shape();
    s.moveTo(-r, 0);
    s.lineTo(r, 0);
    s.lineTo(r, Math.max(0.01, h - r));
    s.absarc(0, Math.max(0.01, h - r), r, 0, Math.PI, false);
    s.lineTo(-r, 0);
    return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 10 });
  }

  // Dark arched window with a lighter dressed-stone frame, on a face whose normal is +Z at zFace
  addArchWindow(group, x, y, zFace, w, h, frameCol) {
    const frame = new THREE.Mesh(
      this.makeArchGeo(w + 0.12, h + 0.08, 0.05),
      new THREE.MeshStandardMaterial({ color: frameCol, roughness: 0.8 })
    );
    frame.position.set(x, y - 0.04, zFace - 0.01);
    group.add(frame);
    const hole = new THREE.Mesh(
      this.makeArchGeo(w, h, 0.05),
      new THREE.MeshStandardMaterial({ color: 0x14161c, roughness: 0.95 })
    );
    hole.position.set(x, y, zFace + 0.012);
    group.add(hole);
  }

  buildRoofCone(r, group, topY) {
    const roofMat = new THREE.MeshStandardMaterial({ map: this.textures.roofTileMap, roughness: 0.62, metalness: 0.05 });
    roofMat.map = this.textures.roofTileMap.clone();
    roofMat.map.repeat.set(3, 2);
    roofMat.map.needsUpdate = true;
    const eave = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.2, r * 1.14, 0.09, 20), roofMat);
    eave.position.y = topY + 0.045;
    group.add(eave);
    const coneH = r * 1.75 + 0.35;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r * 1.32, coneH, 20), roofMat);
    cone.position.y = topY + 0.09 + coneH / 2;
    cone.castShadow = true;
    group.add(cone);
    const finial = new THREE.Mesh(
      new THREE.SphereGeometry(Math.max(0.05, r * 0.1), 10, 8),
      new THREE.MeshStandardMaterial({ color: 0x3a3d44, metalness: 0.7, roughness: 0.35 })
    );
    finial.position.y = topY + 0.09 + coneH + 0.03;
    group.add(finial);
  }

  buildCastleTowerMesh(p) {
    const r = p.r;
    const h = p.h;
    const tint = p.tint || 'grey';
    const g = new THREE.Group();
    const mat = this.makeCastleMat(tint, (Math.PI * 2 * r) / 2.1, h / 2.1);
    const frameCol = tint === 'sand' ? 0xe2cfa6 : tint === 'dark' ? 0x8a909c : 0xc4c8ce;

    // Flared plinth + shaft
    const plinthH = Math.min(0.32, h * 0.12);
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.04, r * 1.13, plinthH, 22), mat);
    plinth.position.y = -h / 2 + plinthH / 2;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    g.add(plinth);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.02, h - plinthH, 22), mat);
    shaft.position.y = plinthH / 2;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    g.add(shaft);

    // Arched windows facing the player
    const ww = Math.min(0.36, r * 0.5);
    const wh = ww * 1.75;
    this.addArchWindow(g, 0, h * 0.08, r + 0.005, ww, wh, frameCol);
    if (h > 2.4) this.addArchWindow(g, 0, -h * 0.3, r + 0.005, ww * 0.8, wh * 0.8, frameCol);

    if (p.roof === 'cone') {
      // Corbel ring under a terracotta conical roof
      const corbel = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.1, r, 0.2, 22), mat);
      corbel.position.y = h / 2 - 0.1;
      g.add(corbel);
      this.buildRoofCone(r, g, h / 2);
    } else {
      // Overhanging battlement parapet + 8 merlons (storybook crenellations)
      const parH = 0.3;
      const parapet = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.16, r * 1.0, parH, 22), mat);
      parapet.position.y = h / 2 - parH / 2;
      parapet.castShadow = true;
      g.add(parapet);
      const n = 8;
      const mw = ((Math.PI * 2 * r * 1.08) / n) * 0.55;
      const mGeo = new THREE.BoxGeometry(mw, 0.3, 0.2);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + Math.PI / n;
        const m = new THREE.Mesh(mGeo, mat);
        m.position.set(Math.sin(a) * r * 1.06, h / 2 + 0.15, Math.cos(a) * r * 1.06);
        m.rotation.y = a;
        m.castShadow = true;
        g.add(m);
      }
    }
    return { group: g, mats: [mat] };
  }

  buildCastleBlockMesh(p) {
    const { w, h, d } = p;
    const tint = p.tint || 'grey';
    const g = new THREE.Group();
    const mat = this.makeCastleMat(tint, Math.max(w, d) / 2.1, h / 2.1);
    const frameCol = tint === 'sand' ? 0xe2cfa6 : tint === 'dark' ? 0x8a909c : 0xc4c8ce;

    const core = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    core.castShadow = true;
    core.receiveShadow = true;
    g.add(core);

    // Protruding parapet band near the top
    const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.14, d + 0.1), mat);
    band.position.y = h / 2 - 0.07;
    band.castShadow = true;
    g.add(band);

    if (p.roof === 'pyramid') {
      const roofMat = new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0.05 });
      roofMat.map = this.textures.roofTileMap.clone();
      roofMat.map.repeat.set(3, 2);
      roofMat.map.needsUpdate = true;
      const ph = Math.min(w, d) * 0.95 + 0.3;
      const pyr = new THREE.Mesh(new THREE.ConeGeometry(1, ph, 4), roofMat);
      pyr.rotation.y = Math.PI / 4;
      pyr.scale.set((w + 0.22) / Math.SQRT2, 1, (d + 0.22) / Math.SQRT2);
      pyr.position.y = h / 2 + ph / 2;
      pyr.castShadow = true;
      g.add(pyr);
    } else {
      // Crenellated battlements: front & back always, sides too for keeps
      const mH = 0.28;
      const addRow = (len, along, offset) => {
        const n = Math.max(2, Math.round(len / 0.46));
        const seg = len / n;
        for (let i = 0; i < n; i++) {
          const t = -len / 2 + (i + 0.5) * seg;
          const geo = along === 'x' ? new THREE.BoxGeometry(seg * 0.56, mH, 0.2) : new THREE.BoxGeometry(0.2, mH, seg * 0.56);
          const m = new THREE.Mesh(geo, mat);
          if (along === 'x') m.position.set(t, h / 2 + mH / 2, offset);
          else m.position.set(offset, h / 2 + mH / 2, t);
          m.castShadow = true;
          g.add(m);
        }
      };
      addRow(w, 'x', d / 2 - 0.06);
      addRow(w, 'x', -d / 2 + 0.06);
      if (p.style === 'keep') {
        addRow(d - 0.3, 'z', w / 2 - 0.06);
        addRow(d - 0.3, 'z', -w / 2 + 0.06);
      }
    }

    const zf = d / 2 + 0.005;
    if (p.style === 'gate') {
      // Arched double timber door framed by dressed stone voussoirs
      const dw = Math.min(w * 0.5, 1.05);
      const dh = Math.min(h * 0.62, dw * 1.6);
      const y0 = -h / 2;
      const archFrame = new THREE.Mesh(
        this.makeArchGeo(dw + 0.26, dh + 0.14, 0.07),
        new THREE.MeshStandardMaterial({ color: frameCol, roughness: 0.78 })
      );
      archFrame.position.set(0, y0, zf - 0.02);
      g.add(archFrame);
      const doorMat = new THREE.MeshStandardMaterial({ map: this.textures.agedWoodMap, color: 0xb07a45, roughness: 0.75 });
      const door = new THREE.Mesh(this.makeArchGeo(dw, dh, 0.06), doorMat);
      door.position.set(0, y0, zf + 0.02);
      door.castShadow = true;
      g.add(door);
      const ironMat = new THREE.MeshStandardMaterial({ color: 0x2c2f36, metalness: 0.75, roughness: 0.4 });
      const split = new THREE.Mesh(new THREE.BoxGeometry(0.035, dh * 0.96, 0.02), ironMat);
      split.position.set(0, y0 + dh * 0.48, zf + 0.085);
      g.add(split);
      for (const fy of [0.25, 0.6]) {
        const strap = new THREE.Mesh(new THREE.BoxGeometry(dw * 0.94, 0.045, 0.02), ironMat);
        strap.position.set(0, y0 + dh * fy, zf + 0.085);
        g.add(strap);
      }
      const knobMat = new THREE.MeshStandardMaterial({ color: 0xc9a45a, metalness: 0.8, roughness: 0.3 });
      for (const kx of [-0.09, 0.09]) {
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), knobMat);
        knob.position.set(kx, y0 + dh * 0.45, zf + 0.1);
        g.add(knob);
      }
      if (h - dh > 0.75) {
        this.addArchWindow(g, 0, y0 + dh + 0.22, zf, 0.26, 0.4, frameCol);
      }
      if (w > 1.7) {
        this.addArchWindow(g, -w * 0.36, y0 + dh * 0.4, zf, 0.18, 0.34, frameCol);
        this.addArchWindow(g, w * 0.36, y0 + dh * 0.4, zf, 0.18, 0.34, frameCol);
      }
    } else if (p.style === 'wall') {
      const n = w > 1.6 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const x = n === 1 ? 0 : (i === 0 ? -w * 0.25 : w * 0.25);
        this.addArchWindow(g, x, -h * 0.12, zf, 0.2, 0.36, frameCol);
      }
    } else {
      // Keep: stacked arched windows
      const rows = h > 2.6 ? 2 : 1;
      const cols = w > 1.7 ? 2 : 1;
      for (let rI = 0; rI < rows; rI++) {
        for (let cI = 0; cI < cols; cI++) {
          const x = cols === 1 ? 0 : (cI === 0 ? -w * 0.24 : w * 0.24);
          const y = rows === 1 ? -h * 0.05 : (rI === 0 ? -h * 0.28 : h * 0.12);
          this.addArchWindow(g, x, y, zf, 0.28, 0.5, frameCol);
        }
      }
    }
    return { group: g, mats: [mat] };
  }

  // Link every castle piece to the pieces resting directly on top of it
  linkCastleSupports() {
    const targets = this.bodies.filter((r) => r.isTarget);
    for (const base of targets) {
      base.supported = [];
      const bm = base.meta;
      const topY = bm.by + bm.h;
      for (const other of targets) {
        if (other === base) continue;
        const om = other.meta;
        if (Math.abs(om.by - topY) > 0.06) continue;
        const dx = Math.abs(om.x - bm.x);
        const dz = Math.abs(om.z - bm.z);
        if (dx < base.halfExt.x + other.halfExt.x - 0.05 && dz < base.halfExt.z + other.halfExt.z - 0.05) {
          base.supported.push(other);
        }
      }
    }
  }

  // A static castle piece loses its support: it becomes dynamic and tumbles down (and so does everything on it)
  releaseTarget(rec, dir) {
    if (!rec || rec.broken || rec.released) return;
    rec.released = true;
    rec.releasedAge = 0;
    const b = rec.body;
    b.type = CANNON.Body.DYNAMIC;
    b.mass = rec.dynMass;
    b.updateMassProperties();
    b.aabbNeedsUpdate = true;
    b.wakeUp();
    const d = dir || new THREE.Vector3(0, 0, -1);
    const side = rec.meta.x >= 0 ? 1 : -1;
    b.applyImpulse(
      new CANNON.Vec3((d.x * 1.4 + side * 0.9) * rec.dynMass, 0.6 * rec.dynMass, (d.z * 1.2 - 0.6) * rec.dynMass),
      new CANNON.Vec3(b.position.x, b.position.y + rec.halfExt.y * 0.6, b.position.z)
    );
    for (const child of rec.supported || []) this.releaseTarget(child, d);
  }

  // Physical stone rubble chunks that tumble off the pedestal when a castle piece collapses
  spawnRubble(rec, dir) {
    if (!this.world) return;
    const bp = rec.body.position;
    const he = rec.halfExt;
    const count = Math.min(8, 3 + Math.round((he.x + he.y + he.z) * 1.1));
    const tint = rec.meta.tint || 'grey';
    const col = tint === 'sand' ? 0xc9a876 : tint === 'dark' ? 0x5d6370 : 0x9a9fa7;
    const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.9, map: this.getCastleTex(tint, 1, 0.5, 0.5) });
    for (let i = 0; i < count; i++) {
      if (this.debris.length >= 70) {
        const old = this.debris.shift();
        this.levelGroup.remove(old.mesh);
        this.queueRemoveBody(old.body);
      }
      const s = 0.16 + Math.random() * 0.2;
      const sx = s * (0.8 + Math.random() * 0.6);
      const sy = s * (0.6 + Math.random() * 0.5);
      const sz = s * (0.8 + Math.random() * 0.5);
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx * 2, sy * 2, sz * 2), mat);
      mesh.castShadow = true;
      const body = new CANNON.Body({ mass: 0.35 + s, material: this.defaultPhysMat, linearDamping: 0.08, angularDamping: 0.12 });
      body.addShape(new CANNON.Box(new CANNON.Vec3(sx, sy, sz)));
      body.position.set(
        bp.x + (Math.random() - 0.5) * he.x * 1.6,
        bp.y + (Math.random() - 0.3) * he.y * 1.4,
        bp.z + (Math.random() - 0.5) * he.z * 1.6
      );
      body.velocity.set(
        dir.x * 3 + (Math.random() - 0.5) * 6,
        2 + Math.random() * 4,
        dir.z * 3 + (Math.random() - 0.5) * 5
      );
      body.angularVelocity.set((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9);
      body.addEventListener('collide', (ev) => {
        if (ev.body && ev.body.__isGround) {
          const rv = Math.abs(ev.contact.getImpactVelocityAlongNormal());
          if (rv > 2.4) this.sound.playStoneFall(rv, body.mass);
        }
      });
      this.world.addBody(body);
      this.levelGroup.add(mesh);
      this.debris.push({ mesh, body, life: 0, maxLife: 3.2 + Math.random() * 1.2 });
    }
  }

  spawnPiece(p) {
    let mesh, body, halfH = 0.5;
    let matKind = 'stone';
    let damageMats = [];
    let castleInfo = null;
    const sleepConfig = {
      allowSleep: true,
      sleepSpeedLimit: 0.22,
      sleepTimeLimit: 0.35,
      linearDamping: 0.12,
      angularDamping: 0.18,
    };

    const makeStoneMat = (dark) => {
      if (dark) {
        matKind = 'basalt';
        return new THREE.MeshStandardMaterial({
          map: this.textures.basaltMap,
          bumpMap: this.textures.stoneBump,
          bumpScale: 0.085,
          roughness: 0.72,
          metalness: 0.16,
        });
      }
      const useSand = this.levelData.biome === 0;
      matKind = useSand ? 'sandstone' : 'stone';
      return new THREE.MeshStandardMaterial({
        map: useSand ? this.textures.sandstoneMap : this.textures.stoneMap,
        bumpMap: this.textures.stoneBump,
        bumpScale: 0.09,
        roughness: 0.8,
        metalness: 0.06,
      });
    };

    if (p.type === 'ctower' || p.type === 'cblock') {
      // Storybook castle piece: rock-solid (static) until destroyed or its support collapses
      const built = p.type === 'ctower' ? this.buildCastleTowerMesh(p) : this.buildCastleBlockMesh(p);
      mesh = built.group;
      damageMats = built.mats;
      matKind = p.tint === 'sand' ? 'sandstone' : p.tint === 'dark' ? 'basalt' : 'stone';
      halfH = p.h / 2;
      const halfExt = p.type === 'ctower'
        ? { x: p.r * 1.05, y: p.h / 2, z: p.r * 1.05 }
        : { x: p.w / 2, y: p.h / 2, z: p.d / 2 };
      const dynMass = p.type === 'ctower' ? p.r * p.r * p.h * 4.4 : p.w * p.h * p.d * 1.65;
      body = new CANNON.Body({ mass: 0, type: CANNON.Body.STATIC, material: this.defaultPhysMat, ...sleepConfig });
      if (p.type === 'ctower') body.addShape(new CANNON.Cylinder(p.r * 1.02, p.r * 1.06, p.h, 12));
      else body.addShape(new CANNON.Box(new CANNON.Vec3(p.w / 2, p.h / 2, p.d / 2)));
      body.position.set(p.x, PLATFORM_TOP + p.by + halfH, p.z);
      castleInfo = { halfExt, dynMass, spawnY: PLATFORM_TOP + p.by + halfH };
      this.totalTargets++;
    } else if (p.type === 'stone' || p.type === 'basalt' || p.type === 'plank') {
      halfH = p.h / 2;
      let mat;
      if (p.type === 'plank') {
        matKind = 'wood';
        mat = new THREE.MeshStandardMaterial({
          map: this.textures.plankMap,
          roughness: 0.78,
          metalness: 0.06,
        });
      } else {
        mat = makeStoneMat(p.type === 'basalt');
      }
      damageMats.push(mat);

      mesh = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d), mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;

      const mass = p.type === 'plank' ? p.w * p.h * p.d * 1.05 : p.type === 'basalt' ? p.w * p.h * p.d * 2.15 : p.w * p.h * p.d * 1.65;
      body = new CANNON.Body({ mass, material: this.defaultPhysMat, ...sleepConfig });
      body.addShape(new CANNON.Box(new CANNON.Vec3(p.w / 2, p.h / 2, p.d / 2)));
      body.position.set(p.x, PLATFORM_TOP + p.by + halfH, p.z);
    } else if (p.type === 'turret') {
      // Authentic Cylindrical Crenellated Castle Turret with Machicolations & Arrow Slits
      const r = p.r || 0.6;
      const h = p.h || 2.4;
      halfH = h / 2;
      const mat = makeStoneMat(!!p.dark);
      damageMats.push(mat);
      const slitMat = new THREE.MeshStandardMaterial({ color: 0x10131a, roughness: 0.9 });
      const trimMat = new THREE.MeshStandardMaterial({ color: 0xd9a843, roughness: 0.42, metalness: 0.62 });

      const g = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r * 1.04, h * 0.86, 16), mat);
      shaft.position.y = -h * 0.07;
      shaft.castShadow = true;
      shaft.receiveShadow = true;
      g.add(shaft);

      // Overhanging Crown Collar
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.12, r * 0.96, h * 0.14, 16), mat);
      collar.position.y = h * 0.38;
      collar.castShadow = true;
      g.add(collar);

      // Golden Decorative Band on Hard Mode Turrets
      if (p.dark) {
        const band = new THREE.Mesh(new THREE.TorusGeometry(r * 1.02, 0.035, 8, 20), trimMat);
        band.rotation.x = Math.PI / 2;
        band.position.y = h * 0.31;
        g.add(band);
      }

      // 6 Crenellated Stone Merlons around top rim
      const merlonGeo = new THREE.BoxGeometry(r * 0.42, 0.24, r * 0.28);
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const m = new THREE.Mesh(merlonGeo, mat);
        m.position.set(Math.sin(ang) * r * 0.94, h * 0.52, Math.cos(ang) * r * 0.94);
        m.rotation.y = ang;
        m.castShadow = true;
        g.add(m);
      }

      // Dark Vertical Arrow-Slit Window facing the player (+Z)
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.11, h * 0.34, 0.08), slitMat);
      slit.position.set(0, 0.05, r * 0.96);
      g.add(slit);

      mesh = g;
      body = new CANNON.Body({ mass: r * r * h * 4.4, material: this.defaultPhysMat, ...sleepConfig });
      body.addShape(new CANNON.Cylinder(r, r * 1.04, h, 10));
      body.position.set(p.x, PLATFORM_TOP + p.by + halfH, p.z);
    } else if (p.type === 'wall') {
      // Crenellated Castle Curtain Wall with Merlons & Optional Arched Timber/Iron Gate!
      const w = p.w || 2.2;
      const h = p.h || 1.6;
      const d = p.d || 0.72;
      halfH = h / 2;
      const mat = makeStoneMat(!!p.dark);
      damageMats.push(mat);

      const g = new THREE.Group();
      const baseWall = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.86, d), mat);
      baseWall.position.y = -h * 0.07;
      baseWall.castShadow = true;
      baseWall.receiveShadow = true;
      g.add(baseWall);

      // Crenellated Castle Battlement Merlons across the top!
      const mCount = Math.max(3, Math.round(w / 0.55));
      const mW = (w / mCount) * 0.58;
      for (let i = 0; i < mCount; i++) {
        const mx = -w / 2 + (i + 0.5) * (w / mCount);
        const merlon = new THREE.Mesh(new THREE.BoxGeometry(mW, h * 0.2, d * 1.04), mat);
        merlon.position.set(mx, h * 0.44, 0);
        merlon.castShadow = true;
        g.add(merlon);
      }

      // Optional Arched Fortress Gate Door on front face (+Z)
      if (p.isGate) {
        const doorMat = new THREE.MeshStandardMaterial({
          map: this.textures.agedWoodMap,
          roughness: 0.78,
          metalness: 0.15,
        });
        const frameMat = new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.45, metalness: 0.8 });
        const dw = Math.min(w * 0.54, 1.05);
        const dh = h * 0.68;
        const door = new THREE.Mesh(new THREE.BoxGeometry(dw, dh, 0.09), doorMat);
        door.position.set(0, -h * 0.5 + dh / 2, d * 0.49);
        g.add(door);

        const archFrame = new THREE.Mesh(
          new THREE.TorusGeometry(dw / 2, 0.065, 8, 16, Math.PI),
          frameMat
        );
        archFrame.position.set(0, -h * 0.5 + dh * 0.85, d * 0.51);
        g.add(archFrame);

        const ironBar = new THREE.Mesh(new THREE.BoxGeometry(dw + 0.06, 0.07, 0.11), frameMat);
        ironBar.position.set(0, -h * 0.5 + dh * 0.45, d * 0.51);
        g.add(ironBar);
      }

      mesh = g;
      body = new CANNON.Body({ mass: w * h * d * 1.65, material: this.defaultPhysMat, ...sleepConfig });
      body.addShape(new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, d / 2)));
      body.position.set(p.x, PLATFORM_TOP + p.by + halfH, p.z);
    } else if (p.type === 'keep') {
      // Heavy Fortified Square Bastion Keep with Corner Buttress Pilasters & Arrow Slit
      const w = p.w || 1.2;
      const h = p.h || 2.2;
      const d = p.d || 1.05;
      halfH = h / 2;
      const mat = makeStoneMat(!!p.dark);
      damageMats.push(mat);
      const slitMat = new THREE.MeshStandardMaterial({ color: 0x10131a, roughness: 0.9 });

      const g = new THREE.Group();
      const core = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      core.castShadow = true;
      core.receiveShadow = true;
      g.add(core);

      // 4 Reinforced Corner Buttress Columns + Top Corner Merlons
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const pil = new THREE.Mesh(new THREE.BoxGeometry(0.18, h * 1.02, 0.18), mat);
          pil.position.set(sx * (w / 2 - 0.04), 0, sz * (d / 2 - 0.04));
          pil.castShadow = true;
          g.add(pil);

          const m = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.24), mat);
          m.position.set(sx * (w / 2 - 0.08), h / 2 + 0.1, sz * (d / 2 - 0.08));
          g.add(m);
        }
      }

      // Embrasure Window
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.16, h * 0.28, 0.08), slitMat);
      win.position.set(0, h * 0.08, d / 2 + 0.01);
      g.add(win);

      mesh = g;
      body = new CANNON.Body({ mass: w * h * d * 1.9, material: this.defaultPhysMat, ...sleepConfig });
      body.addShape(new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, d / 2)));
      body.position.set(p.x, PLATFORM_TOP + p.by + halfH, p.z);
    } else if (p.type === 'log') {
      const r = p.r || 0.4;
      const len = p.len || 2.6;
      const axis = p.axis || 'z';
      halfH = axis === 'y' ? len / 2 : r;
      matKind = 'wood';

      const sideMat = new THREE.MeshStandardMaterial({
        map: this.textures.barkMap,
        bumpMap: this.textures.barkBump,
        bumpScale: 0.12,
        roughness: 0.88,
      });
      const capMat = new THREE.MeshStandardMaterial({
        map: this.textures.logEndMap,
        roughness: 0.82,
      });
      damageMats.push(sideMat);
      const geo = new THREE.CylinderGeometry(r, r, len, 14);
      mesh = new THREE.Mesh(geo, [sideMat, capMat, capMat]);
      mesh.castShadow = true;
      mesh.receiveShadow = true;

      body = new CANNON.Body({ mass: 2.1, material: this.defaultPhysMat, ...sleepConfig });
      body.addShape(new CANNON.Cylinder(r, r, len, 10));
      body.position.set(p.x, PLATFORM_TOP + p.by + halfH, p.z);
      if (axis === 'z') {
        body.quaternion.setFromEuler(Math.PI / 2, 0, 0);
      } else if (axis === 'x') {
        body.quaternion.setFromEuler(0, 0, Math.PI / 2);
      }
    } else if (p.type === 'jar') {
      // Glowing Enchanted Liquid Amphora / Jar (Target!)
      this.totalTargets++;
      const r = 0.4;
      const h = 1.05;
      halfH = h / 2;
      const col = JAR_COLORS[p.color] || JAR_COLORS.ruby;

      const jarGroup = new THREE.Group();
      const liquidMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(r * 0.82, r * 0.86, h * 0.72, 16),
        new THREE.MeshStandardMaterial({
          color: col.liquid,
          emissive: col.emissive,
          emissiveIntensity: 0.55,
          roughness: 0.12,
          metalness: 0.08,
        })
      );
      liquidMesh.position.y = -0.06;
      jarGroup.add(liquidMesh);

      const glassMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(r * 0.94, r, h * 0.86, 16),
        new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          roughness: 0.08,
          metalness: 0.05,
          transmission: 0.35,
          transparent: true,
          opacity: 0.42,
        })
      );
      glassMesh.position.y = -0.03;
      glassMesh.castShadow = true;
      jarGroup.add(glassMesh);

      const neck = new THREE.Mesh(
        new THREE.CylinderGeometry(r * 0.55, r * 0.65, 0.16, 12),
        new THREE.MeshStandardMaterial({ color: 0xf4c44e, metalness: 0.75, roughness: 0.3 })
      );
      neck.position.y = h * 0.42;
      jarGroup.add(neck);

      const cork = new THREE.Mesh(
        new THREE.CylinderGeometry(r * 0.42, r * 0.48, 0.14, 12),
        new THREE.MeshStandardMaterial({ color: 0x996535, roughness: 0.9 })
      );
      cork.position.y = h * 0.5;
      jarGroup.add(cork);

      mesh = jarGroup;
      body = new CANNON.Body({ mass: 1.35, material: this.defaultPhysMat, ...sleepConfig });
      body.addShape(new CANNON.Cylinder(r, r, h, 10));
      body.position.set(p.x, PLATFORM_TOP + p.by + halfH, p.z);
    } else if (p.type === 'barrel') {
      const r = 0.46;
      const h = 1.12;
      halfH = h / 2;

      const barrelGroup = new THREE.Group();
      const cyl = new THREE.Mesh(
        new THREE.CylinderGeometry(r, r * 0.95, h, 16),
        new THREE.MeshStandardMaterial({
          map: this.textures.barrelMap,
          roughness: 0.55,
          metalness: 0.18,
        })
      );
      cyl.castShadow = true;
      cyl.receiveShadow = true;
      barrelGroup.add(cyl);

      const spark = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xffdd55 })
      );
      spark.position.y = h / 2 + 0.08;
      spark.name = 'fuse_spark';
      barrelGroup.add(spark);

      mesh = barrelGroup;
      body = new CANNON.Body({ mass: 1.85, material: this.defaultPhysMat, ...sleepConfig });
      body.addShape(new CANNON.Cylinder(r, r, h, 10));
      body.position.set(p.x, PLATFORM_TOP + p.by + halfH, p.z);
    } else if (p.type === 'dome') {
      const r = p.r || 0.72;
      const h = r * 1.15;
      halfH = h / 2;
      matKind = 'sandstone';

      const domeGroup = new THREE.Group();
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(r, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
        new THREE.MeshStandardMaterial({
          map: this.textures.domeMap,
          roughness: 0.35,
          metalness: 0.25,
        })
      );
      cap.position.y = -h * 0.32;
      cap.castShadow = true;
      domeGroup.add(cap);

      const spire = new THREE.Mesh(
        new THREE.ConeGeometry(0.11, 0.55, 8),
        new THREE.MeshStandardMaterial({ color: 0xf7cc52, metalness: 0.8, roughness: 0.25 })
      );
      spire.position.y = h * 0.55;
      domeGroup.add(spire);

      mesh = domeGroup;
      body = new CANNON.Body({ mass: 1.4, material: this.defaultPhysMat, ...sleepConfig });
      body.addShape(new CANNON.Cylinder(r * 0.7, r * 0.92, h, 10));
      body.position.set(p.x, PLATFORM_TOP + p.by + halfH, p.z);
    }

    if (!mesh || !body) return;

    // Start asleep so dynamic structures are rock-solid until struck!
    if (body.type !== CANNON.Body.STATIC) body.sleep();
    mesh.position.copy(body.position);
    mesh.quaternion.copy(body.quaternion);

    const defaultHp = p.type === 'basalt' || p.type === 'keep' || p.type === 'turret' || p.type === 'ctower' || p.type === 'cblock'
      ? (this.levelData.hardMode ? 3 : 2)
      : p.type === 'stone' || p.type === 'wall'
        ? 2
        : 1;
    const maxHp = Math.max(1, p.hp || defaultHp);

    const record = {
      mesh,
      body,
      type: p.type,
      meta: p,
      broken: false,
      hp: maxHp,
      maxHp,
      matKind,
      damageMats,
      lastHitAt: 0,
      isTarget: !!castleInfo,
      halfExt: castleInfo ? castleInfo.halfExt : null,
      dynMass: castleInfo ? castleInfo.dynMass : (body.mass || 2),
      spawnY: castleInfo ? castleInfo.spawnY : body.position.y,
      released: false,
      releasedAge: 0,
      shudder: 0,
      shudderDir: new THREE.Vector3(0, 0, -1),
      supported: [],
    };
    body.__record = record;

    // Impact listener for shattering jars, exploding barrels, toppling castle towers, and REAL falling stone crashes + shake + haptics!
    body.addEventListener('collide', (ev) => {
      if (record.broken) return;
      const relVel = Math.abs(ev.contact.getImpactVelocityAlongNormal());
      if (relVel < 1.3) return;

      const hitGround = !!(ev.body && ev.body.__isGround);

      // Released upper castle tower/keep crashing down after its support collapsed!
      if (record.isTarget && record.released) {
        if ((hitGround && (record.releasedAge > 0.14 || relVel > 2.6)) || (relVel > 3.8 && record.releasedAge > 0.12)) {
          this.shatterStructureBlock(record, new THREE.Vector3(0, -1, 0));
          return;
        }
      }

      const jarThresh = this.levelData.hardMode ? 2.45 : 2.1;
      if (record.type === 'jar' && relVel > jarThresh) {
        this.shatterJar(record);
      } else if (record.type === 'barrel' && relVel > 2.35) {
        this.detonateBarrel(record);
      } else if (record.matKind !== 'wood' && relVel > 2.1) {
        const isStoneBody =
          record.type === 'ctower' ||
          record.type === 'cblock' ||
          record.type === 'stone' ||
          record.type === 'basalt' ||
          record.type === 'turret' ||
          record.type === 'wall' ||
          record.type === 'keep' ||
          record.type === 'dome';

        if (isStoneBody && (hitGround || relVel > 3.1)) {
          // Authentic heavy falling stone crash + gravel scatter + camera shake + Android phone vibration!
          this.sound.playStoneFall(relVel, record.dynMass || record.body.mass);
          const shakeMag = Math.min(0.28, (hitGround ? 0.085 : 0.055) + relVel * 0.018);
          this.shakeScreen(shakeMag, hitGround ? 0.2 : 0.14);
          if (hitGround && relVel > 2.6) {
            const pPos = new THREE.Vector3(record.body.position.x, Math.max(0.15, record.body.position.y - 0.4), record.body.position.z);
            this.spawnBurstParticles(pPos, 0xc9c0ae, 6, 3.2, 0.55, 0.22);
          }
        } else if (relVel > 2.5) {
          this.sound.playImpact('stone', relVel);
        }
      } else if (relVel > 2.5) {
        this.sound.playImpact('wood', relVel);
      }
    });

    this.levelGroup.add(mesh);
    this.world.addBody(body);
    this.bodies.push(record);
  }

  fireSelectedAmmo() {
    if ((this.ammo[this.selectedAmmo] || 0) <= 0) {
      const next = AMMO_ORDER.find((k) => (this.ammo[k] || 0) > 0);
      if (!next) return;
      this.selectedAmmo = next;
    }

    this.ammo[this.selectedAmmo]--;
    this.shotsFired++;
    const p = this.cannonSpec ? this.cannonSpec.progress : 0;
    this.cannonRecoil = (this.selectedAmmo === 'mega' ? 1.35 : 1.0) * (1 + p * 0.2);
    this.shakeScreen((this.selectedAmmo === 'mega' ? 0.28 : 0.16) * (1 + p * 0.28), 0.16 + p * 0.06);
    this.sound.playCannonFire(this.selectedAmmo, this.currentLevel);
    this.sound.vibrate(this.selectedAmmo === 'mega' ? 95 : 42 + p * 35, this.selectedAmmo === 'mega' ? 245 : 165 + p * 60);

    const speed = this.getAmmoLaunchSpeed(this.selectedAmmo);
    const { muzzle, vel } = this.computeLaunchVelocity(this.aimTarget, speed);

    // Realistic Multi-Stage Muzzle Flash + Black-Powder Smoke Cloud
    this.muzzleLight.position.copy(muzzle);
    this.muzzleLight.intensity = (this.selectedAmmo === 'mega' ? 15.0 : 10.0) + p * 5.0;
    const flashCol = this.selectedAmmo === 'mega' ? 0xc86bff : this.selectedAmmo === 'cluster' ? 0x35e67f : 0xffaa33;
    this.spawnBurstParticles(muzzle, 0xfff3c2, 10 + Math.floor(p * 8), 6.2, 0.22, 0.2 + p * 0.08);
    this.spawnBurstParticles(muzzle, flashCol, 14 + Math.floor(p * 10), 6.5, 0.38, 0.22 + p * 0.06);
    this.spawnBurstParticles(muzzle, 0xb8bec8, 12 + Math.floor(p * 8), 3.4, 0.78, 0.34 + p * 0.1);

    // Side muzzle-brake shock puffs on heavy steel/imperial cannons (Levels 21+)
    if (this.cannonSpec && this.cannonSpec.hasMuzzleBrake) {
      for (const side of [-1, 1]) {
        const ventPos = new THREE.Vector3(side * 0.45, 0, this.cannonMuzzleLocalZ + 0.32);
        this.cannonBarrelGroup.localToWorld(ventPos);
        this.spawnBurstParticles(ventPos, flashCol, 6, 4.2, 0.24, 0.14);
        this.spawnBurstParticles(ventPos, 0x9aa2ad, 5, 2.8, 0.52, 0.22);
      }
    }

    if (this.selectedAmmo === 'triple') {
      const spreads = [-0.11, 0, 0.11];
      for (const ang of spreads) {
        const v = vel.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), ang);
        this.spawnProjectile(muzzle, v, 'triple');
      }
    } else {
      this.spawnProjectile(muzzle, vel, this.selectedAmmo);
    }

    // Auto-switch if current ammo ran out
    if (this.ammo[this.selectedAmmo] <= 0) {
      const next = AMMO_ORDER.find((k) => (this.ammo[k] || 0) > 0);
      if (next) this.selectedAmmo = next;
    }

    const totalRemaining = this.getTotalAmmo();
    if (totalRemaining === 0) {
      this.state = 'settling';
      this.settleTimer = 3.5;
    }

    this.emitHud();
  }

  spawnProjectile(pos, vel, ammoType) {
    const radii = { standard: 0.42, bomb: 0.46, triple: 0.34, cluster: 0.44, bomblet: 0.26, mega: 0.54 };
    const r = radii[ammoType] || 0.42;

    let mat;
    if (ammoType === 'bomb') {
      mat = new THREE.MeshStandardMaterial({
        color: 0xff5a1f,
        emissive: 0xff3c00,
        emissiveIntensity: 0.95,
        roughness: 0.25,
      });
    } else if (ammoType === 'triple') {
      mat = new THREE.MeshStandardMaterial({
        color: 0xf5c842,
        emissive: 0x6b4500,
        emissiveIntensity: 0.35,
        metalness: 0.85,
        roughness: 0.22,
      });
    } else if (ammoType === 'cluster' || ammoType === 'bomblet') {
      mat = new THREE.MeshStandardMaterial({
        color: 0x22e078,
        emissive: 0x0ea84f,
        emissiveIntensity: 0.85,
        metalness: 0.35,
        roughness: 0.22,
      });
    } else if (ammoType === 'mega') {
      mat = new THREE.MeshStandardMaterial({
        color: 0xb44cff,
        emissive: 0x8c1eff,
        emissiveIntensity: 1.15,
        metalness: 0.45,
        roughness: 0.18,
      });
    } else {
      mat = new THREE.MeshStandardMaterial({
        color: 0x2d323b,
        emissive: 0x451a05,
        emissiveIntensity: 0.25,
        metalness: 0.78,
        roughness: 0.28,
      });
    }

    const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 14), mat);
    mesh.castShadow = true;
    mesh.position.copy(pos);
    this.vfxGroup.add(mesh);

    const masses = { standard: 6.8, bomb: 7.6, triple: 5.0, cluster: 6.2, bomblet: 3.2, mega: 10.5 };
    const massScale = this.cannonSpec ? this.cannonSpec.massBonus : 1.0;
    const body = new CANNON.Body({
      mass: (masses[ammoType] || 6.8) * massScale,
      material: this.defaultPhysMat,
      linearDamping: 0.02,
    });
    body.addShape(new CANNON.Sphere(r));
    body.position.set(pos.x, pos.y, pos.z);
    body.velocity.set(vel.x, vel.y, vel.z);

    const proj = { mesh, body, ammoType, age: 0, exploded: false };

    body.addEventListener('collide', (ev) => {
      if (proj.exploded) return;
      const p = new THREE.Vector3(body.position.x, body.position.y, body.position.z);
      const hitRec = ev.body && ev.body.__record;
      const impactDir = new THREE.Vector3(body.velocity.x, body.velocity.y, body.velocity.z);
      if (impactDir.lengthSq() > 0.01) impactDir.normalize();
      else impactDir.set(0, 0, -1);

      if (proj.ammoType === 'bomb') {
        proj.exploded = true;
        this.triggerExplosion(p, 5.5, 30, 0xff6e1a, 2);
        this.removeProjectile(proj);
      } else if (proj.ammoType === 'cluster') {
        proj.exploded = true;
        this.sound.playClusterSplit();
        this.triggerExplosion(p, 3.8, 19, 0x22e078, 1);
        this.removeProjectile(proj);
        for (let k = 0; k < 5; k++) {
          const ang = (k / 5) * Math.PI * 2 + 0.3;
          const bPos = new THREE.Vector3(p.x + Math.cos(ang) * 0.55, p.y + 0.65, p.z + Math.sin(ang) * 0.45);
          const bVel = new THREE.Vector3(Math.cos(ang) * 5.2, 6.2 + (k % 2) * 1.5, Math.sin(ang) * 3.2 - 1.2);
          setTimeout(() => {
            if (this.world && this.state !== 'menu') {
              this.spawnProjectile(bPos, bVel, 'bomblet');
            }
          }, 25 + k * 25);
        }
      } else if (proj.ammoType === 'bomblet') {
        proj.exploded = true;
        this.triggerExplosion(p, 3.6, 20, 0x22e078, 1);
        this.removeProjectile(proj);
      } else if (proj.ammoType === 'mega') {
        proj.exploded = true;
        this.sound.playSeismicBlast();
        this.triggerExplosion(p, 8.6, 48, 0xb44cff, 3);
        this.slowMoTimer = 0.65;
        this.removeProjectile(proj);
      } else if (Math.abs(ev.contact.getImpactVelocityAlongNormal()) > 2.8) {
        this.sound.playImpact(hitRec && hitRec.matKind === 'wood' ? 'wood' : 'stone', 7);
        this.spawnBurstParticles(p, 0xffd17a, 9, 5.5, 0.36, 0.13);
        if (hitRec && !hitRec.broken && hitRec.type !== 'jar' && hitRec.type !== 'barrel') {
          if (!proj.hitSet) proj.hitSet = new Set();
          if (!proj.hitSet.has(hitRec)) {
            proj.hitSet.add(hitRec);
            this.damageStructureBlock(hitRec, 1, p, impactDir, true);
          }
        }
      }
    });

    this.world.addBody(body);
    this.projectiles.push(proj);
  }

  damageStructureBlock(record, dmg, impactPos, impactDir, fromDirectBall = false) {
    if (!record || record.broken) return;
    if (record.type === 'jar' || record.type === 'barrel') return;
    const nowMs = performance.now();
    if (!fromDirectBall && nowMs - (record.lastHitAt || 0) < 110) return;
    record.lastHitAt = nowMs;

    record.hp -= dmg;
    const bp = new THREE.Vector3(record.body.position.x, record.body.position.y, record.body.position.z);
    const dir = impactDir ? impactDir.clone().normalize() : new THREE.Vector3(0, 0, -1);

    // Wake up nearby dynamic blocks so overlying dynamic pieces respond
    for (const other of this.bodies) {
      if (other.broken || other.body.type === CANNON.Body.STATIC) continue;
      const dist = Math.hypot(
        other.body.position.x - bp.x,
        other.body.position.z - bp.z
      );
      if (dist < 3.4 && other.body.position.y >= bp.y - 0.8) {
        other.body.wakeUp();
      }
    }

    if (record.hp <= 0) {
      this.shatterStructureBlock(record, dir);
      return;
    }

    // Apply physical jolt on dynamic blocks, or visual stone shudder on static castle towers/walls!
    if (record.body.type === CANNON.Body.STATIC) {
      record.shudder = 0.24;
      record.shudderDir.copy(dir);
      // Also shudder any castle turrets resting directly on top of this piece
      for (const child of record.supported || []) {
        if (!child.broken && child.body.type === CANNON.Body.STATIC) {
          child.shudder = 0.2;
          child.shudderDir.copy(dir);
        }
      }
    } else {
      record.body.wakeUp();
      const knock = record.matKind === 'wood' ? 9.5 : 13.5;
      record.body.applyImpulse(new CANNON.Vec3(dir.x * knock, 1.8, dir.z * knock));
    }

    // Swap material texture progressively across 1..5 hits (Stage 1 -> Stage 2 -> Critical Glowing Fracture!)
    const dmgRatio = 1 - record.hp / Math.max(1, record.maxHp);
    const stage = dmgRatio >= 0.45 ? 2 : 1;
    const critical = record.hp === 1 && record.maxHp >= 3;
    const fallbackCrack =
      record.matKind === 'basalt'
        ? stage >= 2
          ? this.textures.basaltCrack2
          : this.textures.basaltCrack1
        : record.matKind === 'sandstone'
          ? stage >= 2
            ? this.textures.sandstoneCrack2
            : this.textures.sandstoneCrack1
          : record.matKind === 'stone'
            ? stage >= 2
              ? this.textures.stoneCrack2
              : this.textures.stoneCrack1
            : null;

    if (record.damageMats) {
      for (const m of record.damageMats) {
        const tiledCrack = m.userData && m.userData.crackSet ? m.userData.crackSet[stage - 1] : null;
        if (tiledCrack || fallbackCrack) m.map = tiledCrack || fallbackCrack;
        if (critical && m.emissive) {
          m.emissive.setHex(0x6b2808);
          m.emissiveIntensity = 0.42;
        }
        m.needsUpdate = true;
      }
    }

    // Rubble chips + dust burst + authentic stone impact thud + screen shake & phone vibration!
    const chipCol = record.matKind === 'wood' ? 0xb4783e : record.matKind === 'basalt' ? 0x52586a : 0xc6a97a;
    this.spawnBurstParticles(impactPos || bp, chipCol, 12, 6.4, 0.55, 0.15);
    this.spawnBurstParticles(impactPos || bp, 0xc8c2b4, 7, 3.4, 0.6, 0.22);
    if (record.matKind !== 'wood') {
      this.sound.playStoneFall(5.0, record.dynMass || 4);
    }
    this.shakeScreen(0.14, 0.15);
    this.sound.vibrate(42, 165);
    this.score += 65;
    this.emitHud();
  }

  shatterStructureBlock(record, impactDir) {
    if (!record || record.broken) return;
    record.broken = true;
    const bp = new THREE.Vector3(record.body.position.x, record.body.position.y, record.body.position.z);
    const dir = impactDir ? impactDir.clone().normalize() : new THREE.Vector3(0, 0, -1);

    this.levelGroup.remove(record.mesh);
    this.queueRemoveBody(record.body);

    // Physical tumbling 3D masonry chunks + Dust Cloud + Real Stone Collapse Audio & Vibration!
    if (record.isTarget && record.halfExt) {
      this.spawnRubble(record, dir);
    }
    const rubbleCol = record.matKind === 'wood' ? 0xa86b35 : record.matKind === 'basalt' ? 0x4b5163 : 0xbba484;
    this.spawnBurstParticles(bp, rubbleCol, 22, 8.8, 0.86, 0.22);
    this.spawnBurstParticles(bp, 0xd4cfc2, 14, 4.8, 0.9, 0.38);
    if (record.matKind === 'wood') {
      this.sound.playImpact('wood', 10);
      this.sound.vibrate(52, 175);
    } else {
      this.sound.playStoneShatter(record.maxHp >= 4);
    }
    this.shakeScreen(record.maxHp >= 4 ? 0.3 : 0.22, 0.24);

    // Release any castle towers/keeps resting on top of this destroyed foundation so they topple!
    if (record.supported && record.supported.length > 0) {
      for (const child of record.supported) {
        this.releaseTarget(child, dir);
      }
    }

    // Trigger Structural Collapse Cascade on nearby dynamic bodies
    for (const other of this.bodies) {
      if (other.broken || other.body.type === CANNON.Body.STATIC) continue;
      const dx = other.body.position.x - bp.x;
      const dy = other.body.position.y - bp.y;
      const dz = other.body.position.z - bp.z;
      const horiz = Math.hypot(dx, dz);
      if (horiz < 2.6 && dy > -0.35 && dy < 5.5) {
        other.body.wakeUp();
        const pushScale = Math.max(0.3, 1 - horiz / 2.6);
        other.body.applyImpulse(
          new CANNON.Vec3(
            (dir.x * 3.8 + (dx >= 0 ? 1.1 : -1.1)) * pushScale,
            -1.4 * pushScale,
            (dir.z * 3.8 - 0.8) * pushScale
          )
        );
      }
    }

    if (record.isTarget) {
      this.targetsLeft = Math.max(0, this.targetsLeft - 1);
      this.comboCount++;
      this.comboTimer = 1.8;
      this.score += 250 + (this.comboCount - 1) * 100;
      if (this.targetsLeft === 0 && this.state !== 'won') {
        this.slowMoTimer = 0.7;
        this.winDelayTimer = 1.35;
        this.state = 'won';
        if (this.shotsFired === 1 && this.cb.onBanner) {
          this.cb.onBanner('one_shot');
        }
      }
    } else {
      this.score += 120;
    }

    this.emitHud();
  }

  queueRemoveBody(body) {
    if (!body) return;
    body.collisionResponse = false;
    body.type = CANNON.Body.STATIC;
    body.position.set(0, -100, 0);
    if (!this.pendingBodyRemovals.includes(body)) {
      this.pendingBodyRemovals.push(body);
    }
  }

  flushPendingRemovals() {
    if (!this.world || this.pendingBodyRemovals.length === 0) return;
    while (this.pendingBodyRemovals.length > 0) {
      const b = this.pendingBodyRemovals.pop();
      try {
        this.world.removeBody(b);
      } catch (_) {}
    }
  }

  removeProjectile(proj) {
    this.vfxGroup.remove(proj.mesh);
    this.queueRemoveBody(proj.body);
    const idx = this.projectiles.indexOf(proj);
    if (idx >= 0) this.projectiles.splice(idx, 1);
  }

  shatterJar(record) {
    if (record.broken) return;
    record.broken = true;

    const pos = new THREE.Vector3(record.body.position.x, record.body.position.y, record.body.position.z);
    const col = JAR_COLORS[record.meta.color] || JAR_COLORS.ruby;

    // Remove jar mesh & defer physics body removal safely
    this.levelGroup.remove(record.mesh);
    this.queueRemoveBody(record.body);

    // Sound & Score
    this.sound.playJarSplash();
    this.targetsLeft = Math.max(0, this.targetsLeft - 1);
    this.comboCount++;
    this.comboTimer = 1.6;
    const pts = 250 + (this.comboCount - 1) * 100;
    this.score += pts;

    // Rich Liquid Splash Droplets (Splash Buster Signature!)
    this.spawnBurstParticles(pos, col.liquid, 38, 8.6, 0.95, 0.17, true);
    // Glittering Glass Shards
    this.spawnBurstParticles(pos, 0xe8f6ff, 14, 9.5, 0.65, 0.11, false);
    // Glossy Liquid Splash Puddles on Pedestal or Ground!
    this.spawnSplashPuddle(pos.x, pos.z, pos.y >= PLATFORM_TOP - 0.35 ? PLATFORM_TOP + 0.025 : 0.03, col.splash);

    this.shakeScreen(0.14, 0.15);

    if (this.targetsLeft === 0 && this.state !== 'won') {
      this.slowMoTimer = 0.7;
      this.winDelayTimer = 1.35;
      this.state = 'won';
      if (this.shotsFired === 1 && this.cb.onBanner) {
        this.cb.onBanner('one_shot');
      }
    }

    this.emitHud();
  }

  detonateBarrel(record) {
    if (record.broken) return;
    record.broken = true;
    const pos = new THREE.Vector3(record.body.position.x, record.body.position.y, record.body.position.z);
    this.levelGroup.remove(record.mesh);
    this.queueRemoveBody(record.body);

    this.score += 400;
    this.triggerExplosion(pos, 6.4, 34, 0xff6e1a, 2);
    this.slowMoTimer = 0.52;
    this.emitHud();
  }

  triggerExplosion(center, radius, forceMag, coreColor = 0xff6e1a, blastDmg = 2) {
    this.sound.playExplosion();
    this.shakeScreen(radius > 7 ? 0.65 : 0.45, radius > 7 ? 0.55 : 0.42);
    this.sound.vibrate(radius > 7 ? 175 : 105, 255);

    // Expanding Shockwave Ring
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.3, 0.95, 28),
      new THREE.MeshBasicMaterial({
        color: coreColor === 0xb44cff ? 0xd980ff : coreColor === 0x22e078 ? 0x52ff9b : 0xffb833,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.92,
      })
    );
    ring.position.copy(center);
    ring.rotation.x = -Math.PI / 2;
    this.vfxGroup.add(ring);
    this.shockwaves.push({ mesh: ring, age: 0, maxAge: 0.48, maxScale: radius * 1.45 });

    // Glowing Fireball / Nova Core
    const fire = new THREE.Mesh(
      new THREE.SphereGeometry(0.9, 14, 12),
      new THREE.MeshBasicMaterial({ color: coreColor, transparent: true, opacity: 0.92 })
    );
    fire.position.copy(center);
    this.vfxGroup.add(fire);
    this.shockwaves.push({ mesh: fire, age: 0, maxAge: 0.36, maxScale: radius * 0.68 });

    // Embers & Smoke Clouds
    this.spawnBurstParticles(center, coreColor, 24, 13.0, 0.72, 0.24);
    this.spawnBurstParticles(center, 0xffe066, 16, 11.0, 0.55, 0.16);
    this.spawnBurstParticles(center, 0x454545, 14, 6.0, 1.05, 0.38);

    // Radial Physics Impulse + Surface-Aware Castle Multi-Hit Damage + Chain Reactions
    const chainBarrels = [];
    const chainJars = [];
    const damagedBlocks = [];

    for (const rec of this.bodies) {
      if (rec.broken) continue;
      const bp = new THREE.Vector3(rec.body.position.x, rec.body.position.y, rec.body.position.z);
      const diff = bp.clone().sub(center);
      const centerDist = diff.length();

      // Surface distance to large castle towers/walls/keeps so blasts on outer masonry walls connect reliably
      let effDist = centerDist;
      if (rec.halfExt) {
        const dx = Math.max(0, Math.abs(center.x - bp.x) - rec.halfExt.x);
        const dy = Math.max(0, Math.abs(center.y - bp.y) - rec.halfExt.y);
        const dz = Math.max(0, Math.abs(center.z - bp.z) - rec.halfExt.z);
        effDist = Math.hypot(dx, dy, dz);
      }

      if (effDist < radius) {
        const dir = centerDist > 0.05 ? diff.normalize() : new THREE.Vector3(0, 1, 0);
        if (rec.body.type !== CANNON.Body.STATIC) {
          rec.body.wakeUp();
          const falloff = 1 - effDist / radius;
          const imp = new CANNON.Vec3(
            dir.x * forceMag * falloff,
            (dir.y * 0.6 + 0.85) * forceMag * falloff,
            dir.z * forceMag * falloff
          );
          rec.body.applyImpulse(imp);
        }

        if (rec.type === 'barrel' && effDist < radius * 0.85) {
          chainBarrels.push(rec);
        } else if (rec.type === 'jar' && effDist < radius * 0.78) {
          chainJars.push(rec);
        } else if (rec.type !== 'jar' && rec.type !== 'barrel' && effDist < radius * 0.76) {
          const dmg = effDist < radius * 0.42 ? blastDmg : 1;
          damagedBlocks.push({ rec, dmg, bp, dir });
        }
      }
    }

    for (const db of damagedBlocks) {
      this.damageStructureBlock(db.rec, db.dmg, db.bp, db.dir, true);
    }

    // Stagger chain reactions slightly for dramatic cascade (guarded by matchEpoch!)
    const epoch = this.matchEpoch || 0;
    chainJars.forEach((j, idx) => {
      setTimeout(() => {
        if (epoch === this.matchEpoch && !j.broken) this.shatterJar(j);
      }, 60 + idx * 45);
    });
    chainBarrels.forEach((b, idx) => {
      setTimeout(() => {
        if (epoch === this.matchEpoch && !b.broken) this.detonateBarrel(b);
      }, 140 + idx * 80);
    });
  }

  spawnSplashPuddle(x, z, y, colorHex) {
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.18,
      alphaMap: this.textures.splashAlpha,
      transparent: true,
      opacity: 0.92,
      roughness: 0.12,
      metalness: 0.1,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = Math.random() * Math.PI * 2;
    mesh.position.set(x, y + this.puddles.length * 0.002, z);
    mesh.scale.setScalar(0.12);
    this.vfxGroup.add(mesh);
    this.puddles.push({ mesh, targetScale: 0.85 + Math.random() * 0.55, age: 0 });
  }

  spawnBurstParticles(pos, colorHex, count, speed, maxLife, size, glossy = false) {
    const geo = glossy ? new THREE.SphereGeometry(size, 7, 6) : new THREE.DodecahedronGeometry(size, 0);
    const mat = glossy
      ? new THREE.MeshStandardMaterial({
          color: colorHex,
          roughness: 0.1,
          metalness: 0.08,
          emissive: colorHex,
          emissiveIntensity: 0.25,
        })
      : new THREE.MeshBasicMaterial({ color: colorHex });

    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.copy(pos);
      this.vfxGroup.add(m);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.85;
      const sp = speed * (0.35 + Math.random() * 0.85);
      this.particles.push({
        mesh: m,
        vx: Math.sin(phi) * Math.cos(theta) * sp,
        vy: Math.cos(phi) * sp * 0.9 + 2.5,
        vz: Math.sin(phi) * Math.sin(theta) * sp,
        life: 0,
        maxLife: maxLife * (0.7 + Math.random() * 0.5),
        rotSpeed: (Math.random() - 0.5) * 10,
        gravity: glossy ? -19 : -12,
      });
    }
  }

  shakeScreen(intensity, duration) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  getTotalAmmo() {
    return AMMO_ORDER.reduce((sum, k) => sum + (this.ammo[k] || 0), 0);
  }

  emitHud() {
    if (!this.cb.onHudUpdate) return;
    this.cb.onHudUpdate({
      level: this.levelData.level,
      match: this.levelData.match,
      hardMode: this.levelData.hardMode,
      structureType: this.levelData.structureType,
      nameAr: this.levelData.nameAr,
      nameEn: this.levelData.nameEn,
      biome: BIOMES[this.levelData.biome],
      cannonSpec: this.cannonSpec,
      ammo: { ...this.ammo },
      totalAmmo: this.getTotalAmmo(),
      selectedAmmo: this.selectedAmmo,
      targetsLeft: this.targetsLeft,
      totalTargets: this.totalTargets,
      score: this.score,
      shotsFired: this.shotsFired,
    });
  }

  computeStars() {
    const remaining = this.getTotalAmmo();
    if (this.shotsFired <= 2 || remaining >= 3) return 3;
    if (remaining >= 1) return 2;
    return 1;
  }

  animate(now) {
    requestAnimationFrame(this.animate);
    const rawDt = Math.min((now - this.lastFrameTime) / 1000, 0.05);
    this.lastFrameTime = now;

    // Slow Motion Factor
    let timeScale = 1.0;
    if (this.slowMoTimer > 0) {
      this.slowMoTimer -= rawDt;
      timeScale = 0.3;
    }
    const dt = rawDt * timeScale;

    // Step Physics World
    if (this.world && this.state !== 'menu') {
      this.world.step(1 / 60, dt, 3);
      this.flushPendingRemovals();
    }

    // Sync Castle Bodies, Masonry Impact Shudder & Toppled Upper Towers
    for (const rec of this.bodies) {
      if (rec.broken) continue;
      rec.mesh.position.copy(rec.body.position);
      rec.mesh.quaternion.copy(rec.body.quaternion);

      if (rec.shudder > 0) {
        rec.shudder = Math.max(0, rec.shudder - rawDt);
        const amp = (rec.shudder / 0.24) * 0.085;
        const osc = Math.sin(now * 0.095);
        rec.mesh.position.x += rec.shudderDir.x * amp * osc;
        rec.mesh.position.z += rec.shudderDir.z * amp * osc;
        rec.mesh.rotation.z += rec.shudderDir.x * amp * 0.45 * osc;
        rec.mesh.rotation.x -= rec.shudderDir.z * amp * 0.45 * osc;
      }

      if (rec.type === 'barrel') {
        const spark = rec.mesh.getObjectByName('fuse_spark');
        if (spark) {
          spark.scale.setScalar(0.85 + 0.35 * Math.sin(now * 0.02));
        }
      }

      if (rec.isTarget && rec.released) {
        rec.releasedAge = (rec.releasedAge || 0) + dt;
        if (rec.body.position.y < PLATFORM_TOP - 0.35 || rec.releasedAge > 1.25) {
          this.shatterStructureBlock(rec, new THREE.Vector3(0, -1, 0));
          continue;
        }
      }

      if (rec.type === 'jar') {
        if (rec.body.position.y < PLATFORM_TOP - 0.55) {
          this.shatterJar(rec);
        }
      }
    }

    // Sync Physical 3D Stone Rubble Chunks
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      d.life += rawDt;
      if (d.life >= d.maxLife || d.body.position.y < -3.5) {
        this.levelGroup.remove(d.mesh);
        this.queueRemoveBody(d.body);
        this.debris.splice(i, 1);
        continue;
      }
      d.mesh.position.copy(d.body.position);
      d.mesh.quaternion.copy(d.body.quaternion);
      const rem = d.maxLife - d.life;
      if (rem < 0.6) {
        d.mesh.scale.setScalar(Math.max(0.05, rem / 0.6));
      }
    }

    // Sync Projectiles & Trails
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.age += dt;
      p.mesh.position.copy(p.body.position);
      p.mesh.quaternion.copy(p.body.quaternion);

      if (p.ammoType === 'bomb' && Math.random() < 0.65) {
        this.spawnBurstParticles(p.mesh.position, 0xff8822, 1, 1.5, 0.25, 0.14);
      } else if ((p.ammoType === 'cluster' || p.ammoType === 'bomblet') && Math.random() < 0.65) {
        this.spawnBurstParticles(p.mesh.position, 0x35f088, 1, 1.3, 0.24, 0.12);
      } else if (p.ammoType === 'mega' && Math.random() < 0.8) {
        this.spawnBurstParticles(p.mesh.position, 0xc86bff, 2, 2.0, 0.32, 0.16);
      }

      if (p.age > 5.5 || p.body.position.y < -4 || Math.abs(p.body.position.z) > 40) {
        this.removeProjectile(p);
      }
    }

    // Update Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life += rawDt;
      if (pt.life >= pt.maxLife) {
        this.vfxGroup.remove(pt.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      pt.vy += pt.gravity * dt;
      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y += pt.vy * dt;
      pt.mesh.position.z += pt.vz * dt;
      if (pt.mesh.position.y < 0.08) {
        pt.mesh.position.y = 0.08;
        pt.vy *= -0.35;
        pt.vx *= 0.65;
        pt.vz *= 0.65;
      }
      pt.mesh.rotation.x += pt.rotSpeed * dt;
      pt.mesh.rotation.y += pt.rotSpeed * dt;
      const frac = 1 - pt.life / pt.maxLife;
      pt.mesh.scale.setScalar(Math.max(0.01, frac));
    }

    // Animate Spreading Liquid Splash Puddles
    for (const pd of this.puddles) {
      pd.age += rawDt;
      const t = Math.min(1, pd.age / 0.28);
      const eased = 1 - Math.pow(1 - t, 3);
      pd.mesh.scale.setScalar(0.12 + (pd.targetScale - 0.12) * eased);
    }

    // Animate Shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.age += rawDt;
      if (sw.age >= sw.maxAge) {
        this.vfxGroup.remove(sw.mesh);
        this.shockwaves.splice(i, 1);
        continue;
      }
      const f = sw.age / sw.maxAge;
      sw.mesh.scale.setScalar(1 + f * sw.maxScale);
      sw.mesh.material.opacity = (1 - f) * 0.88;
    }

    // Realistic Cannon Recoil: barrel slide + carriage kickback + spoked wheel rotation!
    if (this.cannonRecoil > 0) {
      this.cannonRecoil = Math.max(0, this.cannonRecoil - rawDt * 3.6);
      const kick = Math.sin(Math.min(1, this.cannonRecoil) * Math.PI);
      this.cannonBarrelGroup.position.z = kick * 0.52;
      if (this.cannonCarriage) {
        const rollZ = kick * 0.24;
        this.cannonCarriage.position.z = rollZ;
        this.cannonCarriage.rotation.x = kick * 0.065;
        const wheelR = this.cannonSpec ? this.cannonSpec.wheelRadius : 0.55;
        const wheelRot = rollZ / Math.max(0.3, wheelR);
        for (const w of this.cannonWheels) {
          w.rotation.x = wheelRot;
        }
      }
    } else if (this.cannonCarriage && this.cannonCarriage.position.z !== 0) {
      this.cannonBarrelGroup.position.z = 0;
      this.cannonCarriage.position.z = 0;
      this.cannonCarriage.rotation.x = 0;
      for (const w of this.cannonWheels) w.rotation.x = 0;
    }

    // Live Flickering Fuse Spark (Levels 1..20) & Pulsing Molten Power Rings (Levels 30..50)
    if (this.cannonFuseSpark) {
      const f = 0.78 + 0.42 * Math.sin(now * 0.028) + 0.15 * Math.cos(now * 0.067);
      this.cannonFuseSpark.scale.setScalar(f);
    }
    if (this.cannonGlowMeshes && this.cannonGlowMeshes.length > 0) {
      const pulse = 1.15 + 0.55 * Math.sin(now * 0.0065);
      const mat = this.cannonGlowMeshes[0].material;
      if (mat && mat.emissiveIntensity !== undefined) {
        mat.emissiveIntensity = pulse;
      }
    }

    if (this.muzzleLight.intensity > 0) {
      this.muzzleLight.intensity = Math.max(0, this.muzzleLight.intensity - rawDt * 38);
    }

    // Pulse Aim Arc when aiming
    if (this.isAiming) {
      this.orientCannonAndArc();
      this.targetReticle.rotation.z += rawDt * 2.4;
    }

    // Combo timer decay
    if (this.comboTimer > 0) {
      this.comboTimer -= rawDt;
      if (this.comboTimer <= 0) this.comboCount = 0;
    }

    // Win / Lose Timers
    if (this.state === 'won' && this.winDelayTimer > 0) {
      this.winDelayTimer -= rawDt;
      if (this.winDelayTimer <= 0) {
        const stars = this.computeStars();
        this.sound.playVictory();
        if (this.cb.onLevelComplete) {
          this.cb.onLevelComplete({
            level: this.levelData.level,
            match: this.levelData.match,
            stars,
            score: this.score + this.getTotalAmmo() * 300,
            oneShot: this.shotsFired === 1,
          });
        }
      }
    } else if (this.state === 'settling') {
      this.settleTimer -= rawDt;
      if (this.settleTimer <= 0 && this.targetsLeft > 0) {
        this.state = 'lost';
        this.sound.playDefeat();
        if (this.cb.onLevelFailed) {
          this.cb.onLevelFailed({
            level: this.levelData.level,
            match: this.levelData.match,
            targetsLeft: this.targetsLeft,
          });
        }
      }
    }

    // Smooth Camera Position + Menu Scenic Orbit + Peek + Screen Shake
    this.peekAngle += (this.targetPeekAngle - this.peekAngle) * Math.min(1, rawDt * 6);
    const orbitAngle = this.state === 'menu' ? Math.sin(now * 0.00045) * 0.32 : this.peekAngle;

    const camR = this.baseCamPos.z;
    let cx = Math.sin(orbitAngle) * camR;
    let cy = this.baseCamPos.y;
    let cz = Math.cos(orbitAngle) * camR;

    if (this.shakeTime > 0) {
      this.shakeTime -= rawDt;
      const mag = this.shakeIntensity * (this.shakeTime > 0 ? 1 : 0);
      cx += (Math.random() - 0.5) * mag * 2;
      cy += (Math.random() - 0.5) * mag * 2;
    }

    this.camera.position.set(cx, cy, cz);
    this.camera.lookAt(this.baseCamLook);

    this.renderer.render(this.scene, this.camera);
  }
}
