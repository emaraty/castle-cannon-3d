import { CastleCannonGame } from './game3d.js';
import {
  TOTAL_LEVELS,
  MATCHES_PER_LEVEL,
  AMMO_UNLOCK_LEVEL,
  getLevelMeta,
} from './levels.js';
import { BIOMES } from './biomes.js';

const STORAGE_KEY = 'castle_cannon_3d_save_v2';

const I18N = {
  ar: {
    title: 'مدفع القلاع 3D',
    subtitle: '50 مستوى • مدفع واقعي يتطور مع كل مستوى • 5 أنواع متفجرات!',
    play: '▶ العب الآن',
    levels: '🏰 المستويات (50)',
    select_level: 'اختر المستوى (50)',
    unlock_all: 'فتح الكل',
    ammo_iron: 'حديدية',
    ammo_bomb: 'نارية',
    ammo_triple: 'ثلاثية',
    ammo_cluster: 'عنقودية',
    ammo_mega: 'زلزالية',
    aim_hint: 'اسحب للتصويب نحو القلعة • اترك لإطلاق المدفع',
    win_match_title: 'اكتملت المباراة!',
    win_level_title: 'اكتمل المستوى بالكامل! 🏆',
    win_oneshot: '🔥 هدمت القلعة بضربة واحدة أسطورية!',
    win_sub: 'تم هدم جميع أبراج وأسوار القلعة بنجاح!',
    lose_title: 'نفدت القذائف!',
    lose_sub: 'استهدف القواعد السفلية وبوابة الحصن لإسقاط الأبراج العلوية!',
    score: 'النقاط',
    replay: '↻ إعادة',
    next_match: 'المباراة التالية ◀',
    next_level: 'المستوى التالي ◀',
    finish: 'أنهيت الـ 50 مستوى! 🏆',
    all_levels: 'قائمة المستويات',
    one_shot_banner: '🔥 ضربة واحدة أسطورية!',
    hard_mode_banner: '⚔️ بدأت المستويات الصعبة + موسيقى المعركة الحماسية!',
    cannon_upgrade_prefix: '🛠️ تطوّر المدفع:',
    unlock_bomb: '🔥 فتح متفجر جديد: القذيفة النارية!',
    unlock_triple: '✨ فتح متفجر جديد: الطلقة الثلاثية!',
    unlock_cluster: '🟢 فتح متفجر جديد: القذيفة العنقودية!',
    unlock_mega: '🟣 فتح المتفجر الأسطوري: القذيفة الزلزالية!',
    elite_tag: '🔥 صعب وحماسي',
    level_prefix: 'م',
  },
  en: {
    title: 'Castle Cannon 3D',
    subtitle: '50 Levels • Realistic Evolving Cannon • 5 Explosives!',
    play: '▶ Play Now',
    levels: '🏰 Levels (50)',
    select_level: 'Select Level (50)',
    unlock_all: 'Unlock All',
    ammo_iron: 'Iron',
    ammo_bomb: 'Fire',
    ammo_triple: 'Triple',
    ammo_cluster: 'Cluster',
    ammo_mega: 'Seismic',
    aim_hint: 'Drag to aim at the castle • Release to fire!',
    win_match_title: 'Match Cleared!',
    win_level_title: 'Level Complete! 🏆',
    win_oneshot: '🔥 Legendary One-Shot Castle Collapse!',
    win_sub: 'All castle towers & fortress walls demolished!',
    lose_title: 'Out of Ammo!',
    lose_sub: 'Target lower foundations & fortress gates to topple upper towers!',
    score: 'Score',
    replay: '↻ Replay',
    next_match: 'Next Match ▶',
    next_level: 'Next Level ▶',
    finish: 'All 50 Levels Cleared! 🏆',
    all_levels: 'Level Select',
    one_shot_banner: '🔥 ONE SHOT MASTER!',
    hard_mode_banner: '⚔️ HARD MODE + INTENSE BATTLE MUSIC UNLOCKED!',
    cannon_upgrade_prefix: '🛠️ Cannon Upgraded:',
    unlock_bomb: '🔥 New Explosive: Fire Bomb!',
    unlock_triple: '✨ New Explosive: Triple Scatter!',
    unlock_cluster: '🟢 New Explosive: Cluster Bomblets!',
    unlock_mega: '🟣 Ultimate Explosive: Seismic Mega-Nova!',
    elite_tag: '🔥 Hard Mode',
    level_prefix: 'L',
  },
};

