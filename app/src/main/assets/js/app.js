import { CastleCannonGame } from './game3d.js';
import { LEVELS } from './levels.js';
import { BIOMES } from './biomes.js';

const STORAGE_KEY = 'castle_cannon_3d_save_v1';

const I18N = {
  ar: {
    title: 'مدفع القلاع 3D',
    subtitle: 'صوّب بذكاء، فجّر براميل البارود، وهدم الحصون بضربة واحدة!',
    play: '▶ العب الآن',
    levels: '🏰 المراحل (25)',
    select_level: 'اختر المرحلة',
    unlock_all: 'فتح الكل',
    ammo_iron: 'حديدية',
    ammo_bomb: 'متفجرة',
    ammo_triple: 'ثلاثية',
    aim_hint: 'اسحب للتصويب نحو القلعة • اترك لإطلاق المدفع',
    win_title: 'انتصار ساحق!',
    win_oneshot: '🔥 هدمت القلعة بضربة واحدة أسطورية!',
    win_sub: 'تم تحطيم جميع جرار القلعة بنجاح!',
    lose_title: 'نفدت القذائف!',
    lose_sub: 'جرّب استهداف الأعمدة السفلية أو براميل الـ TNT!',
    score: 'النقاط',
    replay: '↻ إعادة',
    next: 'المرحلة التالية ◀',
    finish: 'أنهيت جميع المراحل! 🏆',
    all_levels: 'قائمة المراحل',
    one_shot_banner: '🔥 ضربة واحدة أسطورية!',
  },
  en: {
    title: 'Castle Cannon 3D',
    subtitle: 'Aim smart, detonate gunpowder barrels, and topple fortresses in one shot!',
    play: '▶ Play Now',
    levels: '🏰 Levels (25)',
    select_level: 'Select Level',
    unlock_all: 'Unlock All',
    ammo_iron: 'Iron Ball',
    ammo_bomb: 'Fire Bomb',
    ammo_triple: 'Triple',
    aim_hint: 'Drag to aim at the fortress • Release to fire!',
    win_title: 'Fortress Crushed!',
    win_oneshot: '🔥 Legendary One-Shot Collapse!',
    win_sub: 'All castle elixir jars shattered!',
    lose_title: 'Out of Ammo!',
    lose_sub: 'Aim for bottom pillars or TNT barrels for chain collapses!',
    score: 'Score',
    replay: '↻ Replay',
    next: 'Next Level ▶',
    finish: 'All Levels Cleared! 🏆',
    all_levels: 'Level Select',
    one_shot_banner: '🔥 ONE SHOT MASTER!',
  },
};

function loadSave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  return { lang: 'ar', unlocked: 1, stars: {}, muted: false };
}

function writeSave(save) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch (_) {}
}

const save = loadSave();

// DOM refs
const canvas = document.getElementById('game-canvas');
const hud = document.getElementById('hud');
const screenTitle = document.getElementById('screen-title');
const screenLevels = document.getElementById('screen-levels');
const screenResult = document.getElementById('screen-result');
const fxBanner = document.getElementById('fx-banner');
const aimHint = document.getElementById('aim-hint');

const hudLevelNum = document.getElementById('hud-level-num');
const hudLevelName = document.getElementById('hud-level-name');
const hudTargets = document.getElementById('hud-targets');
const hudAmmoTotal = document.getElementById('hud-ammo-total');
const cntStandard = document.getElementById('cnt-standard');
const cntBomb = document.getElementById('cnt-bomb');
const cntTriple = document.getElementById('cnt-triple');
const homeStars = document.getElementById('home-stars');

const ammoButtons = Array.from(document.querySelectorAll('.ammo-btn'));
const btnSound = document.getElementById('btn-sound');
const btnPeek = document.getElementById('btn-peek');

let game;

function t(key) {
  return (I18N[save.lang] || I18N.ar)[key] || key;
}

function applyLanguage() {
  document.documentElement.lang = save.lang;
  document.documentElement.dir = save.lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (key) el.textContent = t(key);
  });
  aimHint.textContent = t('aim_hint');
  updateHomeStars();
  if (game && game.levelData) {
    hudLevelName.textContent = save.lang === 'ar' ? game.levelData.nameAr : game.levelData.nameEn;
  }
}

function updateHomeStars() {
  const sum = Object.values(save.stars || {}).reduce((a, b) => a + b, 0);
  homeStars.textContent = `${sum} / ${LEVELS.length * 3}`;
}

function showBanner(text) {
  fxBanner.textContent = text;
  fxBanner.classList.remove('hidden');
  fxBanner.style.animation = 'none';
  void fxBanner.offsetWidth;
  fxBanner.style.animation = '';
  setTimeout(() => fxBanner.classList.add('hidden'), 1650);
}

function showScreen(name) {
  screenTitle.classList.toggle('hidden', name !== 'title');
  screenLevels.classList.toggle('hidden', name !== 'levels');
  screenResult.classList.toggle('hidden', name !== 'result');
  hud.classList.toggle('hidden', name !== 'game');
}

function startLevel(idx) {
  showScreen('game');
  btnPeek.classList.remove('active-peek');
  aimHint.classList.toggle('hidden', idx > 1);
  game.loadLevel(idx, true);
}

