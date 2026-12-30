import * as THREE from '../vendor/three.module.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext('2d') };
}

function finalizeTexture(canvas, repeatX = 1, repeatY = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

// Seeded noise helper for crisp repeatable surface grain
function seededRand(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function createTextureLibrary() {
  const lib = {};

  // 1. Carved Arabian Sandstone Brick + Bump
  {
    const { c, ctx } = makeCanvas(512, 512);
    const { c: bc, ctx: bctx } = makeCanvas(512, 512);
    const rand = seededRand(101);

    ctx.fillStyle = '#d4a66a';
    ctx.fillRect(0, 0, 512, 512);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, 512, 512);

    const rows = 4;
    const rowH = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const cols = 2;
      const colW = 512 / cols;
      const offset = (r % 2) * (colW * 0.5);
      for (let col = -1; col <= cols; col++) {
        const x = col * colW + offset;
        const y = r * rowH;
        const shade = Math.floor((rand() - 0.5) * 26);
        const R = Math.min(255, Math.max(0, 222 + shade));
        const G = Math.min(255, Math.max(0, 178 + shade));
        const B = Math.min(255, Math.max(0, 118 + shade));

        // Brick body
        ctx.fillStyle = `rgb(${R},${G},${B})`;
        ctx.fillRect(x + 5, y + 5, colW - 10, rowH - 10);

        // Bevel highlight top/left
        ctx.fillStyle = 'rgba(255,244,218,0.35)';
        ctx.fillRect(x + 5, y + 5, colW - 10, 7);
        ctx.fillRect(x + 5, y + 5, 7, rowH - 10);

        // Bevel shadow bottom/right
        ctx.fillStyle = 'rgba(110,68,26,0.32)';
        ctx.fillRect(x + 5, y + rowH - 12, colW - 10, 7);
        ctx.fillRect(x + colW - 12, y + 5, 7, rowH - 10);

        // Mortar in bump map
        bctx.fillStyle = '#d8d8d8';
        bctx.fillRect(x + 6, y + 6, colW - 12, rowH - 12);
        bctx.strokeStyle = '#303030';
        bctx.lineWidth = 8;
        bctx.strokeRect(x + 2, y + 2, colW - 4, rowH - 4);
      }
    }

    // Subtle sandstone speckle
    for (let i = 0; i < 4500; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const s = 1 + rand() * 2.5;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,245,220,0.16)' : 'rgba(120,76,32,0.14)';
      ctx.fillRect(x, y, s, s);
      bctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)';
      bctx.fillRect(x, y, s, s);
    }

    lib.sandstoneMap = finalizeTexture(c, 1, 1, true);
    lib.sandstoneBump = finalizeTexture(bc, 1, 1, false);
  }

  // 2. Fortress Grey/Carved Castle Stone (cool grey-blue stone blocks like Splash Buster + fortress pillars)
  {
    const { c, ctx } = makeCanvas(512, 512);
    const { c: bc, ctx: bctx } = makeCanvas(512, 512);
    const rand = seededRand(202);

    const grad = ctx.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, '#9ba6b4');
    grad.addColorStop(0.5, '#8692a1');
    grad.addColorStop(1, '#717d8c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
    bctx.fillStyle = '#999999';
    bctx.fillRect(0, 0, 512, 512);

    // Chiseled edge border
    ctx.strokeStyle = 'rgba(235,245,255,0.35)';
    ctx.lineWidth = 14;
    ctx.strokeRect(12, 12, 488, 488);
    ctx.strokeStyle = 'rgba(42,50,62,0.4)';
    ctx.lineWidth = 10;
    ctx.strokeRect(4, 4, 504, 504);

    // Subtle stone cracks & grain
    for (let i = 0; i < 3500; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const sz = 1 + rand() * 3;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(30,38,48,0.15)';
      ctx.fillRect(x, y, sz, sz);
      bctx.fillStyle = rand() > 0.5 ? 'rgba(230,230,230,0.18)' : 'rgba(50,50,50,0.18)';
      bctx.fillRect(x, y, sz, sz);
    }

    // Carved arabesque diamond center emblem
    ctx.save();
    ctx.translate(256, 256);
    ctx.strokeStyle = 'rgba(218,185,112,0.45)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, -90);
    ctx.lineTo(90, 0);
    ctx.lineTo(0, 90);
    ctx.lineTo(-90, 0);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    lib.stoneMap = finalizeTexture(c, 1, 1, true);
    lib.stoneBump = finalizeTexture(bc, 1, 1, false);
  }

  // 3. Dark Basalt Royal Stone (for volcanic / night biomes)
  {
    const { c, ctx } = makeCanvas(512, 512);
    const rand = seededRand(303);
    ctx.fillStyle = '#474c5c';
    ctx.fillRect(0, 0, 512, 512);
    for (let r = 0; r < 4; r++) {
      for (let col = 0; col < 2; col++) {
        const x = col * 256 + (r % 2) * 128 - 64;
        const y = r * 128;
        ctx.fillStyle = `rgb(${68 + Math.floor(rand() * 24)},${72 + Math.floor(rand() * 24)},${88 + Math.floor(rand() * 24)})`;
        ctx.fillRect(x + 5, y + 5, 246, 118);
        ctx.strokeStyle = 'rgba(230,178,76,0.28)';
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 12, y + 12, 232, 104);
      }
    }
    lib.basaltMap = finalizeTexture(c, 1, 1, true);
  }

  // 4. Wood Bark (for cedar logs) + Bump
  {
    const { c, ctx } = makeCanvas(512, 512);
    const { c: bc, ctx: bctx } = makeCanvas(512, 512);
    const rand = seededRand(404);

    ctx.fillStyle = '#7c4e2a';
    ctx.fillRect(0, 0, 512, 512);
    bctx.fillStyle = '#777777';
    bctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 160; i++) {
      const x = rand() * 512;
      const w = 4 + rand() * 14;
      const dark = rand() > 0.45;
      ctx.fillStyle = dark ? 'rgba(56,30,12,0.45)' : 'rgba(162,110,64,0.35)';
      ctx.fillRect(x, 0, w, 512);
      bctx.fillStyle = dark ? 'rgba(30,30,30,0.5)' : 'rgba(220,220,220,0.4)';
      bctx.fillRect(x, 0, w, 512);
    }
    // Horizontal bark fissures
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = 'rgba(42,22,8,0.4)';
      ctx.fillRect(rand() * 512, rand() * 512, 12 + rand() * 28, 3);
    }
    lib.barkMap = finalizeTexture(c, 1, 1, true);
    lib.barkBump = finalizeTexture(bc, 1, 1, false);
  }

  // 5. Cut Log End-Grain (rings)
  {
    const { c, ctx } = makeCanvas(256, 256);
    ctx.fillStyle = '#5e3819';
    ctx.fillRect(0, 0, 256, 256);
    ctx.beginPath();
    ctx.arc(128, 128, 122, 0, Math.PI * 2);
    ctx.fillStyle = '#d9b17b';
    ctx.fill();

    for (let r = 110; r > 10; r -= 11) {
      ctx.beginPath();
      ctx.arc(128, 128, r, 0, Math.PI * 2);
      ctx.strokeStyle = r % 22 === 0 ? 'rgba(130,82,42,0.55)' : 'rgba(176,125,70,0.45)';
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    // Radial cracks
    ctx.strokeStyle = 'rgba(92,52,22,0.55)';
    ctx.lineWidth = 3;
    for (let a = 0; a < 5; a++) {
      const ang = a * 1.25 + 0.3;
      ctx.beginPath();
      ctx.moveTo(128, 128);
      ctx.lineTo(128 + Math.cos(ang) * 95, 128 + Math.sin(ang) * 95);
      ctx.stroke();
    }
    lib.logEndMap = finalizeTexture(c, 1, 1, true);
  }

  // 6. Cedar Timber Plank (for fortress beams & bridges)
  {
    const { c, ctx } = makeCanvas(512, 256);
    const rand = seededRand(606);
    ctx.fillStyle = '#b4783e';
    ctx.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 90; i++) {
      const y = rand() * 256;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(225,175,112,0.28)' : 'rgba(96,54,20,0.28)';
      ctx.fillRect(0, y, 512, 2 + rand() * 5);
    }
    // Iron rivets on ends
    ctx.fillStyle = '#3c3f46';
    for (const rx of [26, 486]) {
      for (const ry of [38, 218]) {
        ctx.beginPath();
        ctx.arc(rx, ry, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#8b93a0';
        ctx.beginPath();
        ctx.arc(rx - 3, ry - 3, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#3c3f46';
      }
    }
    ctx.strokeStyle = 'rgba(65,36,12,0.5)';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 504, 248);
    lib.plankMap = finalizeTexture(c, 1, 1, true);
  }

  // 7. Gunpowder / TNT Barrel
  {
    const { c, ctx } = makeCanvas(512, 512);
    ctx.fillStyle = '#b9261f';
    ctx.fillRect(0, 0, 512, 512);

    // Vertical crimson wood staves
    for (let x = 0; x < 512; x += 32) {
      ctx.fillStyle = x % 64 === 0 ? 'rgba(255,110,80,0.16)' : 'rgba(65,8,8,0.28)';
      ctx.fillRect(x, 0, 28, 512);
      ctx.fillStyle = 'rgba(40,4,4,0.65)';
      ctx.fillRect(x + 28, 0, 4, 512);
    }
    // Dark iron bands top & bottom
    for (const y of [40, 430]) {
      const g = ctx.createLinearGradient(0, y, 0, y + 42);
      g.addColorStop(0, '#5a606c');
      g.addColorStop(0.5, '#2b2e35');
      g.addColorStop(1, '#1a1c21');
      ctx.fillStyle = g;
      ctx.fillRect(0, y, 512, 42);
      ctx.fillStyle = '#d4aa4c';
      for (let rx = 24; rx < 512; rx += 64) {
        ctx.beginPath();
        ctx.arc(rx, y + 21, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Bright Gold Caution Band + Flame/TNT Emblem in middle
    ctx.fillStyle = '#f5be36';
    ctx.fillRect(0, 194, 512, 124);
    ctx.fillStyle = '#24140e';
    ctx.fillRect(0, 188, 512, 8);
    ctx.fillRect(0, 316, 512, 8);

    ctx.fillStyle = '#1f100b';
    ctx.font = 'bold 78px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TNT', 128, 258);
    ctx.fillText('TNT', 384, 258);

    lib.barrelMap = finalizeTexture(c, 1, 1, true);
  }

  // 8. Ornate Arabian Dome Mosaic
  {
    const { c, ctx } = makeCanvas(512, 256);
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#f4c84a');
    grad.addColorStop(0.45, '#d67428');
    grad.addColorStop(1, '#8c2d23');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Geometric diamond tiles
    ctx.strokeStyle = 'rgba(255,236,168,0.65)';
    ctx.lineWidth = 4;
    for (let y = 0; y < 256; y += 32) {
      for (let x = 0; x < 512; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x + 16, y);
        ctx.lineTo(x + 32, y + 16);
        ctx.lineTo(x + 16, y + 32);
        ctx.lineTo(x, y + 16);
        ctx.closePath();
        ctx.stroke();
      }
    }
    // Turquoise rim band
    ctx.fillStyle = '#1d8a8a';
    ctx.fillRect(0, 220, 512, 36);
    ctx.fillStyle = '#f4cb59';
    ctx.fillRect(0, 214, 512, 8);
    lib.domeMap = finalizeTexture(c, 2, 1, true);
  }

  // 9. Courtyard Cobblestone Ground + Bump
  {
    const { c, ctx } = makeCanvas(512, 512);
    const { c: bc, ctx: bctx } = makeCanvas(512, 512);
    const rand = seededRand(909);

    ctx.fillStyle = '#9e886c';
    ctx.fillRect(0, 0, 512, 512);
    bctx.fillStyle = '#404040';
    bctx.fillRect(0, 0, 512, 512);

    const grid = 6;
    const cell = 512 / grid;
    for (let r = 0; r < grid; r++) {
      for (let col = 0; col < grid; col++) {
        const cx = col * cell + (r % 2) * (cell * 0.45);
        const cy = r * cell;
        const v = Math.floor((rand() - 0.5) * 32);
        ctx.fillStyle = `rgb(${176 + v},${154 + v},${124 + v})`;
        ctx.beginPath();
        ctx.roundRect((cx % 512) + 4, cy + 4, cell - 8, cell - 8, 12);
        ctx.fill();

        bctx.fillStyle = `rgb(${180 + v},${180 + v},${180 + v})`;
        bctx.beginPath();
        bctx.roundRect((cx % 512) + 5, cy + 5, cell - 10, cell - 10, 12);
        bctx.fill();
      }
    }
    lib.groundMap = finalizeTexture(c, 5, 5, true);
    lib.groundBump = finalizeTexture(bc, 5, 5, false);
  }

  // 10. Ornate Cannon Bronze + Gold Filigree
  {
    const { c, ctx } = makeCanvas(512, 256);
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#8e5d3c');
    grad.addColorStop(0.5, '#b87d50');
    grad.addColorStop(1, '#6b442b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Golden Arabian filigree bands
    ctx.strokeStyle = '#ffd966';
    ctx.lineWidth = 8;
    ctx.beginPath();
    for (let x = 0; x < 512; x += 42) {
      ctx.moveTo(x, 128);
      ctx.quadraticCurveTo(x + 21, 78, x + 42, 128);
      ctx.quadraticCurveTo(x + 21, 178, x, 128);
    }
    ctx.stroke();

    lib.cannonMap = finalizeTexture(c, 1, 1, true);
  }

  // 11. Glossy Splash Puddle Texture (organic splat alpha)
  {
    const { c, ctx } = makeCanvas(256, 256);
    const rand = seededRand(1111);
    ctx.clearRect(0, 0, 256, 256);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(128, 128, 62, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + (rand() - 0.5) * 0.3;
      const d = 42 + rand() * 52;
      const r = 14 + rand() * 24;
      ctx.beginPath();
      ctx.arc(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Outer micro droplets
    for (let i = 0; i < 14; i++) {
      const a = rand() * Math.PI * 2;
      const d = 88 + rand() * 28;
      ctx.beginPath();
      ctx.arc(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 4 + rand() * 8, 0, Math.PI * 2);
      ctx.fill();
    }
    lib.splashAlpha = finalizeTexture(c, 1, 1, false);
  }

  // 12. Pitted Cast Iron (Levels 1-12 realistic rough foundry iron + bump)
  {
    const { c, ctx } = makeCanvas(512, 512);
    const { c: bc, ctx: bctx } = makeCanvas(512, 512);
    const rand = seededRand(1212);

    const grad = ctx.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, '#444850');
    grad.addColorStop(0.5, '#30343b');
    grad.addColorStop(1, '#23262c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, 512, 512);

    // Subtle foundry pits & soot streaks
    for (let i = 0; i < 4800; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const sz = 1 + rand() * 3.2;
      const light = rand() > 0.54;
      ctx.fillStyle = light ? 'rgba(130,138,150,0.14)' : 'rgba(10,12,15,0.28)';
      ctx.fillRect(x, y, sz, sz);
      bctx.fillStyle = light ? 'rgba(215,215,215,0.25)' : 'rgba(30,30,30,0.32)';
      bctx.fillRect(x, y, sz, sz);
    }
    // Subtle forged lathe rings
    for (let y = 0; y < 512; y += 16) {
      ctx.fillStyle = 'rgba(255,255,255,0.03)';
      ctx.fillRect(0, y, 512, 2);
      bctx.fillStyle = 'rgba(200,200,200,0.08)';
      bctx.fillRect(0, y, 512, 2);
    }
    lib.castIronMap = finalizeTexture(c, 1, 1, true);
    lib.castIronBump = finalizeTexture(bc, 1, 1, false);
  }

  // 13. Brushed Forged Gunmetal Steel + Rivet Seams (Levels 21-37 Heavy Siege)
  {
    const { c, ctx } = makeCanvas(512, 512);
    const { c: bc, ctx: bctx } = makeCanvas(512, 512);
    const rand = seededRand(1313);

    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#5a6370');
    grad.addColorStop(0.35, '#3c434f');
    grad.addColorStop(0.7, '#4c5462');
    grad.addColorStop(1, '#2b303a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, 512, 512);

    // Fine brushed steel horizontal lathe streaks
    for (let i = 0; i < 650; i++) {
      const y = rand() * 512;
      const a = 0.04 + rand() * 0.08;
      ctx.fillStyle = rand() > 0.5 ? `rgba(210,224,242,${a})` : `rgba(18,22,28,${a})`;
      ctx.fillRect(0, y, 512, 1 + rand() * 1.5);
      bctx.fillStyle = rand() > 0.5 ? 'rgba(180,180,180,0.12)' : 'rgba(70,70,70,0.12)';
      bctx.fillRect(0, y, 512, 1.5);
    }
    // Machined panel seams & steel rivets
    for (const y of [96, 256, 416]) {
      ctx.fillStyle = 'rgba(15,18,24,0.65)';
      ctx.fillRect(0, y, 512, 5);
      bctx.fillStyle = '#252525';
      bctx.fillRect(0, y, 512, 5);
      for (let rx = 24; rx < 512; rx += 48) {
        ctx.fillStyle = '#8894a6';
        ctx.beginPath();
        ctx.arc(rx, y + 14, 5, 0, Math.PI * 2);
        ctx.fill();
        bctx.fillStyle = '#ececec';
        bctx.beginPath();
        bctx.arc(rx, y + 14, 5, 0, Math.PI * 2);
        bctx.fill();
      }
    }
    lib.forgedSteelMap = finalizeTexture(c, 1, 1, true);
    lib.forgedSteelBump = finalizeTexture(bc, 1, 1, false);
  }

  // 14. Imperial Damascus Obsidian-Steel with Fine Gold Engravings (Levels 38-50)
  {
    const { c, ctx } = makeCanvas(512, 512);
    const { c: bc, ctx: bctx } = makeCanvas(512, 512);
    const rand = seededRand(1414);

    const grad = ctx.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, '#2a2e38');
    grad.addColorStop(0.5, '#1c1f28');
    grad.addColorStop(1, '#312c38');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
    bctx.fillStyle = '#757575';
    bctx.fillRect(0, 0, 512, 512);

    // Damascus wave ripples
    ctx.strokeStyle = 'rgba(130,145,175,0.14)';
    ctx.lineWidth = 2;
    bctx.strokeStyle = 'rgba(180,180,180,0.2)';
    bctx.lineWidth = 2;
    for (let y = 0; y < 512; y += 12) {
      ctx.beginPath();
      bctx.beginPath();
      for (let x = 0; x <= 512; x += 16) {
        const wy = y + Math.sin(x * 0.035 + y * 0.04) * 5;
        if (x === 0) {
          ctx.moveTo(x, wy);
          bctx.moveTo(x, wy);
        } else {
          ctx.lineTo(x, wy);
          bctx.lineTo(x, wy);
        }
      }
      ctx.stroke();
      bctx.stroke();
    }

    // Ornate inlaid gold geometric arabesque bands
    for (const bandY of [110, 256, 402]) {
      ctx.strokeStyle = 'rgba(244,196,74,0.88)';
      ctx.lineWidth = 4;
      bctx.strokeStyle = '#f0f0f0';
      bctx.lineWidth = 4;
      ctx.beginPath();
      bctx.beginPath();
      for (let x = 0; x < 512; x += 32) {
        ctx.moveTo(x, bandY);
        ctx.lineTo(x + 16, bandY - 14);
        ctx.lineTo(x + 32, bandY);
        ctx.lineTo(x + 16, bandY + 14);
        ctx.closePath();

        bctx.moveTo(x, bandY);
        bctx.lineTo(x + 16, bandY - 14);
        bctx.lineTo(x + 32, bandY);
        bctx.lineTo(x + 16, bandY + 14);
        bctx.closePath();
      }
      ctx.stroke();
      bctx.stroke();
    }

    // Subtle metallic speckle
    for (let i = 0; i < 1500; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,215,120,0.06)' : 'rgba(0,0,0,0.16)';
      ctx.fillRect(rand() * 512, rand() * 512, 2, 2);
    }

    lib.imperialMetalMap = finalizeTexture(c, 1, 1, true);
    lib.imperialMetalBump = finalizeTexture(bc, 1, 1, false);
  }

  // 15. Aged Heavy Oak Artillery Carriage Wood + Bump
  {
    const { c, ctx } = makeCanvas(512, 512);
    const { c: bc, ctx: bctx } = makeCanvas(512, 512);
    const rand = seededRand(1515);

    ctx.fillStyle = '#5e3c22';
    ctx.fillRect(0, 0, 512, 512);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 240; i++) {
      const y = rand() * 512;
      const h = 1.5 + rand() * 5;
      const dark = rand() > 0.48;
      ctx.fillStyle = dark ? 'rgba(34,18,7,0.34)' : 'rgba(138,94,54,0.22)';
      ctx.fillRect(0, y, 512, h);
      bctx.fillStyle = dark ? 'rgba(42,42,42,0.35)' : 'rgba(195,195,195,0.28)';
      bctx.fillRect(0, y, 512, h);
    }
    // Plank join lines
    for (const py of [128, 256, 384]) {
      ctx.fillStyle = 'rgba(24,12,4,0.6)';
      ctx.fillRect(0, py, 512, 4);
      bctx.fillStyle = '#202020';
      bctx.fillRect(0, py, 512, 4);
    }

    lib.agedWoodMap = finalizeTexture(c, 1, 1, true);
    lib.agedWoodBump = finalizeTexture(bc, 1, 1, false);
  }

  // 16. Equirectangular Studio/Sky Environment Reflection Map (makes cast iron, steel, chrome & gold gleam realistically!)
  {
    const { c, ctx } = makeCanvas(256, 128);
    const sky = ctx.createLinearGradient(0, 0, 0, 128);
    sky.addColorStop(0.0, '#6a96cc');
    sky.addColorStop(0.32, '#c8dff4');
    sky.addColorStop(0.48, '#fff2d2');
    sky.addColorStop(0.55, '#d6a468');
    sky.addColorStop(0.75, '#7e5c3e');
    sky.addColorStop(1.0, '#3a2d24');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 256, 128);

    // Warm sun specular highlight spot + soft studio fill streaks for curved barrel reflections
    const sunGrad = ctx.createRadialGradient(72, 34, 2, 72, 34, 34);
    sunGrad.addColorStop(0, 'rgba(255,250,230,0.98)');
    sunGrad.addColorStop(0.45, 'rgba(255,224,158,0.55)');
    sunGrad.addColorStop(1, 'rgba(255,220,150,0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, 256, 128);

    const rimGrad = ctx.createRadialGradient(196, 42, 2, 196, 42, 38);
    rimGrad.addColorStop(0, 'rgba(210,232,255,0.82)');
    rimGrad.addColorStop(1, 'rgba(180,210,255,0)');
    ctx.fillStyle = rimGrad;
    ctx.fillRect(0, 0, 256, 128);

    const envTex = new THREE.CanvasTexture(c);
    envTex.mapping = THREE.EquirectangularReflectionMapping;
    envTex.colorSpace = THREE.SRGBColorSpace;
    envTex.needsUpdate = true;
    lib.metalEnvMap = envTex;
  }

  // 16b. Medieval Castle Masonry (irregular cut stone blocks like classic storybook castles)
  //      Three tints share one block layout + bump map: grey granite, desert sandstone, dark slate.
  {
    const S = 512;
    const layoutRand = seededRand(4242);
    const rows = 6;
    const rowH = S / rows;
    const blocks = [];
    for (let r = 0; r < rows; r++) {
      let x = -layoutRand() * 60;
      while (x < S) {
        const w = 70 + layoutRand() * 75;
        blocks.push({ x, y: r * rowH, w, h: rowH, shade: layoutRand(), chip: layoutRand() });
        x += w;
      }
    }

    const drawMasonry = (base, mortar, hi, lo, seed) => {
      const { c, ctx } = makeCanvas(S, S);
      const rand = seededRand(seed);
      ctx.fillStyle = mortar;
      ctx.fillRect(0, 0, S, S);
      for (const b of blocks) {
        const k = (b.shade - 0.5) * 30;
        const R = Math.max(0, Math.min(255, base[0] + k));
        const G = Math.max(0, Math.min(255, base[1] + k));
        const B = Math.max(0, Math.min(255, base[2] + k));
        const x0 = b.x + 4, y0 = b.y + 4, w0 = b.w - 8, h0 = b.h - 8;
        ctx.fillStyle = `rgb(${R | 0},${G | 0},${B | 0})`;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x0, y0, w0, h0, 9);
        else ctx.rect(x0, y0, w0, h0);
        ctx.fill();
        // Bevel light (top-left) & shadow (bottom-right)
        ctx.fillStyle = hi;
        ctx.fillRect(x0 + 4, y0 + 2, w0 - 8, 6);
        ctx.fillRect(x0 + 2, y0 + 4, 5, h0 - 8);
        ctx.fillStyle = lo;
        ctx.fillRect(x0 + 4, y0 + h0 - 8, w0 - 8, 7);
        ctx.fillRect(x0 + w0 - 7, y0 + 4, 6, h0 - 8);
        // Occasional weathering chip / hairline crack
        if (b.chip > 0.72) {
          ctx.strokeStyle = 'rgba(30,30,34,0.45)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          let cx = x0 + w0 * (0.2 + rand() * 0.6);
          let cy = y0 + 6;
          ctx.moveTo(cx, cy);
          for (let s = 0; s < 3; s++) {
            cx += (rand() - 0.5) * 18;
            cy += h0 * 0.22;
            ctx.lineTo(cx, cy);
          }
          ctx.stroke();
        }
      }
      // Fine grain speckle
      for (let i = 0; i < 3800; i++) {
        const x = rand() * S;
        const y = rand() * S;
        const s = 1 + rand() * 2.2;
        ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.12)';
        ctx.fillRect(x, y, s, s);
      }
      return c;
    };

    lib.castleGreyMap = finalizeTexture(
      drawMasonry([150, 156, 164], '#4a4f58', 'rgba(255,255,255,0.28)', 'rgba(20,24,32,0.30)', 5101), 1, 1, true
    );
    lib.castleSandMap = finalizeTexture(
      drawMasonry([206, 176, 128], '#6e5434', 'rgba(255,246,220,0.32)', 'rgba(80,52,20,0.30)', 5102), 1, 1, true
    );
    lib.castleDarkMap = finalizeTexture(
      drawMasonry([96, 102, 116], '#2a2e36', 'rgba(220,228,240,0.20)', 'rgba(8,10,16,0.36)', 5103), 1, 1, true
    );

    // Shared bump (mortar grooves recessed)
    const { c: bc, ctx: bctx } = makeCanvas(S, S);
    bctx.fillStyle = '#2a2a2a';
    bctx.fillRect(0, 0, S, S);
    for (const b of blocks) {
      bctx.fillStyle = '#d0d0d0';
      bctx.beginPath();
      if (bctx.roundRect) bctx.roundRect(b.x + 5, b.y + 5, b.w - 10, b.h - 10, 9);
      else bctx.rect(b.x + 5, b.y + 5, b.w - 10, b.h - 10);
      bctx.fill();
    }
    lib.castleBump = finalizeTexture(bc, 1, 1, false);
  }

  // 16c. Terracotta Roof Shingles (conical tower roofs)
  {
    const { c, ctx } = makeCanvas(256, 256);
    const rand = seededRand(6161);
    ctx.fillStyle = '#7a3a16';
    ctx.fillRect(0, 0, 256, 256);
    const rowsR = 8;
    const rh = 256 / rowsR;
    for (let r = 0; r < rowsR; r++) {
      const cols = 8;
      const cw = 256 / cols;
      const off = (r % 2) * cw * 0.5;
      for (let k = -1; k <= cols; k++) {
        const x = k * cw + off;
        const y = r * rh;
        const sh = (rand() - 0.5) * 34;
        ctx.fillStyle = `rgb(${(198 + sh) | 0},${(104 + sh * 0.6) | 0},${(48 + sh * 0.3) | 0})`;
        ctx.beginPath();
        ctx.moveTo(x + 2, y);
        ctx.lineTo(x + cw - 2, y);
        ctx.lineTo(x + cw - 2, y + rh * 0.62);
        ctx.quadraticCurveTo(x + cw / 2, y + rh * 1.08, x + 2, y + rh * 0.62);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(255,214,160,0.25)';
        ctx.fillRect(x + 4, y + 2, cw - 8, 3);
      }
    }
    lib.roofTileMap = finalizeTexture(c, 1, 1, true);
  }

  // 17. Multi-Stage Structural Fracture / Crack Textures (Hit 1 = Cracked, Hit 2 = Heavy Fractures!)
  {
    const drawCracks = (ctx, severity, seed) => {
      const rand = seededRand(seed);
      const branches = severity === 1 ? 6 : 13;
      for (let b = 0; b < branches; b++) {
        let x = 90 + rand() * 332;
        let y = 70 + rand() * 372;
        // Glowing dust/stress edge on heavy damage
        if (severity >= 2) {
          ctx.strokeStyle = 'rgba(255,155,60,0.45)';
          ctx.lineWidth = 10;
          ctx.beginPath();
          ctx.moveTo(x, y);
          let gx = x, gy = y;
          for (let s = 0; s < 5; s++) {
            gx += (rand() - 0.5) * 95;
            gy += (rand() - 0.5) * 95;
            ctx.lineTo(gx, gy);
          }
          ctx.stroke();
        }
        ctx.strokeStyle = severity === 1 ? 'rgba(18,16,14,0.86)' : 'rgba(10,8,8,0.96)';
        ctx.lineWidth = severity === 1 ? 5.5 : 8.5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let s = 0; s < 6; s++) {
          x += (rand() - 0.5) * 110;
          y += (rand() - 0.5) * 110;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      // Darken damaged stone slightly
      ctx.fillStyle = severity === 1 ? 'rgba(22,16,12,0.14)' : 'rgba(28,12,8,0.28)';
      ctx.fillRect(0, 0, 512, 512);
    };

    const cloneWithCracks = (srcTex, severity, seed) => {
      const { c, ctx } = makeCanvas(512, 512);
      ctx.drawImage(srcTex.image, 0, 0, 512, 512);
      drawCracks(ctx, severity, seed);
      return finalizeTexture(c, 1, 1, true);
    };

    lib.sandstoneCrack1 = cloneWithCracks(lib.sandstoneMap, 1, 1701);
    lib.sandstoneCrack2 = cloneWithCracks(lib.sandstoneMap, 2, 1702);
    lib.stoneCrack1 = cloneWithCracks(lib.stoneMap, 1, 1703);
    lib.stoneCrack2 = cloneWithCracks(lib.stoneMap, 2, 1704);
    lib.basaltCrack1 = cloneWithCracks(lib.basaltMap, 1, 1705);
    lib.basaltCrack2 = cloneWithCracks(lib.basaltMap, 2, 1706);
    lib.castleGreyCrack1 = cloneWithCracks(lib.castleGreyMap, 1, 1711);
    lib.castleGreyCrack2 = cloneWithCracks(lib.castleGreyMap, 2, 1712);
    lib.castleSandCrack1 = cloneWithCracks(lib.castleSandMap, 1, 1713);
    lib.castleSandCrack2 = cloneWithCracks(lib.castleSandMap, 2, 1714);
    lib.castleDarkCrack1 = cloneWithCracks(lib.castleDarkMap, 1, 1715);
    lib.castleDarkCrack2 = cloneWithCracks(lib.castleDarkMap, 2, 1716);
  }

  // 18. Royal Arabian Fortress War Pennant Texture (Crimson & Gold Crescent/Diamond)
  {
    const { c, ctx } = makeCanvas(256, 128);
    const grad = ctx.createLinearGradient(0, 0, 256, 0);
    grad.addColorStop(0, '#9e1924');
    grad.addColorStop(0.55, '#c9232f');
    grad.addColorStop(1, '#7a111a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 128);

    // Gold border trim
    ctx.fillStyle = '#f2c144';
    ctx.fillRect(0, 0, 256, 12);
    ctx.fillRect(0, 116, 256, 12);

    // Golden 8-point star emblem in center
    ctx.save();
    ctx.translate(105, 64);
    ctx.fillStyle = '#ffd966';
    for (let r = 0; r < 2; r++) {
      ctx.save();
      ctx.rotate(r * (Math.PI / 4));
      ctx.fillRect(-20, -20, 40, 40);
      ctx.restore();
    }
    ctx.restore();

    lib.castleBannerMap = finalizeTexture(c, 1, 1, true);
  }

  return lib;
}