function loadSave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  return {
    lang: 'ar',
    unlockedLevel: 1,
    currentMatchByLevel: {}, // { level: 1..5 }
    matchStars: {},          // { "L-M": 1..3 }
    muted: false,
  };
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

const levelPill = document.getElementById('level-pill');
const hudLevelNum = document.getElementById('hud-level-num');
const hudMatchNum = document.getElementById('hud-match-num');
const hudLevelName = document.getElementById('hud-level-name');
const hudTargets = document.getElementById('hud-targets');
const hudAmmoTotal = document.getElementById('hud-ammo-total');
const cannonPill = document.getElementById('cannon-pill');
const hudCannonIco = document.getElementById('hud-cannon-ico');
const hudCannonName = document.getElementById('hud-cannon-name');

const cntMap = {
  standard: document.getElementById('cnt-standard'),
  bomb: document.getElementById('cnt-bomb'),
  triple: document.getElementById('cnt-triple'),
  cluster: document.getElementById('cnt-cluster'),
  mega: document.getElementById('cnt-mega'),
};

const homeStars = document.getElementById('home-stars');
const ammoButtons = Array.from(document.querySelectorAll('.ammo-btn'));
const btnSound = document.getElementById('btn-sound');
const btnPeek = document.getElementById('btn-peek');

let game;
let bannerTimer = null;

function t(key) {
  return (I18N[save.lang] || I18N.ar)[key] || key;
}

function updateCannonPill(spec) {
  if (!spec || !spec.era || !cannonPill) return;
  hudCannonIco.textContent = spec.era.badge;
  hudCannonName.textContent = save.lang === 'ar' ? spec.era.nameAr : spec.era.nameEn;
  cannonPill.classList.toggle('imperial', spec.eraId >= 4);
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
    hudLevelNum.textContent = `${t('level_prefix')}${game.levelData.level}`;
    hudLevelName.textContent =
      save.lang === 'ar' ? game.levelData.structureType.nameAr : game.levelData.structureType.nameEn;
    updateCannonPill(game.cannonSpec);
  }
}

function updateHomeStars() {
  const sum = Object.values(save.matchStars || {}).reduce((a, b) => a + b, 0);
  homeStars.textContent = `${sum} / ${TOTAL_LEVELS * MATCHES_PER_LEVEL * 3}`;
}

function showBanner(text) {
  if (bannerTimer) clearTimeout(bannerTimer);
  fxBanner.textContent = text;
  fxBanner.classList.remove('hidden');
  fxBanner.style.animation = 'none';
  void fxBanner.offsetWidth;
  fxBanner.style.animation = '';
  bannerTimer = setTimeout(() => fxBanner.classList.add('hidden'), 2250);
}

function showScreen(name) {
  screenTitle.classList.toggle('hidden', name !== 'title');
  screenLevels.classList.toggle('hidden', name !== 'levels');
  screenResult.classList.toggle('hidden', name !== 'result');
  hud.classList.toggle('hidden', name !== 'game');
}