function renderLevelsGrid() {
  const wrap = document.getElementById('levels-grid-wrap');
  wrap.innerHTML = '';

  BIOMES.forEach((b, bIdx) => {
    const sec = document.createElement('div');
    sec.className = 'biome-section';

    const title = document.createElement('div');
    title.className = 'biome-title';
    title.innerHTML = `<span class="biome-dot" style="background:${b.accentColor}"></span>${
      save.lang === 'ar' ? b.nameAr : b.nameEn
    }`;
    sec.appendChild(title);

    const row = document.createElement('div');
    row.className = 'level-row';

    LEVELS.filter((l) => l.biome === bIdx).forEach((lvl) => {
      const unlocked = lvl.id <= save.unlocked;
      const earned = save.stars[lvl.id] || 0;
      const btn = document.createElement('button');
      btn.className = `lvl-tile ${unlocked ? '' : 'locked'}`;
      btn.innerHTML = `<span>${unlocked ? lvl.id : '🔒'}</span><span class="lvl-stars">${
        unlocked ? '⭐'.repeat(earned) + '☆'.repeat(3 - earned) : ''
      }</span>`;
      if (unlocked) {
        btn.addEventListener('click', () => {
          game.sound.unlock();
          startLevel(lvl.id - 1);
        });
      }
      row.appendChild(btn);
    });

    sec.appendChild(row);
    wrap.appendChild(sec);
  });
}

// Initialize 3D Engine
game = new CastleCannonGame(canvas, {
  onHudUpdate: (data) => {
    hudLevelNum.textContent = data.level;
    hudLevelName.textContent = save.lang === 'ar' ? data.nameAr : data.nameEn;
    hudTargets.textContent = `${data.targetsLeft}`;
    hudAmmoTotal.textContent = `${data.totalAmmo}`;
    cntStandard.textContent = data.ammo.standard || 0;
    cntBomb.textContent = data.ammo.bomb || 0;
    cntTriple.textContent = data.ammo.triple || 0;

    if (data.shotsFired > 0) {
      aimHint.classList.add('hidden');
    }

    ammoButtons.forEach((btn) => {
      const type = btn.dataset.ammo;
      const count = data.ammo[type] || 0;
      btn.classList.toggle('active', data.selectedAmmo === type);
      btn.classList.toggle('empty', count <= 0);
    });
  },
  onBanner: (type) => {
    if (type === 'one_shot') showBanner(t('one_shot_banner'));
  },
  onLevelComplete: ({ level, stars, score, oneShot }) => {
    save.stars[level] = Math.max(save.stars[level] || 0, stars);
    save.unlocked = Math.max(save.unlocked, Math.min(LEVELS.length, level + 1));
    writeSave(save);
    updateHomeStars();

    document.getElementById('result-badge').textContent = '🏆';
    document.getElementById('result-title').textContent = t('win_title');
    document.getElementById('result-stars').textContent = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
    document.getElementById('result-sub').textContent = oneShot ? t('win_oneshot') : t('win_sub');
    document.getElementById('result-score').textContent = score.toLocaleString();

    const nextBtn = document.getElementById('btn-res-next');
    nextBtn.classList.remove('hidden');
    nextBtn.textContent = level < LEVELS.length ? t('next') : t('finish');
    nextBtn.onclick = () => {
      if (level < LEVELS.length) startLevel(level);
      else {
        renderLevelsGrid();
        showScreen('levels');
      }
    };
    showScreen('result');
  },
  onLevelFailed: () => {
    document.getElementById('result-badge').textContent = '💥';
    document.getElementById('result-title').textContent = t('lose_title');
    document.getElementById('result-stars').textContent = '☆☆☆';
    document.getElementById('result-sub').textContent = t('lose_sub');
    document.getElementById('result-score').textContent = `${game.score}`;
    document.getElementById('btn-res-next').classList.add('hidden');
    showScreen('result');
  },
});

// Restore sound state
if (save.muted) {
  game.sound.setMuted(true);
  btnSound.textContent = '🔇';
}

// Button Bindings
document.getElementById('btn-lang').addEventListener('click', () => {
  save.lang = save.lang === 'ar' ? 'en' : 'ar';
  writeSave(save);
  applyLanguage();
});

document.getElementById('btn-play').addEventListener('click', () => {
  game.sound.unlock();
  const nextIdx = Math.min(LEVELS.length - 1, Math.max(0, (save.unlocked || 1) - 1));
  startLevel(nextIdx);
});

document.getElementById('btn-levels').addEventListener('click', () => {
  game.sound.unlock();
  renderLevelsGrid();
  showScreen('levels');
});

document.getElementById('btn-close-levels').addEventListener('click', () => {
  showScreen('title');
});

document.getElementById('btn-unlock-all').addEventListener('click', () => {
  save.unlocked = LEVELS.length;
  writeSave(save);
  renderLevelsGrid();
});

document.getElementById('btn-restart').addEventListener('click', () => {
  startLevel(game.currentLevelIdx);
});

document.getElementById('btn-menu').addEventListener('click', () => {
  game.state = 'menu';
  game.sound.stopMusic();
  showScreen('title');
});

btnSound.addEventListener('click', () => {
  save.muted = !save.muted;
  writeSave(save);
  game.sound.setMuted(save.muted);
  btnSound.textContent = save.muted ? '🔇' : '🔊';
});

btnPeek.addEventListener('click', () => {
  const ang = game.togglePeekAngle();
  btnPeek.classList.toggle('active-peek', ang !== 0);
});

ammoButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    game.setSelectedAmmo(btn.dataset.ammo);
  });
});

document.getElementById('btn-res-replay').addEventListener('click', () => {
  startLevel(game.currentLevelIdx);
});

document.getElementById('btn-res-levels').addEventListener('click', () => {
  renderLevelsGrid();
  showScreen('levels');
});

// Expose debug hook for automated QA verification
window.__castleGame = { game, startLevel, showScreen };

applyLanguage();
showScreen('title');