function startMatch(levelNum, matchNum = 1) {
  showScreen('game');
  btnPeek.classList.remove('active-peek');
  aimHint.classList.toggle('hidden', !(levelNum === 1 && matchNum === 1));
  game.loadMatch(levelNum, matchNum, true);

  // Celebratory banner on milestones (Level 25 Hard Mode, newly unlocked explosive, or Cannon Era upgrade!)
  if (matchNum === 1) {
    const cSpec = game.cannonSpec;
    if (levelNum === 25) {
      showBanner(t('hard_mode_banner'));
    } else if (game.levelData.newlyUnlockedAmmo) {
      showBanner(t(`unlock_${game.levelData.newlyUnlockedAmmo}`));
    } else if (cSpec && (cSpec.isEraUpgrade || cSpec.isLevel50Master)) {
      const cName = save.lang === 'ar' ? cSpec.era.nameAr : cSpec.era.nameEn;
      showBanner(`${t('cannon_upgrade_prefix')} ${cSpec.era.badge} ${cName}!`);
    }
  }
}

function getClearedMatchesCount(lvl) {
  let count = 0;
  for (let m = 1; m <= MATCHES_PER_LEVEL; m++) {
    if ((save.matchStars[`${lvl}-${m}`] || 0) > 0) count++;
  }
  return count;
}

function renderLevelsGrid() {
  const wrap = document.getElementById('levels-grid-wrap');
  wrap.innerHTML = '';

  // 10 Chapters of 5 Levels each = 50 Levels!
  for (let chap = 0; chap < 10; chap++) {
    const startLvl = chap * 5 + 1;
    const endLvl = startLvl + 4;
    const biome = BIOMES[chap % BIOMES.length];
    const isElite = startLvl >= 26 || endLvl >= 25;

    const sec = document.createElement('div');
    sec.className = `biome-section ${startLvl >= 25 ? 'elite-chapter' : ''}`;

    const title = document.createElement('div');
    title.className = 'biome-title';
    const bName = save.lang === 'ar' ? biome.nameAr : biome.nameEn;
    title.innerHTML = `
      <span class="biome-title-left">
        <span class="biome-dot" style="background:${biome.accentColor}"></span>
        <span>${bName} (${startLvl}–${endLvl})</span>
      </span>
      ${isElite ? `<span class="elite-tag">${t('elite_tag')}</span>` : ''}
    `;
    sec.appendChild(title);

    const row = document.createElement('div');
    row.className = 'level-row';

    for (let lvl = startLvl; lvl <= endLvl; lvl++) {
      const meta = getLevelMeta(lvl);
      const unlocked = lvl <= save.unlockedLevel;
      const cleared = getClearedMatchesCount(lvl);

      const btn = document.createElement('button');
      btn.className = `lvl-tile ${meta.hardMode ? 'hard-tile' : ''} ${unlocked ? '' : 'locked'}`;
      const structLabel = save.lang === 'ar' ? meta.structureType.nameAr : meta.structureType.nameEn;

      btn.innerHTML = `
        <span>${unlocked ? lvl : '🔒'}</span>
        <span class="lvl-type">${structLabel}</span>
        <span class="lvl-prog">${unlocked ? `${cleared}/${MATCHES_PER_LEVEL}` : ''}</span>
      `;

      if (unlocked) {
        btn.addEventListener('click', () => {
          game.sound.unlock();
          const resumeMatch = Math.min(MATCHES_PER_LEVEL, cleared + 1);
          startMatch(lvl, cleared >= MATCHES_PER_LEVEL ? 1 : resumeMatch);
        });
      }
      row.appendChild(btn);
    }

    sec.appendChild(row);
    wrap.appendChild(sec);
  }
}

// Initialize 3D Engine
game = new CastleCannonGame(canvas, {
  onHudUpdate: (data) => {
    hudLevelNum.textContent = `${t('level_prefix')}${data.level}`;
    hudMatchNum.textContent = `${data.match}/${MATCHES_PER_LEVEL}`;
    hudLevelName.textContent = save.lang === 'ar' ? data.structureType.nameAr : data.structureType.nameEn;
    levelPill.classList.toggle('hard-mode', !!data.hardMode);
    updateCannonPill(data.cannonSpec);

    hudTargets.textContent = `${data.targetsLeft}`;
    hudAmmoTotal.textContent = `${data.totalAmmo}`;

    if (data.shotsFired > 0) {
      aimHint.classList.add('hidden');
    }

    // Show ONLY unlocked explosive types for this level (starts with 1 type, grows to 5!)
    ammoButtons.forEach((btn) => {
      const type = btn.dataset.ammo;
      const unlockedForLevel = data.level >= (AMMO_UNLOCK_LEVEL[type] || 1);
      const count = data.ammo[type] || 0;
      btn.classList.toggle('hidden', !unlockedForLevel);
      if (cntMap[type]) cntMap[type].textContent = count;
      btn.classList.toggle('active', data.selectedAmmo === type);
      btn.classList.toggle('empty', count <= 0);
    });
  },
  onBanner: (type) => {
    if (type === 'one_shot') showBanner(t('one_shot_banner'));
  },
  onLevelComplete: ({ level, match, stars, score, oneShot }) => {
    const key = `${level}-${match}`;
    save.matchStars[key] = Math.max(save.matchStars[key] || 0, stars);

    const isLevelComplete = match >= MATCHES_PER_LEVEL;
    if (isLevelComplete) {
      save.unlockedLevel = Math.max(save.unlockedLevel, Math.min(TOTAL_LEVELS, level + 1));
      save.currentMatchByLevel[level] = 1;
    } else {
      save.currentMatchByLevel[level] = match + 1;
    }
    writeSave(save);
    updateHomeStars();

    document.getElementById('result-badge').textContent = isLevelComplete ? '🏆' : '⭐';
    document.getElementById('result-title').textContent = isLevelComplete
      ? t('win_level_title')
      : `${t('win_match_title')} (${match}/${MATCHES_PER_LEVEL})`;
    document.getElementById('result-stars').textContent = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
    document.getElementById('result-sub').textContent = oneShot ? t('win_oneshot') : t('win_sub');
    document.getElementById('result-score').textContent = score.toLocaleString();

    const nextBtn = document.getElementById('btn-res-next');
    nextBtn.classList.remove('hidden');

    if (!isLevelComplete) {
      nextBtn.textContent = `${t('next_match')} (${match + 1}/${MATCHES_PER_LEVEL})`;
      nextBtn.onclick = () => startMatch(level, match + 1);
    } else if (level < TOTAL_LEVELS) {
      nextBtn.textContent = `${t('next_level')} (${level + 1})`;
      nextBtn.onclick = () => startMatch(level + 1, 1);
    } else {
      nextBtn.textContent = t('finish');
      nextBtn.onclick = () => {
        renderLevelsGrid();
        showScreen('levels');
      };
    }
    showScreen('result');
  },
  onLevelFailed: ({ level, match }) => {
    document.getElementById('result-badge').textContent = '💥';
    document.getElementById('result-title').textContent = t('lose_title');
    document.getElementById('result-stars').textContent = '☆☆☆';
    document.getElementById('result-sub').textContent = t('lose_sub');
    document.getElementById('result-score').textContent = `${game.score}`;
    document.getElementById('btn-res-next').classList.add('hidden');
    showScreen('result');
  },
});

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
  const lvl = Math.min(TOTAL_LEVELS, Math.max(1, save.unlockedLevel || 1));
  const m = Math.min(MATCHES_PER_LEVEL, Math.max(1, save.currentMatchByLevel[lvl] || 1));
  startMatch(lvl, m);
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
  save.unlockedLevel = TOTAL_LEVELS;
  writeSave(save);
  renderLevelsGrid();
});

document.getElementById('btn-restart').addEventListener('click', () => {
  startMatch(game.currentLevel, game.currentMatch);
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
  startMatch(game.currentLevel, game.currentMatch);
});

document.getElementById('btn-res-levels').addEventListener('click', () => {
  renderLevelsGrid();
  showScreen('levels');
});

// Expose debug hook for automated QA verification
window.__castleGame = { game, startMatch, showScreen, renderLevelsGrid };

applyLanguage();
showScreen('title');
