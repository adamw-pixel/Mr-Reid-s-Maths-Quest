// =========================================================================
// 4. STATE MANAGEMENT, 14-DAY DECAY, GOLD ARMOURY & LOCALSTORAGE
// =========================================================================
window.IGCSE_QUESTS = Array.isArray(window.IGCSE_QUESTS) ? window.IGCSE_QUESTS : [];

const STORAGE_KEY = 'mr_reid_igcse_y10_v2_objectives';
const MS_PER_DAY = 86400000;
const CLASS_MIGRATION = {
  monster: 'dragon',
  rogue: 'necromancer'
};

function formatGold(n) {
  return Number(n || 0).toLocaleString('en-GB');
}

// =========================================================================
// IGCSE ARMOURY CATALOGUE
// =========================================================================
const ARMOURY_ITEMS = [
  {
    id: 'hint-pack',
    type: 'consumable',
    icon: '💡',
    name: 'Full Clue Token (×3)',
    cost: 75,
    desc: 'Grants 3 Clue Tokens. Use one during any question to reveal both Step 1 & Step 2 hints immediately.'
  },
  {
    id: 'rust-scroll',
    type: 'consumable',
    icon: '🛡️',
    name: 'Rust Repair Scroll',
    cost: 150,
    desc: 'Instantly repairs all decayed ("rusty") points across every IGCSE learning objective on your dashboard.'
  },
  {
    id: 'streak-freeze',
    type: 'consumable',
    icon: '🔥',
    name: 'Streak Freeze Charm',
    cost: 200,
    desc: 'Protects your active combo multiplier from resetting to 0 on your next wrong answer.'
  },
  {
    id: 'boss-heart',
    type: 'consumable',
    icon: '❤️',
    name: 'Boss Raid Extra Heart',
    cost: 250,
    desc: 'Enter your next Grade Boss Raid with 3 Hearts (2 mistakes allowed instead of 1).'
  },
  {
    id: 'title-surd-alchemist',
    type: 'title',
    titleText: '⚗️ Surd Alchemist',
    icon: '🏷️',
    name: 'Hero Title: Surd Alchemist',
    cost: 500,
    desc: 'Permanent prestige title displayed next to your stage rank on your hero card.'
  },
  {
    id: 'frame-arcane-cyan',
    type: 'frame',
    frameClass: 'ring-4 ring-cyan-400 shadow-lg shadow-cyan-500/35',
    icon: '🖼️',
    name: 'Avatar Frame: Arcane Cyan Aura',
    cost: 750,
    desc: 'Surrounds your hero portrait with a glowing cyan energy border.'
  },
  {
    id: 'character-reroll',
    type: 'consumable',
    icon: '🎭',
    name: 'Hero Re-Roll: Change Character',
    cost: 1000,
    desc: 'Switch your Hero Class while keeping all your earned XP, Level, Gold, objective mastery, and unlocked evolution stage!'
  },
  {
    id: 'title-calculus-hunter',
    type: 'title',
    titleText: '🎯 Calculus Hunter',
    icon: '🏷️',
    name: 'Hero Title: Calculus Hunter',
    cost: 1000,
    desc: 'Permanent prestige title for dedicated Higher-tier problem solvers.'
  },
  {
    id: 'frame-emerald-void',
    type: 'frame',
    frameClass: 'ring-4 ring-emerald-400 shadow-lg shadow-emerald-500/35',
    icon: '🖼️',
    name: 'Avatar Frame: Emerald Void Aura',
    cost: 1250,
    desc: 'Surrounds your hero portrait with an emerald enchantment border.'
  },
  {
    id: 'title-grade9-grandmaster',
    type: 'title',
    titleText: '👑 Grade 9 Grandmaster',
    icon: '👑',
    name: 'Prestige Title: Grade 9 Grandmaster',
    cost: 2000,
    desc: 'The ultimate Edexcel IGCSE collector title for mastering objectives and conquering bosses.'
  },
  {
    id: 'frame-royal-gold',
    type: 'frame',
    frameClass: 'ring-4 ring-amber-400 shadow-xl shadow-amber-500/45',
    icon: '✨',
    name: 'Prestige Frame: Royal Solar Gold',
    cost: 2500,
    desc: 'The rarest collector frame — a radiant golden aura around your hero avatar.'
  }
];

let state = {
  heroClass: 'wizard',
  heroChosen: false,
  theme: 'dark',
  shieldEnabled: false,
  soundEnabled: true,
  tierFilter: 'all',
  domainFilter: 'All',
  gradeFilter: 'all',
  repairOnly: false,
  bestStreak: 0,
  mentalBestScore: 0,
  xp: 0,
  gold: 0,
  level: 1,
  inventory: {
    hintTokens: 0,
    streakFreezes: 0,
    bossExtraHearts: 0
  },
  unlockedCosmetics: {},
  equippedTitle: '',
  equippedFrame: '',
  bossesDefeated: {},
  quests: {},
  mistakes: []
};

let currentQuest = null;
let currentQuestion = null;
let questionAnswered = false;
let sessionStreak = 0;
let resetConfirmPending = false;
let lastGeneratedPrompt = '';
let pendingHeroClass = 'wizard';
let heroPickerFromArmoury = false;

let sprint = {
  active: false,
  timerId: null,
  remainingSec: 0,
  pool: [],
  attempted: 0,
  correct: 0,
  streak: 0,
  bestStreak: 0
};

let fiveADay = {
  active: false,
  queue: [],
  index: 0,
  correct: 0,
  bestStreak: 0
};

let mentalGame = {
  active: false,
  mode: 'mixed',
  timerId: null,
  remainingSec: 60,
  score: 0,
  streak: 0,
  bestStreak: 0,
  currentAnswer: null
};

function escapeHtml(str) {
  return String(str ?? '').replace(/[&<>"']/g, m => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[m]));
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const hasExistingProgress =
        (parsed.xp || 0) > 0 ||
        (parsed.gold || 0) > 0 ||
        Object.keys(parsed.quests || {}).length > 0;

      state = {
        ...state,
        ...parsed,
        heroChosen: parsed.heroChosen !== undefined ? Boolean(parsed.heroChosen) : hasExistingProgress,
        theme: parsed.theme === 'light' ? 'light' : 'dark',
        quests: parsed.quests || {},
        mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes : [],
        bestStreak: Number(parsed.bestStreak) || 0,
        mentalBestScore: Number(parsed.mentalBestScore) || 0,
        soundEnabled: parsed.soundEnabled !== undefined ? Boolean(parsed.soundEnabled) : true,
        xp: Number(parsed.xp) || 0,
        gold: Number(parsed.gold) || 0,
        level: Math.max(1, Math.min(50, Number(parsed.level) || 1)),
        inventory: {
          hintTokens: Number(parsed.inventory?.hintTokens) || 0,
          streakFreezes: Number(parsed.inventory?.streakFreezes) || 0,
          bossExtraHearts: Number(parsed.inventory?.bossExtraHearts) || 0
        },
        unlockedCosmetics: (parsed.unlockedCosmetics && typeof parsed.unlockedCosmetics === 'object') ? parsed.unlockedCosmetics : {},
        equippedTitle: parsed.equippedTitle || '',
        equippedFrame: parsed.equippedFrame || '',
        bossesDefeated: (parsed.bossesDefeated && typeof parsed.bossesDefeated === 'object') ? parsed.bossesDefeated : {}
      };
      if (CLASS_MIGRATION[state.heroClass]) {
        state.heroClass = CLASS_MIGRATION[state.heroClass];
      }
      if (!['all', 'foundation', 'core', 'higher'].includes(state.tierFilter)) {
        state.tierFilter = 'all';
      }
    }
  } catch (e) {}
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {}
}

// =========================================================================
// LIGHT / DARK THEME TOGGLE
// =========================================================================
function applyTheme() {
  const isLight = state.theme === 'light';
  document.body.classList.toggle('theme-light', isLight);
  const btn = document.getElementById('theme-toggle-btn');
  if (btn) {
    btn.textContent = isLight ? '🌙 Dark' : '☀️ Light';
    btn.title = isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode';
  }
}

function toggleTheme() {
  SoundFX.click();
  state.theme = state.theme === 'light' ? 'dark' : 'light';
  saveState();
  applyTheme();
  showToast(state.theme === 'light' ? '☀️ Light Mode activated' : '🌙 Dark Mode activated');
}

function getQuestProgress(id) {
  const rec = state.quests[id] || { peak: 0, active: 0, lastPracticed: 0, completions: 0 };
  const decayDays = (state.shieldEnabled && rec.completions >= 3) ? 28 : 14;
  let decayed = 0;
  if (rec.active > 0 && rec.lastPracticed > 0) {
    const elapsedDays = (Date.now() - rec.lastPracticed) / MS_PER_DAY;
    decayed = Math.floor(elapsedDays / decayDays);
  }
  const effectiveActive = Math.max(0, rec.active - decayed);
  return {
    peak: rec.peak,
    active: effectiveActive,
    rawActive: rec.active,
    decayedPts: Math.max(0, rec.peak - effectiveActive),
    completions: rec.completions,
    shielded: state.shieldEnabled && rec.completions >= 3,
    achieved: effectiveActive >= 5
  };
}

// =========================================================================
// 5. HERO AVATAR, HERO PICKER MODAL, RADAR CHART & DASHBOARD RENDERING
// =========================================================================
const GITHUB_AVATAR_BASE = 'https://raw.githubusercontent.com/adamw-pixel/igcse-game-assets/main/';

const HERO_CLASSES = {
  wizard: {
    name: 'Arcane Wizard',
    color: '#38bdf8',
    symbol: '∑',
    tagline: 'Master of algebraic manipulation, surds & analytical formulas.',
    stageTitles: [
      'The Apprentice',
      'The Journeyman',
      'The Archmage',
      'The High Sorcerer',
      'The Ascendant Grandmaster'
    ]
  },
  dragon: {
    name: 'Void Dragon',
    color: '#10b981',
    symbol: 'Δ',
    tagline: 'Ancient guardian of geometric proofs, trigonometry & vectors.',
    stageTitles: [
      'The Cave Whelp',
      'The Ruin Drake',
      'The Mountain Wyvern',
      'The Elder Dragon',
      'The Void Behemoth'
    ]
  },
  knight: {
    name: 'Royal Knight',
    color: '#60a5fa',
    symbol: '∫',
    tagline: 'Unbreakable defender of number fluency, ratios & precision.',
    stageTitles: [
      'The Farm Boy',
      'The City Guard',
      'The Knight Commander',
      'The Royal Paladin',
      'The Ascendant Champion'
    ]
  },
  ninja: {
    name: 'Shadow Ninja',
    color: '#a855f7',
    symbol: 'π',
    tagline: 'Swift tactician of probability, sequences & speed sprints.',
    stageTitles: [
      'The Shadow Initiate',
      'The Wind Blade',
      'The Shadow Master',
      'The Phantom Assassin',
      'The Grandmaster of Void'
    ]
  },
  archer: {
    name: 'Marksman Archer',
    color: '#f59e0b',
    symbol: 'λ',
    tagline: 'Deadeye specialist in graphs, gradients & coordinate accuracy.',
    stageTitles: [
      'The Forest Scout',
      'The Bow Striker',
      'The Gale Ranger',
      'The Deadeye Sentinel',
      'The Ascendant Sovereign'
    ]
  },
  necromancer: {
    name: 'Soul Necromancer',
    color: '#f43f5e',
    symbol: '∞',
    tagline: 'Wielder of calculus, limits & complex Higher-tier enigmas.',
    stageTitles: [
      'The Grave Acolyte',
      'The Hex Weaver',
      'The Bone Channeler',
      'The Dread Lich',
      'The Ascendant Arch-Lich'
    ]
  }
};

function getHeroFallbackSvg(clsKey, stage) {
  const palettes = [
    { bg: '#0c4a6e', ring: '#0284c7', crest: '#0369a1', accent: '#38bdf8' },
    { bg: '#064e3b', ring: '#10b981', crest: '#047857', accent: '#6ee7b7' },
    { bg: '#78350f', ring: '#f59e0b', crest: '#b45309', accent: '#fcd34d' },
    { bg: '#581c87', ring: '#a855f7', crest: '#7e22ce', accent: '#d8b4fe' },
    { bg: '#881337', ring: '#f43f5e', crest: '#be123c', accent: '#fda4af' }
  ];
  const p = palettes[Math.min(Math.max(0, (stage || 1) - 1), palettes.length - 1)];
  const symbol = (HERO_CLASSES[clsKey] && HERO_CLASSES[clsKey].symbol) || '∫';
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 150" width="120" height="150">
      <rect width="120" height="150" rx="14" fill="#0f172a"/>
      <circle cx="60" cy="68" r="46" fill="${p.bg}" stroke="${p.ring}" stroke-width="4"/>
      <polygon points="60,26 92,42 87,82 60,106 33,82 28,42" fill="${p.crest}" stroke="${p.accent}" stroke-width="2.5"/>
      <polygon points="60,34 84,47 80,78 60,97 40,78 36,47" fill="none" stroke="#ffffff" stroke-width="1.2" opacity="0.35"/>
      <text x="60" y="79" text-anchor="middle" font-family="Georgia, serif" font-weight="bold" font-size="36" fill="#ffffff">${symbol}</text>
    </svg>
  `.trim();
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function getStageInfo(totalActive) {
  const lvl = state.level || 1;
  if (totalActive >= 600 || lvl >= 45) return { stage: 5, label: 'Stage 5 • Grade 9 Grandmaster' };
  if (totalActive >= 400 || lvl >= 32) return { stage: 4, label: 'Stage 4 • Higher Tier Master' };
  if (totalActive >= 220 || lvl >= 20) return { stage: 3, label: 'Stage 3 • Higher Tier Champion' };
  if (totalActive >= 90 || lvl >= 10) return { stage: 2, label: 'Stage 2 • Core Tier Adept' };
  if (lvl >= 5) return { stage: 2, label: 'Stage 2 • Level 5 Ascendant' };
  return { stage: 1, label: 'Stage 1 • Foundation Initiate' };
}

function getNextEvolutionHint(totalActive, lvl) {
  const stage = getStageInfo(totalActive).stage;
  if (stage === 1) {
    const ptsLeft = Math.max(0, 90 - totalActive);
    const lvlLeft = Math.max(0, 5 - lvl);
    return `✨ Next evolution (<strong class="text-teal-300">Stage 2</strong>) unlocks at <strong class="text-teal-300">90 active pts</strong> (${ptsLeft} to go) or <strong class="text-sky-300">Hero Level 5</strong> (${lvlLeft} lvl${lvlLeft === 1 ? '' : 's'} away)!`;
  }
  if (stage === 2) {
    const ptsLeft = Math.max(0, 220 - totalActive);
    const lvlLeft = Math.max(0, 20 - lvl);
    return `✨ Next evolution (<strong class="text-teal-300">Stage 3</strong>) unlocks at <strong class="text-teal-300">220 active pts</strong> (${ptsLeft} to go) or <strong class="text-sky-300">Hero Level 20</strong> (${lvlLeft} lvl${lvlLeft === 1 ? '' : 's'} away)!`;
  }
  if (stage === 3) {
    const ptsLeft = Math.max(0, 400 - totalActive);
    const lvlLeft = Math.max(0, 32 - lvl);
    return `✨ Next evolution (<strong class="text-teal-300">Stage 4</strong>) unlocks at <strong class="text-teal-300">400 active pts</strong> (${ptsLeft} to go) or <strong class="text-sky-300">Hero Level 32</strong> (${lvlLeft} lvl${lvlLeft === 1 ? '' : 's'} away)!`;
  }
  if (stage === 4) {
    const ptsLeft = Math.max(0, 600 - totalActive);
    const lvlLeft = Math.max(0, 45 - lvl);
    return `✨ Final evolution (<strong class="text-amber-300">Stage 5</strong>) unlocks at <strong class="text-teal-300">600 active pts</strong> (${ptsLeft} to go) or <strong class="text-sky-300">Hero Level 45</strong> (${lvlLeft} lvl${lvlLeft === 1 ? '' : 's'} away)!`;
  }
  return `👑 <strong class="text-amber-300">Maximum Stage 5 Reached!</strong> Your hero has ascended to its ultimate Grade 9 form.`;
}

function renderHeroAvatar(clsKey, stage) {
  const resolvedCls = CLASS_MIGRATION[clsKey] || clsKey;
  const safeCls = HERO_CLASSES[resolvedCls] ? resolvedCls : 'wizard';
  const safeStage = Math.min(5, Math.max(1, stage || 1));
  const title = HERO_CLASSES[safeCls].stageTitles[safeStage - 1];
  const imgSrc = `${GITHUB_AVATAR_BASE}${safeCls}_${safeStage}.jpeg`;
  const fallbackSrc = getHeroFallbackSvg(safeCls, safeStage);
  return `
    <div class="relative flex h-full w-full items-center justify-center overflow-hidden rounded-xl bg-slate-900">
      <img src="${imgSrc}"
           alt="${escapeHtml(title)}"
           class="h-full w-full object-cover object-top transition-all duration-300"
           onerror="this.onerror=null; this.src='${fallbackSrc}';" />
      <span class="pointer-events-none absolute bottom-1 left-1/2 w-max -translate-x-1/2 whitespace-nowrap rounded-full bg-amber-400/95 px-2 py-0.5 text-center text-[9.5px] font-black tracking-wide text-slate-950 shadow-md">
        STAGE ${safeStage}
      </span>
    </div>
  `;
}

// =========================================================================
// FIRST-SCREEN HERO PICKER & ARMOURY RE-ROLL MODAL
// =========================================================================
function openHeroPickerModal(fromArmoury = false) {
  heroPickerFromArmoury = fromArmoury;
  pendingHeroClass = HERO_CLASSES[state.heroClass] ? state.heroClass : 'wizard';

  const badge = document.getElementById('hero-picker-badge');
  const title = document.getElementById('hero-picker-title');
  const desc = document.getElementById('hero-picker-desc');
  const cancelBtn = document.getElementById('hero-picker-cancel-btn');
  const confirmBtn = document.getElementById('confirm-hero-btn');

  if (fromArmoury) {
    badge.textContent = '🎭 Armoury Hero Re-Roll (1,000 Gold)';
    title.textContent = 'Choose Your New Hero Class';
    desc.textContent = 'Pick your new hero below. All your earned XP, Level, Gold, Cosmetics, and IGCSE objective mastery remain completely intact!';
    cancelBtn.classList.remove('hidden');
    confirmBtn.textContent = '🎭 Confirm & Switch Hero';
  } else {
    badge.textContent = 'Edexcel IGCSE • Character Creation';
    title.textContent = 'Choose Your Hero';
    desc.textContent = 'Select your starting Stage 1 hero below. Your hero will evolve through 5 secret stages as you master IGCSE objectives and level up!';
    cancelBtn.classList.add('hidden');
    confirmBtn.textContent = '🔒 Confirm & Lock In Hero';
  }

  renderHeroPickerGrid();
  const modal = document.getElementById('hero-picker-modal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function selectPendingHero(clsKey) {
  if (!HERO_CLASSES[clsKey]) return;
  SoundFX.click();
  pendingHeroClass = clsKey;
  renderHeroPickerGrid();
}

function renderHeroPickerGrid() {
  const grid = document.getElementById('hero-picker-grid');
  const label = document.getElementById('hero-picker-selected-label');
  if (!grid) return;

  const keys = ['wizard', 'dragon', 'knight', 'ninja', 'archer', 'necromancer'];
  grid.innerHTML = keys.map(k => {
    const cfg = HERO_CLASSES[k];
    const isSelected = k === pendingHeroClass;
    const stage1Title = cfg.stageTitles[0];
    return `
      <button
        type="button"
        onclick="selectPendingHero('${k}')"
        class="flex flex-col items-center rounded-2xl p-3 text-center transition-all ${
          isSelected
            ? 'bg-teal-500/20 ring-2 ring-teal-400 shadow-lg shadow-teal-500/20 -translate-y-0.5'
            : 'bg-slate-900/90 ring-1 ring-slate-800 hover:bg-slate-800/90 hover:ring-slate-600'
        }"
      >
        <div class="h-32 w-24 overflow-hidden rounded-xl bg-slate-950 p-0.5 ring-1 ${isSelected ? 'ring-teal-400/60' : 'ring-slate-700'}">
          ${renderHeroAvatar(k, 1)}
        </div>
        <div class="mt-2.5 text-sm font-black text-white">${cfg.name}</div>
        <div class="text-[11px] font-bold text-amber-300">${stage1Title}</div>
        <p class="mt-1 line-clamp-2 text-[10px] leading-snug text-slate-400">${cfg.tagline}</p>
        <span class="mt-2 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
          isSelected
            ? 'bg-teal-400 text-slate-950'
            : 'bg-slate-800 text-slate-400'
        }">
          ${isSelected ? '✓ Selected' : 'Select'}
        </span>
      </button>
    `;
  }).join('');

  if (label && HERO_CLASSES[pendingHeroClass]) {
    const sel = HERO_CLASSES[pendingHeroClass];
    label.innerHTML = `Selected: <span class="text-teal-300">${sel.name} — ${sel.stageTitles[0]}</span>`;
  }
}

function confirmHeroChoice() {
  const chosenCfg = HERO_CLASSES[pendingHeroClass] || HERO_CLASSES.wizard;

  if (heroPickerFromArmoury) {
    if ((state.gold || 0) < 1000) {
      SoundFX.wrong();
      showToast('Not enough Gold Coins (1,000 Gold required)!');
      return;
    }
    state.gold -= 1000;
  }

  state.heroClass = pendingHeroClass;
  state.heroChosen = true;
  saveState();

  const modal = document.getElementById('hero-picker-modal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');

  SoundFX.levelUp();
  renderDashboard();

  if (heroPickerFromArmoury) {
    showToast(`🎭 Hero Re-Rolled! You are now the ${chosenCfg.name}!`);
  } else {
    showToast(`🔒 Locked in ${chosenCfg.name}! Good luck on your IGCSE Quest!`);
  }
  heroPickerFromArmoury = false;
}

function cancelHeroPicker() {
  if (!heroPickerFromArmoury) return;
  SoundFX.click();
  heroPickerFromArmoury = false;
  const modal = document.getElementById('hero-picker-modal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function getRadarScaleConfig(tierFilter = state.tierFilter) {
  if (tierFilter === 'foundation') {
    return {
      minVal: 0, maxVal: 5, rings: [1, 3, 5],
      title: 'IGCSE Radar • Foundation (1–5)',
      subtitle: 'Scaled 0–5 • 5 = Full Foundation Mastery',
      formatVal: (v) => (v > 0 ? `${v}/5` : '—')
    };
  }
  if (tierFilter === 'core') {
    return {
      minVal: 2, maxVal: 6, rings: [3, 4.5, 6],
      title: 'IGCSE Radar • Core Crossover (3–6)',
      subtitle: 'Scaled Grades 2–6 • 6 = Max Core Grade',
      formatVal: (v) => (v >= 3 ? `G${v}` : '—')
    };
  }
  if (tierFilter === 'higher') {
    return {
      minVal: 5, maxVal: 9, rings: [6, 7.5, 9],
      title: 'IGCSE Radar • Higher Tier (6–9)',
      subtitle: 'Scaled Grades 5–9 • 9 = Max Higher Grade',
      formatVal: (v) => (v >= 6 ? `G${v}` : '—')
    };
  }
  return {
    minVal: 0, maxVal: 9, rings: [3, 6, 9],
    title: 'IGCSE Grade Radar (1–9)',
    subtitle: 'Peak Mastery vs. Active (Decayed)',
    formatVal: (v) => (v > 0 ? `G${v}` : '—')
  };
}

function computeDomainStats(tierFilter = state.tierFilter) {
  const domains = ['Number', 'Algebra', 'Shape', 'Data'];
  const scale = getRadarScaleConfig(tierFilter);
  const stats = {};
  const quests = window.IGCSE_QUESTS || [];

  domains.forEach(d => {
    const allDomainQuests = quests.filter(q => q.domain === d);
    let activePts = 0, peakPts = 0;
    allDomainQuests.forEach(q => {
      const p = getQuestProgress(q.id);
      activePts += p.active;
      peakPts += p.peak;
    });

    const tierQuests = tierFilter === 'all'
      ? allDomainQuests
      : tierFilter === 'core'
        ? allDomainQuests.filter(q => q.gradeNum >= 3 && q.gradeNum <= 6)
        : allDomainQuests.filter(q => q.tier === tierFilter);

    const maxTierGradePts = Math.max(1, tierQuests.length * 5);
    let tierPeakPts = 0;
    let tierActivePts = 0;

    tierQuests.forEach(q => {
      const p = getQuestProgress(q.id);
      tierPeakPts += Math.min(5, p.peak);
      tierActivePts += Math.min(5, p.active);
    });

    const span = scale.maxVal - scale.minVal;
    const peakGrade = tierPeakPts > 0
      ? Number((scale.minVal + (tierPeakPts / maxTierGradePts) * span).toFixed(1))
      : scale.minVal;
    const activeGrade = tierActivePts > 0
      ? Number((scale.minVal + (tierActivePts / maxTierGradePts) * span).toFixed(1))
      : scale.minVal;

    const displayPeak = tierPeakPts > 0 ? Math.max(scale.minVal + 1, Math.round(peakGrade)) : 0;
    const displayActive = tierActivePts > 0 ? Math.max(scale.minVal + 1, Math.round(activeGrade)) : 0;

    stats[d] = {
      peakGrade,
      activeGrade,
      displayPeak,
      displayActive,
      activePts,
      peakPts
    };
  });
  return stats;
}

function renderRadarChart(stats, tierFilter = state.tierFilter) {
  const cx = 160, cy = 115, maxR = 76;
  const scale = getRadarScaleConfig(tierFilter);
  const span = Math.max(1, scale.maxVal - scale.minVal);
  const keys = ['Number', 'Algebra', 'Shape', 'Data'];
  const angles = [-Math.PI / 2, 0, Math.PI / 2, Math.PI];

  const pt = (val, idx) => {
    const clamped = Math.max(scale.minVal, Math.min(scale.maxVal, val));
    const ratio = (clamped - scale.minVal) / span;
    const r = ratio * maxR;
    return `${(cx + r * Math.cos(angles[idx])).toFixed(1)},${(cy + r * Math.sin(angles[idx])).toFixed(1)}`;
  };

  const gridRings = scale.rings.map(g => {
    const pts = keys.map((_, i) => pt(g, i)).join(' ');
    return `<polygon points="${pts}" fill="none" stroke="#334155" stroke-width="1"/>`;
  }).join('');

  const peakPts = keys.map((k, i) => pt(stats[k].peakGrade, i)).join(' ');
  const activePts = keys.map((k, i) => pt(stats[k].activeGrade, i)).join(' ');
  const fmt = scale.formatVal;

  return `<svg viewBox="0 0 320 230" class="h-auto w-full max-w-[390px] overflow-visible">
    ${gridRings}
    <line x1="${cx}" y1="${cy - maxR}" x2="${cx}" y2="${cy + maxR}" stroke="#334155" stroke-width="1"/>
    <line x1="${cx - maxR}" y1="${cy}" x2="${cx + maxR}" y2="${cy}" stroke="#334155" stroke-width="1"/>
    <polygon points="${peakPts}" fill="#f59e0b" fill-opacity="0.22" stroke="#fbbf24" stroke-width="2"/>
    <polygon points="${activePts}" fill="#14b8a6" fill-opacity="0.38" stroke="#2dd4bf" stroke-width="2.2"/>
    <text x="${cx}" y="18" fill="#e2e8f0" font-size="11.5" font-weight="800" text-anchor="middle">Number (${fmt(stats.Number.displayActive)})</text>
    <text x="${cx + maxR + 8}" y="${cy + 4}" fill="#e2e8f0" font-size="11.5" font-weight="800" text-anchor="start">Alg (${fmt(stats.Algebra.displayActive)})</text>
    <text x="${cx}" y="218" fill="#e2e8f0" font-size="11.5" font-weight="800" text-anchor="middle">Shape (${fmt(stats.Shape.displayActive)})</text>
    <text x="${cx - maxR - 8}" y="${cy + 4}" fill="#e2e8f0" font-size="11.5" font-weight="800" text-anchor="end">Data (${fmt(stats.Data.displayActive)})</text>
  </svg>`;
}

// =========================================================================
// SOUND FX, XP/GOLD, ARMOURY, MENTAL ARITHMETIC, TEACHER/PARENT & 8 BOSSES
// =========================================================================
const SoundFX = (() => {
  let ctx = null;
  function getCtx() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, type, duration, delay = 0, gainVal = 0.14) {
    if (!state.soundEnabled) return;
    try {
      const c = getCtx();
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, c.currentTime + delay);
      gain.gain.setValueAtTime(gainVal, c.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + delay + duration);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(c.currentTime + delay);
      osc.stop(c.currentTime + delay + duration);
    } catch (e) {}
  }
  return {
    click: () => tone(520, 'sine', 0.06, 0, 0.08),
    coin: () => { tone(987.77, 'sine', 0.1, 0, 0.12); tone(1318.51, 'sine', 0.2, 0.07, 0.14); },
    correct: () => { tone(523.25, 'triangle', 0.14, 0); tone(659.25, 'triangle', 0.14, 0.08); tone(783.99, 'triangle', 0.24, 0.16); },
    wrong: () => { tone(220, 'sawtooth', 0.18, 0, 0.12); tone(175, 'sawtooth', 0.26, 0.12, 0.12); },
    levelUp: () => { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 'triangle', 0.25, i * 0.09, 0.16)); },
    bossHit: () => { tone(140, 'square', 0.15, 0, 0.18); tone(440, 'sawtooth', 0.2, 0.05, 0.14); }
  };
})();

function toggleSound() {
  state.soundEnabled = !state.soundEnabled;
  saveState();
  updateSoundButton();
  if (state.soundEnabled) SoundFX.click();
}

function updateSoundButton() {
  const btn = document.getElementById('sound-toggle-btn');
  if (!btn) return;
  if (state.soundEnabled) {
    btn.textContent = '🔊 SFX On';
    btn.className = 'rounded-xl bg-slate-800/90 px-3 py-2 text-xs font-bold text-teal-300 ring-1 ring-slate-700 transition hover:bg-slate-700';
  } else {
    btn.textContent = '🔇 Muted';
    btn.className = 'rounded-xl bg-slate-900/90 px-3 py-2 text-xs font-bold text-slate-400 ring-1 ring-slate-800 transition hover:bg-slate-800';
  }
}

function getXpForNextLevel(lvl) {
  return 100 + (lvl - 1) * 45;
}

function getComboInfo(streak = sessionStreak) {
  if (streak >= 8) return { mult: 2.0, label: '👑 IGCSE Grandmaster', badge: '2.0× XP', cls: 'bg-amber-500/25 text-amber-200 ring-1 ring-amber-400/50' };
  if (streak >= 5) return { mult: 1.5, label: '⚡ Unstoppable', badge: '1.5× XP', cls: 'bg-violet-500/25 text-violet-200 ring-1 ring-violet-400/50' };
  if (streak >= 3) return { mult: 1.25, label: '🔥 Hot Streak', badge: '1.25× XP', cls: 'bg-orange-500/25 text-orange-200 ring-1 ring-orange-400/50' };
  return { mult: 1.0, label: '', badge: '1.0× XP', cls: 'bg-slate-800 text-slate-300' };
}

function getLevelProgress() {
  let remaining = state.xp || 0;
  let lvl = 1;
  while (lvl < 50) {
    const req = getXpForNextLevel(lvl);
    if (remaining >= req) {
      remaining -= req;
      lvl++;
    } else {
      break;
    }
  }
  const req = getXpForNextLevel(lvl);
  state.level = lvl;
  return { level: lvl, currentXp: remaining, nextXp: req, pct: lvl >= 50 ? 100 : Math.min(100, Math.round((remaining / req) * 100)) };
}

function awardXPAndGold(baseXp, baseGold, applyCombo = true) {
  const prevLvl = getLevelProgress().level;
  const combo = getComboInfo(sessionStreak);
  const gainedXp = applyCombo ? Math.round(baseXp * combo.mult) : baseXp;
  const gainedGold = applyCombo ? Math.round(baseGold * combo.mult) : baseGold;
  state.xp = (state.xp || 0) + gainedXp;
  state.gold = (state.gold || 0) + gainedGold;
  const after = getLevelProgress();
  saveState();
  if (after.level > prevLvl) {
    SoundFX.levelUp();
    showToast(`⬆️ LEVEL UP! You reached Hero Level ${after.level}!`);
  }
  return { gainedXp, gainedGold, mult: applyCombo ? combo.mult : 1.0, leveledUp: after.level > prevLvl, newLevel: after.level };
}

// =========================================================================
// GOLD ARMOURY ENGINE
// =========================================================================
function openArmouryModal() {
  SoundFX.click();
  renderArmouryItems();
  const modal = document.getElementById('armoury-modal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeArmouryModal() {
  const modal = document.getElementById('armoury-modal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function renderArmouryItems() {
  const bal = document.getElementById('armoury-gold-balance');
  if (bal) bal.textContent = `🪙 ${formatGold(state.gold || 0)} Gold`;

  const grid = document.getElementById('armoury-items-grid');
  if (!grid) return;

  const quests = window.IGCSE_QUESTS || [];

  grid.innerHTML = ARMOURY_ITEMS.map(item => {
    const canAfford = (state.gold || 0) >= item.cost;
    let statusBadge = '';
    let btnHtml = '';

    if (item.type === 'consumable') {
      let ownedCount = 0;
      if (item.id === 'hint-pack') ownedCount = state.inventory.hintTokens || 0;
      if (item.id === 'streak-freeze') ownedCount = state.inventory.streakFreezes || 0;
      if (item.id === 'boss-heart') ownedCount = state.inventory.bossExtraHearts || 0;

      if (item.id === 'rust-scroll') {
        const decayedTotal = quests.filter(q => getQuestProgress(q.id).decayedPts > 0).length;
        statusBadge = `<span class="rounded-full bg-orange-500/20 px-2 py-0.5 text-[10px] font-bold text-orange-300">${decayedTotal} Rusty Objectives</span>`;
      } else if (item.id === 'character-reroll') {
        const currentCfg = HERO_CLASSES[state.heroClass] || HERO_CLASSES.wizard;
        statusBadge = `<span class="rounded-full bg-teal-500/20 px-2 py-0.5 text-[10px] font-bold text-teal-300">Current: ${currentCfg.name}</span>`;
      } else {
        statusBadge = `<span class="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-teal-300">Owned: ${ownedCount}</span>`;
      }

      btnHtml = `<button onclick="buyArmouryItem('${item.id}')" ${canAfford ? '' : 'disabled'} class="w-full rounded-xl ${canAfford ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 hover:brightness-110' : 'bg-slate-800 text-slate-500 cursor-not-allowed'} px-3 py-2 text-xs font-black transition">
        ${item.id === 'character-reroll' ? 'Re-Roll' : 'Equip'} for 🪙 ${formatGold(item.cost)} Gold
      </button>`;
    } else {
      const unlocked = Boolean(state.unlockedCosmetics[item.id]);
      const isEquipped = (item.type === 'title' && state.equippedTitle === item.titleText) ||
                         (item.type === 'frame' && state.equippedFrame === item.frameClass);

      if (unlocked) {
        statusBadge = `<span class="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-black text-emerald-300">✓ Unlocked</span>`;
        btnHtml = isEquipped
          ? `<button onclick="unequipCosmetic('${item.type}')" class="w-full rounded-xl bg-teal-500/25 px-3 py-2 text-xs font-extrabold text-teal-200 ring-1 ring-teal-400/50 hover:bg-teal-500/35">Equipped (Click to Unequip)</button>`
          : `<button onclick="equipCosmetic('${item.id}')" class="w-full rounded-xl bg-sky-500/25 px-3 py-2 text-xs font-extrabold text-sky-200 ring-1 ring-sky-400/50 hover:bg-sky-500/35">Equip Now</button>`;
      } else {
        statusBadge = `<span class="rounded-full bg-violet-500/20 px-2 py-0.5 text-[10px] font-bold text-violet-300">Prestige</span>`;
        btnHtml = `<button onclick="buyArmouryItem('${item.id}')" ${canAfford ? '' : 'disabled'} class="w-full rounded-xl ${canAfford ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 hover:brightness-110' : 'bg-slate-800 text-slate-500 cursor-not-allowed'} px-3 py-2 text-xs font-black transition">
          Forge for 🪙 ${formatGold(item.cost)} Gold
        </button>`;
      }
    }

    return `
      <div class="flex flex-col justify-between rounded-2xl bg-slate-900/95 p-4 ring-1 ring-slate-800 space-y-3">
        <div>
          <div class="flex items-center justify-between gap-2">
            <span class="text-xl">${item.icon}</span>
            ${statusBadge}
          </div>
          <h4 class="mt-2 text-sm font-black text-white">${item.name}</h4>
          <p class="mt-1 text-[11px] leading-relaxed text-slate-400">${item.desc}</p>
        </div>
        ${btnHtml}
      </div>
    `;
  }).join('');
}

function buyArmouryItem(itemId) {
  const item = ARMOURY_ITEMS.find(i => i.id === itemId);
  if (!item || (state.gold || 0) < item.cost) {
    SoundFX.wrong();
    showToast('Not enough Gold Coins yet — keep mastering learning objectives!');
    return;
  }

  if (item.id === 'character-reroll') {
    SoundFX.click();
    closeArmouryModal();
    openHeroPickerModal(true);
    return;
  }

  if (item.id === 'rust-scroll') {
    let repaired = 0;
    (window.IGCSE_QUESTS || []).forEach(q => {
      const p = getQuestProgress(q.id);
      if (p.decayedPts > 0) {
        const rec = state.quests[q.id];
        rec.active = rec.peak;
        rec.lastPracticed = Date.now();
        repaired++;
      }
    });
    if (repaired === 0) {
      showToast('All your IGCSE objectives are already rust-free! Save your Gold.');
      return;
    }
    state.gold -= item.cost;
    SoundFX.coin();
    saveState();
    renderDashboard();
    renderQuests();
    renderArmouryItems();
    showToast(`🛡️ Rust Repair Scroll used! Restored ${repaired} objective(s) to full peak!`);
    return;
  }

  state.gold -= item.cost;
  SoundFX.coin();

  if (item.id === 'hint-pack') {
    state.inventory.hintTokens = (state.inventory.hintTokens || 0) + 3;
    showToast('💡 Forged +3 Full Clue Tokens!');
  } else if (item.id === 'streak-freeze') {
    state.inventory.streakFreezes = (state.inventory.streakFreezes || 0) + 1;
    showToast('🔥 Forged +1 Streak Freeze Charm!');
  } else if (item.id === 'boss-heart') {
    state.inventory.bossExtraHearts = (state.inventory.bossExtraHearts || 0) + 1;
    showToast('❤️ Forged +1 Boss Raid Extra Heart!');
  } else if (item.type === 'title') {
    state.unlockedCosmetics[item.id] = true;
    state.equippedTitle = item.titleText;
    showToast(`👑 Unlocked & equipped title: ${item.titleText}!`);
  } else if (item.type === 'frame') {
    state.unlockedCosmetics[item.id] = true;
    state.equippedFrame = item.frameClass;
    showToast(`✨ Unlocked & equipped ${item.name}!`);
  }

  saveState();
  renderDashboard();
  renderArmouryItems();
}

function equipCosmetic(itemId) {
  const item = ARMOURY_ITEMS.find(i => i.id === itemId);
  if (!item || !state.unlockedCosmetics[itemId]) return;
  SoundFX.click();
  if (item.type === 'title') state.equippedTitle = item.titleText;
  if (item.type === 'frame') state.equippedFrame = item.frameClass;
  saveState();
  renderDashboard();
  renderArmouryItems();
}

function unequipCosmetic(type) {
  SoundFX.click();
  if (type === 'title') state.equippedTitle = '';
  if (type === 'frame') state.equippedFrame = '';
  saveState();
  renderDashboard();
  renderArmouryItems();
}

function useHintToken() {
  if (!currentQuestion || (state.inventory.hintTokens || 0) <= 0) return;
  state.inventory.hintTokens--;
  saveState();
  renderDashboard();
  updateHintTokenButton();
  hintStage = 1;
  toggleHintBox();
  showToast('🔮 Used 1 Clue Token — full Step 1 & Step 2 method revealed!');
}

function updateHintTokenButton() {
  const btn = document.getElementById('use-hint-token-btn');
  if (!btn) return;
  const count = state.inventory.hintTokens || 0;
  if (count > 0) {
    btn.classList.remove('hidden');
    btn.textContent = `🔮 Full Clue Token (×${count})`;
  } else {
    btn.classList.add('hidden');
  }
}

// =========================================================================
// MENTAL ARITHMETIC ARENA (60-SECOND NON-CALCULATOR FLUENCY)
// =========================================================================
function openMentalMathModal() {
  SoundFX.click();
  resetMentalToSetup();
  const modal = document.getElementById('mental-math-modal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeMentalMathModal() {
  clearInterval(mentalGame.timerId);
  mentalGame.active = false;
  const modal = document.getElementById('mental-math-modal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function resetMentalToSetup() {
  clearInterval(mentalGame.timerId);
  mentalGame.active = false;
  document.getElementById('mental-setup-view').classList.remove('hidden');
  document.getElementById('mental-active-view').classList.add('hidden');
  document.getElementById('mental-summary-view').classList.add('hidden');
  document.getElementById('mental-modal-best').textContent = `${state.mentalBestScore || 0} pts`;
}

function generateMentalProblem(mode) {
  const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const types = mode === 'foundation'
    ? ['times', 'addsub', 'pct10', 'div']
    : mode === 'higher'
      ? ['squares', 'cubes', 'negatives', 'powers', 'fdp']
      : ['times', 'squares', 'pct10', 'negatives', 'fdp'];

  const t = types[rand(0, types.length - 1)];

  if (t === 'times') {
    const a = rand(3, 15), b = rand(4, 15);
    return { tag: 'MULTIPLICATION', prompt: `${a} × ${b} = ?`, ans: a * b };
  }
  if (t === 'div') {
    const b = rand(3, 12), ans = rand(4, 16);
    return { tag: 'DIVISION', prompt: `${b * ans} ÷ ${b} = ?`, ans };
  }
  if (t === 'addsub') {
    const a = rand(35, 180), b = rand(18, 95);
    return Math.random() < 0.5
      ? { tag: 'MENTAL ADDITION', prompt: `${a} + ${b} = ?`, ans: a + b }
      : { tag: 'MENTAL SUBTRACTION', prompt: `${a + b} − ${b} = ?`, ans: a };
  }
  if (t === 'pct10') {
    const pcts = [10, 20, 25, 50, 5, 15, 75];
    const p = pcts[rand(0, pcts.length - 1)];
    const base = rand(2, 20) * 20;
    return { tag: 'MENTAL PERCENTAGE', prompt: `${p}% of ${base} = ?`, ans: (p / 100) * base };
  }
  if (t === 'squares') {
    const n = rand(2, 20);
    return Math.random() < 0.55
      ? { tag: 'SQUARE NUMBERS', prompt: `${n}² = ?`, ans: n * n }
      : { tag: 'SQUARE ROOTS', prompt: `√${n * n} = ?`, ans: n };
  }
  if (t === 'cubes') {
    const cubes = [1, 2, 3, 4, 5, 6, 10];
    const n = cubes[rand(0, cubes.length - 1)];
    return Math.random() < 0.55
      ? { tag: 'CUBE NUMBERS', prompt: `${n}³ = ?`, ans: n * n * n }
      : { tag: 'CUBE ROOTS', prompt: `∛${n * n * n} = ?`, ans: n };
  }
  if (t === 'negatives') {
    const a = rand(-12, -2), b = rand(-9, 14);
    if (b === 0) return { tag: 'DIRECTED NUMBERS', prompt: `${a} × (−4) = ?`, ans: a * -4 };
    return Math.random() < 0.5
      ? { tag: 'DIRECTED NUMBERS', prompt: `${a} × ${b} = ?`, ans: a * b }
      : { tag: 'DIRECTED NUMBERS', prompt: `${a} − (${b}) = ?`, ans: a - b };
  }
  if (t === 'powers') {
    const bases = [[2, 4], [2, 5], [2, 6], [3, 3], [3, 4], [5, 3], [10, 4]];
    const [b, e] = bases[rand(0, bases.length - 1)];
    return { tag: 'INDICES', prompt: `${b}^${e} = ?`, ans: Math.pow(b, e) };
  }
  const pairs = [
    ['1/4 as a decimal', 0.25], ['3/4 as a decimal', 0.75], ['1/5 as a decimal', 0.2],
    ['3/5 as a decimal', 0.6], ['1/8 as a decimal', 0.125], ['3/8 as a decimal', 0.375],
    ['1/20 as a percentage (%)', 5], ['3/25 as a percentage (%)', 12], ['0.35 as a percentage (%)', 35]
  ];
  const [qTxt, ans] = pairs[rand(0, pairs.length - 1)];
  return { tag: 'FRACTIONS • DECIMALS • %', prompt: qTxt, ans };
}

function startMentalMath(mode) {
  SoundFX.click();
  clearInterval(mentalGame.timerId);
  mentalGame = {
    active: true,
    mode,
    timerId: null,
    remainingSec: 60,
    score: 0,
    streak: 0,
    bestStreak: 0,
    currentAnswer: null
  };

  document.getElementById('mental-setup-view').classList.add('hidden');
  document.getElementById('mental-summary-view').classList.add('hidden');
  document.getElementById('mental-active-view').classList.remove('hidden');
  document.getElementById('mental-feedback').textContent = '';

  updateMentalHud();
  nextMentalProblem();

  mentalGame.timerId = setInterval(() => {
    mentalGame.remainingSec--;
    updateMentalHud();
    if (mentalGame.remainingSec <= 0) {
      finishMentalMath();
    }
  }, 1000);
}

function updateMentalHud() {
  document.getElementById('mental-timer').textContent = formatClock(Math.max(0, mentalGame.remainingSec));
  document.getElementById('mental-score').textContent = `Score: ${mentalGame.score}`;
  document.getElementById('mental-streak').textContent = `🔥 ${mentalGame.streak}`;
}

function nextMentalProblem() {
  const prob = generateMentalProblem(mentalGame.mode);
  mentalGame.currentAnswer = prob.ans;
  document.getElementById('mental-category-tag').textContent = prob.tag;
  document.getElementById('mental-prompt').textContent = prob.prompt;
  const inp = document.getElementById('mental-input');
  inp.value = '';
  setTimeout(() => inp.focus(), 20);
}

function submitMentalAnswer() {
  if (!mentalGame.active) return;
  const inp = document.getElementById('mental-input');
  const raw = inp.value.trim().replace(/%/g, '');
  if (!raw) return;

  let val = Number(raw);
  if (raw.includes('/')) {
    const [n, d] = raw.split('/').map(Number);
    if (d) val = n / d;
  }

  const fb = document.getElementById('mental-feedback');
  if (Number.isFinite(val) && Math.abs(val - mentalGame.currentAnswer) < 1e-4) {
    SoundFX.correct();
    mentalGame.score++;
    mentalGame.streak++;
    mentalGame.bestStreak = Math.max(mentalGame.bestStreak, mentalGame.streak);
    fb.className = 'min-h-[1.25rem] text-center text-xs font-extrabold text-emerald-300';
    fb.textContent = '✓ Correct! (+1)';
    updateMentalHud();
    nextMentalProblem();
  } else {
    SoundFX.wrong();
    mentalGame.streak = 0;
    fb.className = 'min-h-[1.25rem] text-center text-xs font-extrabold text-rose-300';
    fb.textContent = `✕ Answer was ${mentalGame.currentAnswer}`;
    updateMentalHud();
    nextMentalProblem();
  }
}

function finishMentalMath() {
  clearInterval(mentalGame.timerId);
  mentalGame.active = false;
  document.getElementById('mental-active-view').classList.add('hidden');
  document.getElementById('mental-summary-view').classList.remove('hidden');

  const xpEarned = mentalGame.score * 6;
  const goldEarned = mentalGame.score * 3;
  if (xpEarned > 0 || goldEarned > 0) {
    awardXPAndGold(xpEarned, goldEarned, false);
    SoundFX.coin();
  }

  let newRecord = false;
  if (mentalGame.score > (state.mentalBestScore || 0)) {
    state.mentalBestScore = mentalGame.score;
    newRecord = true;
    saveState();
  }
  renderDashboard();

  document.getElementById('mental-sum-sub').textContent = newRecord
    ? '🎉 New Personal Record! Non-calculator speed unlocked.'
    : 'Solid Paper 1 mental arithmetic practice!';
  document.getElementById('mental-sum-score').textContent = `${mentalGame.score} pts`;
  document.getElementById('mental-sum-streak').textContent = String(mentalGame.bestStreak);
  document.getElementById('mental-sum-reward').textContent = `+${xpEarned} XP / +${goldEarned}🪙`;
}

// =========================================================================
// TEACHER & PARENT PROGRESS PORTAL
// =========================================================================
function buildParentSummaryData() {
  const quests = window.IGCSE_QUESTS || [];
  const stats = computeDomainStats('all');
  const domKeys = ['Number', 'Algebra', 'Shape', 'Data'];
  const unlockedGrades = domKeys.map(k => stats[k].displayActive).filter(g => g > 0);
  const avgGrade = unlockedGrades.length
    ? Math.round(unlockedGrades.reduce((acc, g) => acc + g, 0) / unlockedGrades.length)
    : 0;

  let totalActive = 0, totalPeak = 0, unlockedCount = 0, masteredCount = 0, decayedCount = 0;
  const rustyList = [];

  quests.forEach(q => {
    const p = getQuestProgress(q.id);
    totalActive += p.active;
    totalPeak += p.peak;
    if (p.achieved) unlockedCount++;
    if (p.active === 10) masteredCount++;
    if (p.decayedPts > 0) {
      decayedCount++;
      rustyList.push({ quest: q, progress: p });
    }
  });

  rustyList.sort((a, b) => b.progress.decayedPts - a.progress.decayedPts);
  const bossesCleared = Object.keys(state.bossesDefeated || {}).filter(k => state.bossesDefeated[k]).length;
  const clsCfg = HERO_CLASSES[state.heroClass] || HERO_CLASSES.wizard;

  return {
    quests,
    stats,
    domKeys,
    avgGrade,
    totalActive,
    totalPeak,
    maxPts: quests.length * 10,
    unlockedCount,
    masteredCount,
    decayedCount,
    rustyList,
    bossesCleared,
    clsCfg
  };
}

function openParentPortal() {
  SoundFX.click();
  renderParentPortal();
  const modal = document.getElementById('parent-portal-modal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeParentPortal() {
  const modal = document.getElementById('parent-portal-modal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function renderParentPortal() {
  const body = document.getElementById('parent-portal-body');
  if (!body) return;

  const d = buildParentSummaryData();
  const lvlProg = getLevelProgress();

  const domainRows = d.domKeys.map(dom => {
    const domQuests = d.quests.filter(q => q.domain === dom);
    const maxDomPts = Math.max(1, domQuests.length * 10);
    const pct = Math.round((d.stats[dom].activePts / maxDomPts) * 100);
    const gTxt = d.stats[dom].displayActive > 0 ? `Grade ${d.stats[dom].displayActive}` : 'Not yet graded';
    return `
      <div class="rounded-2xl bg-slate-900/90 p-3.5 ring-1 ring-slate-800 space-y-2">
        <div class="flex items-center justify-between text-xs">
          <span class="font-extrabold text-white">${dom} (${domQuests.length} objectives)</span>
          <span class="font-black text-teal-300">${gTxt} • ${d.stats[dom].activePts}/${maxDomPts} pts (${pct}%)</span>
        </div>
        <div class="h-2 w-full overflow-hidden rounded-full bg-slate-800">
          <div class="h-full rounded-full bg-gradient-to-r from-teal-400 to-sky-400" style="width:${pct}%"></div>
        </div>
      </div>
    `;
  }).join('');

  const focusItems = d.rustyList.slice(0, 6).map(({ quest, progress }) => `
    <div class="flex items-center justify-between gap-2 rounded-xl bg-slate-950/70 px-3 py-2 text-xs ring-1 ring-slate-800">
      <div>
        <span class="font-bold text-white">${escapeHtml(quest.title)}</span>
        <span class="ml-1.5 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">${escapeHtml(quest.gradeLabel)}</span>
      </div>
      <span class="font-extrabold text-orange-400">-${progress.decayedPts} pts decayed (${progress.active}/10)</span>
    </div>
  `).join('');

  const mistakeSummary = state.mistakes.slice(0, 5).map(m => `
    <div class="rounded-xl bg-slate-950/70 px-3 py-2 text-xs ring-1 ring-slate-800">
      <div class="flex items-center justify-between">
        <span class="font-bold text-white">${escapeHtml(m.questTitle)} (${escapeHtml(m.gradeLabel)})</span>
        <span class="text-[11px] text-rose-300">Answered: <strong>${escapeHtml(m.userAnswer)}</strong> • Correct: <strong class="text-emerald-300">${escapeHtml(m.correctAnswer)}</strong></span>
      </div>
    </div>
  `).join('');

  body.innerHTML = `
    <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <div class="rounded-2xl bg-slate-900/90 p-3.5 ring-1 ring-slate-800">
        <div class="text-[11px] font-bold text-slate-400">Estimated IGCSE Grade</div>
        <div class="mt-1 text-xl font-black text-amber-300">${d.avgGrade > 0 ? `Grade ${d.avgGrade}` : 'In Progress'}</div>
        <div class="text-[10px] text-slate-400">Hero Lv. ${lvlProg.level} • ${d.clsCfg.name}</div>
      </div>
      <div class="rounded-2xl bg-slate-900/90 p-3.5 ring-1 ring-slate-800">
        <div class="text-[11px] font-bold text-slate-400">Objectives Unlocked</div>
        <div class="mt-1 text-xl font-black text-teal-300">${d.unlockedCount} / ${d.quests.length}</div>
        <div class="text-[10px] text-slate-400">${d.masteredCount} fully mastered (10/10)</div>
      </div>
      <div class="rounded-2xl bg-slate-900/90 p-3.5 ring-1 ring-slate-800">
        <div class="text-[11px] font-bold text-slate-400">Active Mastery Points</div>
        <div class="mt-1 text-xl font-black text-sky-300">${d.totalActive} / ${d.maxPts}</div>
        <div class="text-[10px] text-slate-400">${d.decayedCount} objective(s) need revision</div>
      </div>
      <div class="rounded-2xl bg-slate-900/90 p-3.5 ring-1 ring-slate-800">
        <div class="text-[11px] font-bold text-slate-400">Fluency &amp; Boss Raids</div>
        <div class="mt-1 text-xl font-black text-emerald-300">${d.bossesCleared} / 8 Bosses</div>
        <div class="text-[10px] text-slate-400">Mental Maths Best: ${state.mentalBestScore || 0} pts</div>
      </div>
    </div>

    <div class="space-y-2.5">
      <h4 class="text-xs font-black uppercase tracking-wider text-slate-300">Edexcel IGCSE Strand Breakdown</h4>
      <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        ${domainRows}
      </div>
    </div>

    <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <div class="rounded-2xl bg-slate-900/90 p-4 ring-1 ring-slate-800 space-y-2.5">
        <h4 class="text-xs font-black uppercase tracking-wider text-orange-300">📌 Recommended Revision Topics (Spaced Decay)</h4>
        ${focusItems || '<p class="text-xs text-slate-400">No decayed topics! All practised objectives are up to date.</p>'}
      </div>
      <div class="rounded-2xl bg-slate-900/90 p-4 ring-1 ring-slate-800 space-y-2.5">
        <h4 class="text-xs font-black uppercase tracking-wider text-rose-300">🔍 Recent Mistake Log (${state.mistakes.length} saved)</h4>
        ${mistakeSummary || '<p class="text-xs text-slate-400">No unresolved mistakes logged yet.</p>'}
      </div>
    </div>
  `;
}

async function copyParentReport() {
  const d = buildParentSummaryData();
  const lvlProg = getLevelProgress();
  const dateStr = new Date().toLocaleDateString('en-GB');
  const lines = [
    `EDEXCEL IGCSE MATHS QUEST — PROGRESS REPORT (${dateStr})`,
    `Hero: ${d.clsCfg.name} (Level ${lvlProg.level} • ${formatGold(state.xp || 0)} XP)`,
    `Overall Estimated Grade: ${d.avgGrade > 0 ? 'Grade ' + d.avgGrade : 'In Progress'}`,
    `Objectives Unlocked (5+/10): ${d.unlockedCount} / ${d.quests.length} | Mastered (10/10): ${d.masteredCount}`,
    `Active Points: ${d.totalActive} / ${d.maxPts} | Decayed Topics Needing Review: ${d.decayedCount}`,
    `Boss Raids Conquered: ${d.bossesCleared} / 8 | Mental Arithmetic Best: ${state.mentalBestScore || 0} pts`,
    ``,
    `STRAND BREAKDOWN:`,
    ...d.domKeys.map(k => `- ${k}: ${d.stats[k].displayActive > 0 ? 'Grade ' + d.stats[k].displayActive : 'Unranked'} (${d.stats[k].activePts} active pts)`),
    ``,
    d.rustyList.length
      ? `PRIORITY REVISION TOPICS:\n` + d.rustyList.slice(0, 5).map(r => `- ${r.quest.title} (${r.quest.gradeLabel})`).join('\n')
      : `PRIORITY REVISION TOPICS: None — all practised topics are fresh!`
  ];
  const reportText = lines.join('\n');
  try {
    await navigator.clipboard.writeText(reportText);
    showToast('📋 Teacher / Parent Progress Report copied to clipboard!');
  } catch {
    showToast('Report ready — use Print or Export Save to share.');
  }
}

// =========================================================================
// DAILY 5-A-DAY STARTER
// =========================================================================
function startFiveADay() {
  SoundFX.click();
  closeQuestModal();

  const quests = window.IGCSE_QUESTS || [];
  if (!quests.length) return;

  const pool = getFilteredQuests();
  const candidates = pool.length ? pool : quests;
  const prioritized = [...candidates].sort((a, b) => {
    const pA = getQuestProgress(a.id);
    const pB = getQuestProgress(b.id);
    if (pB.decayedPts !== pA.decayedPts) return pB.decayedPts - pA.decayedPts;
    return pA.active - pB.active;
  });

  const selected = [];
  for (const q of prioritized) {
    if (!selected.find(x => x.id === q.id)) selected.push(q);
    if (selected.length === 5) break;
  }
  while (selected.length < 5) {
    selected.push(pick(candidates));
  }

  fiveADay = {
    active: true,
    queue: selected,
    index: 0,
    correct: 0,
    bestStreak: 0
  };

  document.getElementById('sprint-live-bar').classList.add('hidden');
  document.getElementById('boss-live-bar').classList.add('hidden');
  document.getElementById('sprint-summary-body').classList.add('hidden');
  document.getElementById('boss-summary-body').classList.add('hidden');
  document.getElementById('five-a-day-bar').classList.remove('hidden');
  document.getElementById('q-active-body').classList.remove('hidden');
  document.getElementById('q-modal-footer').classList.remove('hidden');

  document.getElementById('quest-modal').classList.remove('hidden');
  document.getElementById('quest-modal').classList.add('flex');
  nextQuestQuestion();
}

function finishFiveADay() {
  fiveADay.active = false;
  document.getElementById('five-a-day-bar').classList.add('hidden');
  document.getElementById('q-active-body').classList.add('hidden');
  document.getElementById('q-modal-footer').classList.add('hidden');
  document.getElementById('sprint-summary-body').classList.remove('hidden');

  const bonusGold = fiveADay.correct >= 3 ? 100 : 40;
  awardXPAndGold(75, bonusGold, false);
  SoundFX.coin();
  renderDashboard();

  const acc = Math.round((fiveADay.correct / 5) * 100);
  document.getElementById('sprint-sum-badge').textContent = '🌟';
  document.getElementById('sprint-summary-title').textContent = 'Daily 5-a-Day Complete!';
  document.getElementById('sprint-summary-sub').textContent = `You earned a +${bonusGold} 🪙 Gold Starter Bonus!`;
  document.getElementById('sum-score').textContent = `${fiveADay.correct} / 5`;
  document.getElementById('sum-acc').textContent = `${acc}%`;
  document.getElementById('sum-streak').textContent = String(fiveADay.bestStreak);
}

// =========================================================================
// 8 GRADE BOSS RAIDS
// =========================================================================
const GRADE_BOSSES = {
  2: { id: 'boss-g2', gradeNum: 2, imgKey: 'boss_g2', name: 'The Fraction Gargoyle', arena: 'Stone Bastion', hp: 10, maxMistakes: 1, icon: '🗿', accent: '#94a3b8', desc: '10 HP • Only 1 mistake allowed! Rapid-fire Number & Shape fundamentals.' },
  3: { id: 'boss-g3', gradeNum: 3, imgKey: 'boss_chronos', name: 'Chronos, Keeper of Ratios', arena: 'Clockwork Vault', hp: 10, maxMistakes: 1, icon: '⏳', accent: '#fbbf24', desc: '10 HP • Only 1 mistake allowed! Ratio, Percentages & Angle properties.' },
  4: { id: 'boss-g4', gradeNum: 4, imgKey: 'boss_g4', name: 'Algebraic Chimera', arena: 'Runic Foundry', hp: 10, maxMistakes: 1, icon: '🦁', accent: '#f97316', desc: '10 HP • Only 1 mistake allowed! Linear equations, sequences & area/perimeter.' },
  5: { id: 'boss-g5', gradeNum: 5, imgKey: 'boss_g5', name: 'Pythagoras the Iron Titan', arena: 'Obsidian Forge', hp: 10, maxMistakes: 1, icon: '⚒️', accent: '#38bdf8', desc: '10 HP • Only 1 mistake allowed! Trigonometry, simultaneous & probability.' },
  6: { id: 'boss-g6', gradeNum: 6, imgKey: 'boss_g6', name: 'Serpent of the Surd Abyss', arena: 'Emerald Cavern', hp: 10, maxMistakes: 1, icon: '🐍', accent: '#10b981', desc: '10 HP • Only 1 mistake allowed! Surds, quadratics & compound measures.' },
  7: { id: 'boss-g7', gradeNum: 7, imgKey: 'boss_g7', name: 'Archon of Circle Theorems', arena: 'Astral Observatory', hp: 10, maxMistakes: 1, icon: '🔭', accent: '#818cf8', desc: '10 HP • Only 1 mistake allowed! Circle theorems, sine/cosine & fractions.' },
  8: { id: 'boss-g8', gradeNum: 8, imgKey: 'boss_g8', name: 'Leviathan of Vectors', arena: 'Void Nexus', hp: 10, maxMistakes: 1, icon: '🌊', accent: '#2dd4bf', desc: '10 HP • Only 1 mistake allowed! Vectors, iteration, histograms & functions.' },
  9: { id: 'boss-g9', gradeNum: 9, imgKey: 'boss_g9', name: 'Omega, Sovereign of Calculus', arena: 'Celestial Citadel', hp: 10, maxMistakes: 1, icon: '👑', accent: '#f43f5e', desc: '10 HP • Only 1 mistake allowed! Differentiation, 3D trig & non-linear systems.' }
};

let bossBattle = {
  active: false,
  boss: null,
  bossHp: 10,
  bossMaxHp: 10,
  playerHearts: 2,
  maxHearts: 2,
  pool: [],
  hitsLanded: 0,
  critsLanded: 0,
  questionsFaced: 0,
  lastGradeNum: 2
};

let hintStage = 0;

function getGradeBossLockStatus(gradeNum) {
  const gradeQuests = (window.IGCSE_QUESTS || []).filter(q => q.gradeNum === gradeNum);
  const totalCount = gradeQuests.length;
  const completedCount = gradeQuests.filter(q => getQuestProgress(q.id).achieved).length;
  const unlocked = totalCount > 0 && completedCount === totalCount;
  return { unlocked, completedCount, totalCount };
}

function renderBossPortrait(boss) {
  const imgSrc = `${GITHUB_AVATAR_BASE}${boss.imgKey}.jpeg`;
  const fallbackSvg = `
    <div class="relative flex h-full w-full items-center justify-center bg-gradient-to-br from-rose-950 via-slate-900 to-purple-950">
      <svg viewBox="0 0 64 64" class="h-12 w-12">
        <circle cx="32" cy="34" r="20" fill="${boss.accent}" fill-opacity="0.22" stroke="${boss.accent}" stroke-width="2.5"/>
        <path d="M14 18 L22 27 M50 18 L42 27" stroke="${boss.accent}" stroke-width="3" stroke-linecap="round"/>
        <circle cx="25" cy="32" r="3" fill="#fef08a"/>
        <circle cx="39" cy="32" r="3" fill="#fef08a"/>
        <path d="M23 43 Q32 37 41 43" fill="none" stroke="#fda4af" stroke-width="2.5" stroke-linecap="round"/>
      </svg>
      <span class="pointer-events-none absolute bottom-0.5 right-1 text-xs drop-shadow">${boss.icon}</span>
    </div>
  `.trim();
  const encodedFallback = encodeURIComponent(fallbackSvg);
  return `
    <img src="${imgSrc}"
         alt="${escapeHtml(boss.name)}"
         class="h-full w-full object-cover object-top"
         onerror="this.onerror=null; this.parentElement.innerHTML = decodeURIComponent('${encodedFallback}');" />
  `;
}

function startBossRaid(gradeNum) {
  const boss = GRADE_BOSSES[gradeNum];
  if (!boss) return;

  const lockStatus = getGradeBossLockStatus(gradeNum);
  if (!lockStatus.unlocked) {
    SoundFX.wrong();
    showToast(`🔒 Complete all ${lockStatus.totalCount} quests in this grade first (${lockStatus.completedCount}/${lockStatus.totalCount} unlocked)!`);
    return;
  }

  const pool = (window.IGCSE_QUESTS || []).filter(q => q.gradeNum === gradeNum);
  if (!pool.length) return;

  SoundFX.click();
  clearInterval(sprint.timerId);
  sprint.active = false;
  fiveADay.active = false;

  let startHearts = 2;
  if ((state.inventory.bossExtraHearts || 0) > 0) {
    state.inventory.bossExtraHearts--;
    startHearts = 3;
    saveState();
    renderDashboard();
    showToast('❤️ Extra Boss Heart active! You enter with 3 Hearts (2 mistakes allowed)!');
  }

  bossBattle = {
    active: true,
    boss,
    bossHp: boss.hp,
    bossMaxHp: boss.hp,
    playerHearts: startHearts,
    maxHearts: startHearts,
    pool,
    hitsLanded: 0,
    critsLanded: 0,
    questionsFaced: 0,
    lastGradeNum: gradeNum
  };

  document.getElementById('sprint-live-bar').classList.add('hidden');
  document.getElementById('five-a-day-bar').classList.add('hidden');
  document.getElementById('sprint-summary-body').classList.add('hidden');
  document.getElementById('boss-summary-body').classList.add('hidden');
  document.getElementById('boss-live-bar').classList.remove('hidden');
  document.getElementById('q-active-body').classList.remove('hidden');
  document.getElementById('q-modal-footer').classList.remove('hidden');

  document.getElementById('quest-modal').classList.remove('hidden');
  document.getElementById('quest-modal').classList.add('flex');
  updateBossLiveBar();
  nextQuestQuestion();
}

function retryCurrentBoss() {
  startBossRaid(bossBattle.lastGradeNum || 2);
}

function updateBossLiveBar() {
  if (!bossBattle.active || !bossBattle.boss) return;
  const b = bossBattle.boss;
  const totalActive = (window.IGCSE_QUESTS || []).reduce((sum, q) => sum + getQuestProgress(q.id).active, 0);
  const stage = getStageInfo(totalActive).stage;
  const clsCfg = HERO_CLASSES[state.heroClass] || HERO_CLASSES.wizard;

  const mistakesLeft = Math.max(0, bossBattle.playerHearts - 1);
  document.getElementById('boss-arena-pill').textContent = `${b.icon} ${b.arena}`;
  document.getElementById('boss-live-name').textContent = b.name;
  document.getElementById('boss-mistake-pill').textContent = mistakesLeft > 0 ? `⚠️ ${mistakesLeft} Mistake${mistakesLeft === 1 ? '' : 's'} Left` : '🚨 FINAL HEART';
  document.getElementById('boss-mistake-pill').className = mistakesLeft > 0
    ? 'rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-black text-amber-200 ring-1 ring-amber-400/40'
    : 'rounded-full bg-rose-600/35 px-2.5 py-0.5 text-[10px] font-black text-rose-200 ring-1 ring-rose-400/60 animate-pulse';

  const hearts = '❤️'.repeat(Math.max(0, bossBattle.playerHearts)) + '🖤'.repeat(Math.max(0, bossBattle.maxHearts - bossBattle.playerHearts));
  document.getElementById('boss-player-hearts').textContent = hearts;
  document.getElementById('boss-hp-text').textContent = `HP ${Math.max(0, bossBattle.bossHp)} / ${bossBattle.bossMaxHp}`;
  const hpPct = Math.max(0, Math.round((bossBattle.bossHp / bossBattle.bossMaxHp) * 100));
  document.getElementById('boss-hp-bar').style.width = `${hpPct}%`;

  const combo = getComboInfo(sessionStreak);
  document.getElementById('boss-combo-pill').textContent = sessionStreak >= 3 ? `⚔️ ${sessionStreak} Streak • ${combo.badge}` : `${combo.badge}`;

  const pAvatar = document.getElementById('boss-player-avatar');
  if (pAvatar) {
    pAvatar.className = 'h-16 w-12 shrink-0 overflow-hidden rounded-xl bg-slate-900 ring-1 ring-teal-400/40 [&>div>span]:hidden';
    pAvatar.innerHTML = renderHeroAvatar(state.heroClass, stage);
  }
  document.getElementById('boss-player-label').textContent = clsCfg.name;
  document.getElementById('boss-player-sub').textContent = `${bossBattle.playerHearts}/${bossBattle.maxHearts} Hearts • ${mistakesLeft} Mistake${mistakesLeft === 1 ? '' : 's'} Max`;

  const eAvatar = document.getElementById('boss-enemy-avatar');
  if (eAvatar) eAvatar.innerHTML = renderBossPortrait(b);
  document.getElementById('boss-enemy-title').textContent = b.name;
  document.getElementById('boss-enemy-hp-sub').textContent = `${Math.max(0, bossBattle.bossHp)} / ${bossBattle.bossMaxHp} HP`;
  document.getElementById('boss-q-counter').textContent = `Q${Math.max(1, bossBattle.questionsFaced)} • ${Math.max(0, bossBattle.bossHp)} HP left`;
}

function triggerBossVisualHit(isCrit) {
  const modalCard = document.querySelector('#quest-modal > div');
  const enemyFighter = document.getElementById('boss-enemy-fighter');
  const enemyAvatar = document.getElementById('boss-enemy-avatar');
  const vsBadge = document.getElementById('boss-vs-badge');

  if (modalCard) {
    modalCard.classList.remove('animate-boss-shake');
    void modalCard.offsetWidth;
    modalCard.classList.add('animate-boss-shake');
  }
  if (enemyFighter) {
    enemyFighter.classList.remove('animate-boss-recoil');
    void enemyFighter.offsetWidth;
    enemyFighter.classList.add('animate-boss-recoil');
  }
  if (vsBadge) {
    vsBadge.textContent = isCrit ? '2× CRIT!' : 'HIT!';
    setTimeout(() => { if (vsBadge) vsBadge.textContent = 'VS'; }, 600);
  }
  if (enemyAvatar) {
    const burst = document.createElement('div');
    burst.className = 'boss-hit-burst pointer-events-none left-1/2 top-1/2 z-10 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black text-slate-950 shadow-lg';
    burst.textContent = isCrit ? '⚡-2' : '⚔️-1';
    enemyAvatar.appendChild(burst);
    setTimeout(() => burst.remove(), 600);
  }
}

function triggerBossCounterAttack() {
  const modalCard = document.querySelector('#quest-modal > div');
  const enemyFighter = document.getElementById('boss-enemy-fighter');
  const playerFighter = document.getElementById('boss-player-fighter');
  const vsBadge = document.getElementById('boss-vs-badge');

  if (modalCard) {
    modalCard.classList.remove('animate-boss-shake');
    void modalCard.offsetWidth;
    modalCard.classList.add('animate-boss-shake');
  }
  if (enemyFighter) {
    enemyFighter.classList.remove('animate-boss-lunge');
    void enemyFighter.offsetWidth;
    enemyFighter.classList.add('animate-boss-lunge');
  }
  if (playerFighter) {
    playerFighter.classList.remove('animate-player-flinch');
    void playerFighter.offsetWidth;
    playerFighter.classList.add('animate-player-flinch');
  }
  if (vsBadge) {
    vsBadge.textContent = '💥 KO!';
    setTimeout(() => { if (vsBadge) vsBadge.textContent = 'VS'; }, 650);
  }
}

function finishBossBattle(victory) {
  const b = bossBattle.boss;
  bossBattle.active = false;
  document.getElementById('q-active-body').classList.add('hidden');
  document.getElementById('q-modal-footer').classList.add('hidden');
  document.getElementById('boss-summary-body').classList.remove('hidden');

  if (victory) {
    SoundFX.levelUp();
    const firstTime = !state.bossesDefeated[b.id];
    state.bossesDefeated[b.id] = true;

    let repairedCount = 0;
    (window.IGCSE_QUESTS || []).filter(q => q.gradeNum === b.gradeNum).forEach(q => {
      const p = getQuestProgress(q.id);
      if (p.decayedPts > 0) {
        const rec = state.quests[q.id] || { peak: 0, active: 0, lastPracticed: 0, completions: 0 };
        rec.lastPracticed = Date.now();
        rec.completions = Math.max(rec.completions, 0) + 1;
        state.quests[q.id] = rec;
        repairedCount++;
      }
    });

    const res = awardXPAndGold(350, 150, false);
    saveState();
    renderDashboard();
    renderQuests();

    document.getElementById('boss-sum-icon').textContent = '👑';
    document.getElementById('boss-sum-title').textContent = `Victory! ${b.name} Defeated!`;
    document.getElementById('boss-sum-sub').textContent = `${b.arena} conquered • ${bossBattle.hitsLanded} hits landed (${bossBattle.critsLanded} crits) • ${bossBattle.questionsFaced} questions faced`;
    document.getElementById('boss-sum-rewards').innerHTML = `
      <div class="font-extrabold text-amber-300">🏆 10-HP Boss Raid Rewards:</div>
      <div>• <strong class="text-sky-300">+${res.gainedXp} XP</strong> &amp; <strong class="text-amber-300">+${res.gainedGold} 🪙 Gold</strong> awarded to your Hero!</div>
      <div>• <strong class="text-amber-300">Gold Boss Crest</strong> ${firstTime ? 'permanently stamped' : 're-affirmed'} on Grade ${b.gradeNum === 2 ? '1–2' : b.gradeNum}!</div>
      <div>• <strong class="text-emerald-300">Mastery Shield Charge:</strong> ${repairedCount > 0 ? `${repairedCount} decayed objective(s) fortified in this grade!` : 'All objectives in this grade are already rust-free!'}</div>
    `;
  } else {
    SoundFX.wrong();
    document.getElementById('boss-sum-icon').textContent = '💀';
    document.getElementById('boss-sum-title').textContent = `Defeated by ${b.name}`;
    document.getElementById('boss-sum-sub').textContent = `${b.name} still had ${bossBattle.bossHp}/${bossBattle.bossMaxHp} HP left.`;
    document.getElementById('boss-sum-rewards').innerHTML = `
      <div class="font-extrabold text-rose-300">Combat Debrief:</div>
      <div>• You ran out of Hearts during the Boss Raid.</div>
      <div>• Missed questions were saved to your <strong>Mistake Log</strong> for review.</div>
      <div>• Tip: Forge a <strong>❤️ Boss Raid Extra Heart</strong> in the Armoury or build a <strong>3+ streak</strong> for <strong>2× Critical Damage</strong>!</div>
    `;
  }
}

function buildProgressiveHints(qObj, questMeta) {
  const rawHint = (qObj.hint || '').trim();
  const sol = (qObj.solution || '').trim();
  const parts = rawHint.split(/(?<=[.!?;])\s+/).filter(Boolean);

  let step1 = '';
  let step2 = '';

  if (parts.length >= 2) {
    step1 = parts[0];
    step2 = parts.slice(1).join(' ');
  } else if (rawHint.includes('→') || rawHint.includes('->')) {
    const sp = rawHint.split(/→|->/);
    step1 = sp[0].trim();
    step2 = sp.slice(1).join(' → ').trim();
  } else {
    step1 = rawHint || `Identify the key ${questMeta?.domain || 'IGCSE'} rule for ${questMeta?.title || 'this objective'}.`;
    const solClauses = sol.split(/(?<=[.;])\s+/).filter(Boolean);
    if (solClauses.length >= 2) {
      step2 = solClauses[0].replace(/=\s*[-+]?\d+(\.\d+)?\s*$/, '= ?');
    } else {
      step2 = `Substitute the given values carefully into the setup above and simplify step-by-step.`;
    }
  }
  return { step1, step2 };
}

function formatEdexcelWorkedSolution(solHtml) {
  if (!solHtml) return '';
  const segments = solHtml.split(/(?:\s*<br\s*\/?>\s*|\s*→\s*|\.\s+(?=[A-Z0-9]))/).map(s => s.trim()).filter(Boolean);
  if (segments.length <= 1) {
    return `<div class="mt-2 space-y-1.5 border-t border-white/10 pt-2">
      <div><span class="mark-badge-m1">M1</span><span class="mark-badge-a1">A1</span><span>${solHtml}</span></div>
    </div>`;
  }
  const rows = segments.map((seg, idx) => {
    const isLast = idx === segments.length - 1;
    const badge = isLast
      ? '<span class="mark-badge-a1">A1 Accuracy</span>'
      : `<span class="mark-badge-m1">M1 Method${segments.length > 2 ? ' ' + (idx + 1) : ''}</span>`;
    return `<div class="flex items-start gap-1">${badge}<span class="flex-1">${seg}</span></div>`;
  }).join('');
  return `<div class="mt-2 space-y-1.5 border-t border-white/10 pt-2">${rows}</div>`;
}

function getDiagramCallout(questMeta, visualHtml) {
  const text = ((questMeta?.title || '') + ' ' + (questMeta?.syllabus || '') + ' ' + (visualHtml || '')).toLowerCase();
  if (text.includes('circle') || text.includes('tangent') || text.includes('chord') || text.includes('cyclic')) {
    return '📐 Circle Theorem Key: Angle at centre = 2 × angle at circumference • Tangent ⊥ radius (90°) • Opposite angles in cyclic quad sum to 180°.';
  }
  if (text.includes('trig') || text.includes('pythagoras') || text.includes('sin') || text.includes('cos') || text.includes('tan') || text.includes('right')) {
    return '📐 Right-Angled Triangle Key: a² + b² = c² (c = hypotenuse opposite 90°) • SOH CAH TOA: sin θ = O/H, cos θ = A/H, tan θ = O/A.';
  }
  if (text.includes('tree') || text.includes('prob')) {
    return '🎲 Probability Tree Key: Each pair of branches sums to 1 • Multiply along branches (AND) • Add separate end outcomes (OR).';
  }
  if (text.includes('vector')) {
    return '🧭 Vector Geometry Key: Follow arrow directions (+a with arrow, −a against arrow) • Parallel vectors are scalar multiples (k·v).';
  }
  if (text.includes('cumulative') || text.includes('histogram') || text.includes('frequency') || text.includes('box')) {
    return '📊 Data Graph Key: Median = 50% of total frequency • IQR = Q3 (75%) − Q1 (25%) • Histogram Frequency = Frequency Density × Class Width.';
  }
  if (text.includes('sector') || text.includes('arc')) {
    return '🍕 Sector & Arc Key: Arc Length = (θ/360) × 2πr • Sector Area = (θ/360) × πr².';
  }
  return '🔍 Diagram Tip: Tap the diagram or click "Enlarge Diagram" to zoom in and inspect all labelled lengths, angles, and coordinates.';
}

let currentSvgZoom = 1.25;
function openSvgInspector() {
  if (!currentQuestion || !currentQuestion.visual) return;
  SoundFX.click();
  document.getElementById('svg-zoom-title').textContent = `${currentQuest?.title || 'Diagram'} (${currentQuest?.gradeLabel || ''})`;
  document.getElementById('svg-zoom-stage').innerHTML = currentQuestion.visual;
  document.getElementById('svg-zoom-callout').textContent = getDiagramCallout(currentQuest, currentQuestion.visual);
  setSvgZoomScale(1.25);
  const modal = document.getElementById('svg-zoom-modal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function setSvgZoomScale(scale) {
  currentSvgZoom = scale;
  const stage = document.getElementById('svg-zoom-stage');
  if (stage) stage.style.transform = `scale(${scale})`;
}

function closeSvgInspector() {
  const modal = document.getElementById('svg-zoom-modal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function renderDashboard() {
  const quests = window.IGCSE_QUESTS || [];
  const stats = computeDomainStats(state.tierFilter);
  const scale = getRadarScaleConfig(state.tierFilter);
  const totalObjs = quests.length;
  const maxPts = totalObjs * 10;
  let totalActive = 0, achievedCount = 0, decayedQuests = 0;

  quests.forEach(q => {
    const p = getQuestProgress(q.id);
    totalActive += p.active;
    if (p.achieved) achievedCount++;
    if (p.decayedPts > 0) decayedQuests++;
  });

  const stageInfo = getStageInfo(totalActive);
  const clsCfg = HERO_CLASSES[state.heroClass] || HERO_CLASSES.wizard;
  const shownStage = stageInfo.stage;
  const stageSubtitle = clsCfg.stageTitles[shownStage - 1];
  const domKeys = ['Number', 'Algebra', 'Shape', 'Data'];
  const unlockedGrades = domKeys.map(k => stats[k].displayActive).filter(g => g > 0);
  const avgGrade = unlockedGrades.length
    ? Math.round(unlockedGrades.reduce((acc, g) => acc + g, 0) / unlockedGrades.length)
    : 0;

  document.getElementById('header-subtitle').textContent = `Grades 1–9 Progression • ${totalObjs} Learning Objectives • Armoury, Mental Maths & Exam Sprint`;

  const avatarBox = document.getElementById('hero-avatar-box');
  avatarBox.className = `flex h-52 w-40 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 p-1 shadow-xl transition-all ${state.equippedFrame || 'ring-2 ring-teal-500/40'}`;
  avatarBox.innerHTML = renderHeroAvatar(state.heroClass, shownStage);

  document.getElementById('hero-rank-badge').textContent = stageInfo.label;

  const titleBadge = document.getElementById('hero-custom-title-badge');
  if (titleBadge) {
    if (state.equippedTitle) {
      titleBadge.textContent = state.equippedTitle;
      titleBadge.classList.remove('hidden');
    } else {
      titleBadge.classList.add('hidden');
    }
  }

  document.getElementById('hero-grade-display').textContent = avgGrade > 0 ? `Overall: Grade ${avgGrade}` : 'Overall: Grade —';
  document.getElementById('hero-class-name').textContent = `${clsCfg.name} (${stageSubtitle})`;

  const goldVal = formatGold(state.gold || 0);
  document.getElementById('hero-gold-badge').textContent = `🪙 ${goldVal} Gold`;
  const navGold = document.getElementById('nav-gold-count');
  if (navGold) navGold.textContent = goldVal;

  const freezePill = document.getElementById('hero-streak-freeze-pill');
  if (freezePill) {
    const fCount = state.inventory.streakFreezes || 0;
    freezePill.classList.toggle('hidden', fCount <= 0);
    freezePill.textContent = `🔥 Freeze ×${fCount}`;
  }
  const bossHeartPill = document.getElementById('hero-boss-heart-pill');
  if (bossHeartPill) {
    const hCount = state.inventory.bossExtraHearts || 0;
    bossHeartPill.classList.toggle('hidden', hCount <= 0);
    bossHeartPill.textContent = `❤️ Boss +${hCount}`;
  }

  document.getElementById('hero-power-display').textContent = `${totalActive} / ${maxPts} pts`;
  const lvlProg = getLevelProgress();
  const comboInfo = getComboInfo(sessionStreak);
  const bossCount = Object.keys(state.bossesDefeated || {}).filter(k => state.bossesDefeated[k]).length;
  document.getElementById('hero-level-badge').textContent = `⚡ Lv. ${lvlProg.level} (${formatGold(state.xp || 0)} XP)`;
  const cBadge = document.getElementById('hero-combo-badge');
  cBadge.textContent = comboInfo.label ? `${comboInfo.label} • ${comboInfo.badge}` : comboInfo.badge;
  cBadge.className = `rounded-full px-2 py-0.5 text-[10px] font-extrabold ${comboInfo.cls}`;
  document.getElementById('hero-xp-text').textContent = lvlProg.level >= 50 ? 'MAX LEVEL' : `${lvlProg.currentXp} / ${lvlProg.nextXp} XP`;
  document.getElementById('hero-xp-bar').style.width = `${lvlProg.pct}%`;
  document.getElementById('streak-banner').textContent = `🔥 Best Streak: ${state.bestStreak} • 👑 Bosses: ${bossCount}/8`;
  updateSoundButton();
  applyTheme();

  const evoHint = document.getElementById('hero-evolution-hint');
  if (evoHint) {
    evoHint.innerHTML = getNextEvolutionHint(totalActive, lvlProg.level);
  }

  document.getElementById('dom-tab-All').textContent = `All (${totalObjs})`;
  document.getElementById('dom-tab-Number').textContent = `Number • STR (${quests.filter(q => q.domain === 'Number').length})`;
  document.getElementById('dom-tab-Algebra').textContent = `Algebra • MAG (${quests.filter(q => q.domain === 'Algebra').length})`;
  document.getElementById('dom-tab-Shape').textContent = `Shape • AGI (${quests.filter(q => q.domain === 'Shape').length})`;
  document.getElementById('dom-tab-Data').textContent = `Data • WIS (${quests.filter(q => q.domain === 'Data').length})`;

  const domColors = { Number: 'text-sky-300', Algebra: 'text-purple-300', Shape: 'text-emerald-300', Data: 'text-amber-300' };
  document.getElementById('domain-summary-cards').innerHTML = domKeys.map(d => `
    <div class="rounded-2xl bg-slate-900/90 p-2.5 text-center ring-1 ring-slate-800">
      <div class="text-[10px] font-bold uppercase tracking-wider text-slate-400">${d}</div>
      <div class="mt-0.5 text-sm font-black ${domColors[d]}">${stats[d].displayActive ? 'Grade ' + stats[d].displayActive : '—'}</div>
    </div>
  `).join('');

  document.getElementById('radar-title').textContent = scale.title;
  document.getElementById('radar-subtitle').textContent = scale.subtitle;
  document.getElementById('radar-box').innerHTML = renderRadarChart(stats, state.tierFilter);

  if (state.tierFilter === 'foundation') {
    document.getElementById('radar-caption').textContent = avgGrade > 0
      ? `Foundation mastery active: average domain grade is ${avgGrade} (scaled 1–5).`
      : 'Foundation tier active: earn points in Grade 1–5 objectives to grow your radar.';
  } else if (state.tierFilter === 'core') {
    document.getElementById('radar-caption').textContent = avgGrade > 0
      ? `Core (3–6) mastery active: average domain grade is ${avgGrade} (scaled 3–6).`
      : 'Grades 3–6 active: earn points in Grade 3–6 objectives to grow your radar.';
  } else if (state.tierFilter === 'higher') {
    document.getElementById('radar-caption').textContent = avgGrade > 0
      ? `Higher mastery active: average domain grade is ${avgGrade} (scaled 6–9).`
      : 'Higher tier active: earn points in Grade 6–9 objectives to grow your radar.';
  } else {
    document.getElementById('radar-caption').textContent = avgGrade > 0
      ? `Full 1–9 mastery active: average domain grade is ${avgGrade}.`
      : 'Earn points across any learning objective to grow your IGCSE Radar.';
  }

  const shieldEl = document.getElementById('shield-toggle');
  if (shieldEl) shieldEl.checked = state.shieldEnabled;

  const gradesAchievedEl = document.getElementById('grades-achieved-label');
  if (gradesAchievedEl) gradesAchievedEl.textContent = `${achievedCount} / ${totalObjs}`;

  const decayedCountEl = document.getElementById('decayed-count-label');
  if (decayedCountEl) decayedCountEl.textContent = `${decayedQuests} Objectives`;

  const mBest = document.getElementById('mental-best-label');
  if (mBest) {
    mBest.textContent = `${state.mentalBestScore || 0} pts (Start →)`;
  }

  const mCount = state.mistakes.length;
  document.getElementById('mistakes-nav-btn').textContent = `Mistakes (${mCount})`;
}

// =========================================================================
// 6. FILTERS, TRAIN WEAKEST, SORTING & QUEST RENDERING
// =========================================================================
function getFilteredQuests() {
  const search = (document.getElementById('search-box')?.value || '').trim().toLowerCase();
  return (window.IGCSE_QUESTS || []).filter(q => {
    if (state.tierFilter === 'core') {
      if (q.gradeNum < 3 || q.gradeNum > 6) return false;
    } else if (state.tierFilter !== 'all' && q.tier !== state.tierFilter) {
      return false;
    }
    if (state.domainFilter !== 'All' && q.domain !== state.domainFilter) return false;
    if (state.gradeFilter !== 'all' && q.gradeNum !== Number(state.gradeFilter)) return false;
    const p = getQuestProgress(q.id);
    if (state.repairOnly && p.decayedPts === 0) return false;
    if (search && !(`${q.title} ${q.syllabus} ${q.gradeLabel} ${q.domain}`).toLowerCase().includes(search)) return false;
    return true;
  });
}

function launchWeakestObjective() {
  const quests = window.IGCSE_QUESTS || [];
  const pool = getFilteredQuests();
  const candidates = pool.length ? pool : quests;
  const sorted = [...candidates].sort((a, b) => {
    const pA = getQuestProgress(a.id);
    const pB = getQuestProgress(b.id);
    if (pB.decayedPts !== pA.decayedPts) return pB.decayedPts - pA.decayedPts;
    if (pA.active !== pB.active) return pA.active - pB.active;
    return a.gradeNum - b.gradeNum;
  });
  if (sorted.length) {
    const target = sorted[0];
    const p = getQuestProgress(target.id);
    showToast(p.decayedPts > 0
      ? `🎯 Repairing rusty objective: ${target.title} (-${p.decayedPts} pts)`
      : `🎯 Training weakest objective: ${target.title} (${p.active}/10 pts)`);
    openQuestModal(target.id);
  }
}

function updateFilterButtons() {
  const tiers = { all: 'tier-active-all', foundation: 'tier-active-found', core: 'tier-active-core', higher: 'tier-active-higher' };
  Object.keys(tiers).forEach(t => {
    const btn = document.getElementById(`tier-btn-${t}`);
    btn.className = state.tierFilter === t
      ? `rounded-xl px-2.5 py-1.5 text-xs font-bold transition-all ${tiers[t]}`
      : 'rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-400 hover:text-white transition-all';
  });

  document.querySelectorAll('.dom-btn').forEach(btn => {
    const active = btn.dataset.dom === state.domainFilter;
    btn.className = active
      ? 'dom-btn rounded-xl bg-teal-500/20 px-3.5 py-2 text-xs font-extrabold text-teal-200 ring-1 ring-teal-400/40 transition'
      : 'dom-btn rounded-xl bg-slate-800/80 px-3.5 py-2 text-xs font-bold text-slate-400 hover:bg-slate-700 hover:text-white transition';
  });

  document.querySelectorAll('.grade-btn').forEach(btn => {
    const active = String(btn.dataset.grade) === String(state.gradeFilter);
    btn.className = active
      ? 'grade-btn rounded-lg bg-amber-500/25 px-2.5 py-1 text-[11px] font-extrabold text-amber-200 ring-1 ring-amber-400/50 transition'
      : 'grade-btn rounded-lg bg-slate-900/90 px-2.5 py-1 text-[11px] font-bold text-slate-400 hover:bg-slate-800 hover:text-white transition';
  });

  const repBtn = document.getElementById('repair-only-btn');
  repBtn.className = state.repairOnly
    ? 'rounded-xl bg-orange-500/25 px-3.5 py-2 text-xs font-extrabold text-orange-200 ring-1 ring-orange-400/60 transition'
    : 'rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-bold text-orange-300 ring-1 ring-orange-500/30 transition hover:bg-slate-700';
}

function renderQuestCardHtml(q, domBadge) {
  const p = getQuestProgress(q.id);
  const isMastered = p.active === 10;
  const activePct = (p.active / 10) * 100;
  const rustPct = (p.decayedPts / 10) * 100;
  return `
    <div
      role="button"
      tabindex="0"
      onclick="openQuestModal('${q.id}')"
      onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openQuestModal('${q.id}');}"
      class="quest-card glass-panel ${isMastered ? 'quest-card-mastered' : ''} group flex cursor-pointer flex-col justify-between rounded-2xl p-4 transition hover:-translate-y-0.5 hover:border-teal-500/40"
    >
      <div>
        <div class="flex items-center justify-between gap-2">
          <span class="rounded-full px-2.5 py-0.5 text-[10px] font-bold ${domBadge[q.domain]}">${q.domain}</span>
          <div class="flex items-center gap-1">
            ${isMastered ? '<span class="rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-black text-amber-300 ring-1 ring-amber-400/50">★ 10/10</span>' : ''}
            <span class="rounded-full px-2 py-0.5 text-[10px] font-extrabold ${q.tier === 'higher' ? 'bg-violet-500/20 text-violet-300' : 'bg-emerald-500/20 text-emerald-300'}">${q.gradeLabel}</span>
          </div>
        </div>
        <h4 class="mt-2.5 text-sm font-extrabold ${isMastered ? 'text-amber-100 group-hover:text-amber-300' : 'text-white group-hover:text-teal-300'} transition">${q.title}</h4>
        <p class="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-400">${q.syllabus}</p>
      </div>
      <div class="mt-3.5 space-y-1.5">
        <div class="flex items-center justify-between text-[11px] font-bold">
          <span class="${isMastered ? 'text-amber-300 font-black' : p.achieved ? 'text-teal-300' : 'text-slate-400'}">${p.active}/10 Active ${isMastered ? '🏆' : p.achieved ? '✓' : ''}</span>
          ${p.decayedPts > 0 ? `<span class="text-orange-400">-${p.decayedPts} Rust</span>` : `<span class="${isMastered ? 'text-amber-300/80' : 'text-slate-500'}">${p.shielded ? '🛡 28d' : (isMastered ? 'Mastered' : (q.tier === 'higher' ? 'Higher' : 'Found.'))}</span>`}
        </div>
        <div class="flex h-2 w-full overflow-hidden rounded-full bg-slate-800">
          <div class="h-full ${isMastered ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500' : 'bg-gradient-to-r from-teal-500 to-emerald-400'} transition-all" style="width:${activePct}%"></div>
          <div class="rust-bar h-full transition-all" style="width:${rustPct}%"></div>
        </div>
      </div>
    </div>
  `;
}

function renderQuests() {
  const filtered = getFilteredQuests();
  const container = document.getElementById('quests-container');
  if (!filtered.length) {
    container.innerHTML = `<div class="glass-panel rounded-3xl p-8 text-center text-sm text-slate-400">No IGCSE learning objectives match your current filter.</div>`;
    return;
  }

  const domBadge = {
    Number: 'bg-sky-500/15 text-sky-300 ring-1 ring-sky-400/30',
    Algebra: 'bg-purple-500/15 text-purple-300 ring-1 ring-purple-400/30',
    Shape: 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/30',
    Data: 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-400/30'
  };

  const sortMode = document.getElementById('sort-select')?.value || 'grade';

  if (sortMode === 'decayed' || sortMode === 'lowest') {
    const sorted = [...filtered].sort((a, b) => {
      const pA = getQuestProgress(a.id);
      const pB = getQuestProgress(b.id);
      if (sortMode === 'decayed') {
        if (pB.decayedPts !== pA.decayedPts) return pB.decayedPts - pA.decayedPts;
        return pA.active - pB.active;
      } else {
        if (pA.active !== pB.active) return pA.active - pB.active;
        return pB.decayedPts - pA.decayedPts;
      }
    });
    const label = sortMode === 'decayed' ? 'Sorted by Most Decayed First' : 'Sorted by Lowest Score First';
    container.innerHTML = `
      <div class="space-y-3">
        <div class="flex items-center justify-between border-b border-slate-800/90 pb-2">
          <span class="text-xs font-extrabold text-teal-300">${label} (${sorted.length} Objectives)</span>
        </div>
        <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          ${sorted.map(q => renderQuestCardHtml(q, domBadge)).join('')}
        </div>
      </div>
    `;
    return;
  }

  const gradeOrder = [2, 3, 4, 5, 6, 7, 8, 9];
  const sectionsHtml = gradeOrder.map(gNum => {
    const items = filtered.filter(q => q.gradeNum === gNum);
    if (!items.length) return '';
    const gradeLabel = items[0].gradeLabel;
    const isHigher = gNum >= 6;
    const doneCount = items.filter(q => getQuestProgress(q.id).achieved).length;

    const cardsHtml = items.map(q => renderQuestCardHtml(q, domBadge)).join('');

    const boss = GRADE_BOSSES[gNum];
    const lockStatus = getGradeBossLockStatus(gNum);
    const bossUnlocked = lockStatus.unlocked;
    const bossDefeated = boss && state.bossesDefeated && state.bossesDefeated[boss.id];

    const bossBannerHtml = boss ? `
      <div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border ${bossDefeated ? 'border-amber-400/45 bg-gradient-to-r from-amber-500/15 via-slate-900/90 to-emerald-500/10' : bossUnlocked ? 'border-rose-500/35 bg-gradient-to-r from-rose-950/50 via-slate-900/90 to-purple-950/40' : 'border-slate-800 bg-slate-900/75 opacity-85'} px-4 py-3">
        <div class="flex items-center gap-3">
          <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${bossDefeated ? 'bg-amber-400/20 ring-1 ring-amber-400/50' : bossUnlocked ? 'bg-rose-500/20 ring-1 ring-rose-400/40' : 'bg-slate-800 ring-1 ring-slate-700'} text-xl">${bossUnlocked ? boss.icon : '🔒'}</div>
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-xs font-black text-white">${boss.name}</span>
              <span class="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-slate-300">${boss.arena} • ${boss.hp} HP • +150 🪙 Gold</span>
              ${bossDefeated ? '<span class="rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-black text-amber-300 ring-1 ring-amber-400/50">👑 Gold Boss Crest</span>' : ''}
            </div>
            <p class="mt-0.5 text-[11px] text-slate-400">${bossUnlocked ? boss.desc : `Complete all ${lockStatus.totalCount} quests in this grade (${lockStatus.completedCount}/${lockStatus.totalCount} done) to unlock this Boss Raid.`}</p>
          </div>
        </div>
        <div class="flex items-center gap-2">
          ${bossUnlocked
            ? `<button onclick="startBossRaid(${gNum})" class="rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 px-3.5 py-2 text-xs font-black text-slate-950 shadow-lg shadow-rose-500/20 transition hover:brightness-110">⚔️ ${bossDefeated ? 'Rematch Boss' : 'Challenge Boss'}</button>`
            : `<span class="rounded-xl bg-slate-800/90 px-3 py-2 text-[11px] font-extrabold text-slate-400 ring-1 ring-slate-700">🔒 ${lockStatus.completedCount}/${lockStatus.totalCount} Quests Done</span>`
          }
        </div>
      </div>
    ` : '';

    return `
      <div class="space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 pb-2">
          <div class="flex items-center gap-2.5">
            <span class="rounded-xl px-3 py-1 text-xs font-black ${isHigher ? 'bg-violet-500/20 text-violet-300 ring-1 ring-violet-400/40' : 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40'}">${gradeLabel}</span>
            <span class="text-xs font-bold text-slate-400">${isHigher ? 'Higher Tier' : 'Foundation Tier'} • ${items.length} Learning Objective${items.length === 1 ? '' : 's'}</span>
            ${bossDefeated ? '<span class="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-black text-amber-300 ring-1 ring-amber-400/40">👑 Boss Cleared</span>' : ''}
          </div>
          <span class="text-xs font-bold ${doneCount === items.length ? 'text-teal-300' : 'text-slate-400'}">${doneCount} / ${items.length} Unlocked</span>
        </div>
        ${bossBannerHtml}
        <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          ${cardsHtml}
        </div>
      </div>
    `;
  }).join('');

  container.innerHTML = sectionsHtml;
}

// =========================================================================
// 7. EXAM SPRINT ENGINE
// =========================================================================
function openSprintSetup() {
  closeQuestModal();
  const quests = window.IGCSE_QUESTS || [];
  const pool = getFilteredQuests();
  const tierTxt = state.tierFilter === 'all' ? 'All Grades (1–9)' : state.tierFilter === 'foundation' ? 'Foundation (1–5)' : state.tierFilter === 'core' ? 'Grades 3–6' : 'Higher (6–9)';
  const domTxt = state.domainFilter === 'All' ? 'All Domains' : state.domainFilter;
  const grTxt = state.gradeFilter === 'all' ? '' : ` • Grade ${state.gradeFilter}`;
  document.getElementById('sprint-pool-info').innerHTML =
    `Questions will be drawn randomly from <strong>${pool.length || quests.length} learning objectives</strong> (${tierTxt} • ${domTxt}${grTxt}). Every correct answer adds <strong>+1 pt</strong> and <strong>+10 🪙 Gold</strong>!`;
  document.getElementById('sprint-setup-modal').classList.remove('hidden');
  document.getElementById('sprint-setup-modal').classList.add('flex');
}

function closeSprintSetup() {
  document.getElementById('sprint-setup-modal').classList.add('hidden');
  document.getElementById('sprint-setup-modal').classList.remove('flex');
}

function formatClock(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function updateSprintBar() {
  document.getElementById('sprint-timer-display').textContent = formatClock(sprint.remainingSec);
  document.getElementById('sprint-score-display').textContent = `Score: ${sprint.correct} / ${sprint.attempted}`;
  document.getElementById('sprint-streak-display').textContent = `🔥 ${sprint.streak}`;
}

function startSprint(durationSec) {
  closeSprintSetup();
  clearInterval(sprint.timerId);
  const quests = window.IGCSE_QUESTS || [];
  const filtered = getFilteredQuests();
  sprint = {
    active: true,
    timerId: null,
    remainingSec: durationSec,
    pool: filtered.length ? filtered : quests,
    attempted: 0,
    correct: 0,
    streak: 0,
    bestStreak: 0
  };

  bossBattle.active = false;
  fiveADay.active = false;
  document.getElementById('boss-live-bar').classList.add('hidden');
  document.getElementById('five-a-day-bar').classList.add('hidden');
  document.getElementById('boss-summary-body').classList.add('hidden');
  document.getElementById('sprint-live-bar').classList.remove('hidden');
  document.getElementById('q-active-body').classList.remove('hidden');
  document.getElementById('q-modal-footer').classList.remove('hidden');
  document.getElementById('sprint-summary-body').classList.add('hidden');

  document.getElementById('quest-modal').classList.remove('hidden');
  document.getElementById('quest-modal').classList.add('flex');

  updateSprintBar();
  nextQuestQuestion();

  sprint.timerId = setInterval(() => {
    sprint.remainingSec--;
    updateSprintBar();
    if (sprint.remainingSec <= 0) {
      endSprint();
    }
  }, 1000);
}

function endSprint() {
  clearInterval(sprint.timerId);
  sprint.active = false;
  document.getElementById('sprint-live-bar').classList.add('hidden');
  document.getElementById('q-active-body').classList.add('hidden');
  document.getElementById('q-modal-footer').classList.add('hidden');
  document.getElementById('sprint-summary-body').classList.remove('hidden');

  const acc = sprint.attempted ? Math.round((sprint.correct / sprint.attempted) * 100) : 0;
  document.getElementById('sprint-sum-badge').textContent = '🏆';
  document.getElementById('sprint-summary-title').textContent = 'Exam Sprint Complete!';
  document.getElementById('sum-score').textContent = `${sprint.correct} / ${sprint.attempted}`;
  document.getElementById('sum-acc').textContent = `${acc}%`;
  document.getElementById('sum-streak').textContent = String(sprint.bestStreak);
  document.getElementById('sprint-summary-sub').textContent =
    acc >= 80 ? 'Outstanding exam pace and accuracy!' : acc >= 50 ? 'Solid drill—review any missed questions to lock in those grades.' : 'Great warm-up—check your Mistake Log to target tricky objectives.';
}

// =========================================================================
// 8. MISTAKE REVIEW LOG (XSS-SAFE)
// =========================================================================
function logMistake(userAns, expectedAns) {
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    questId: currentQuest.id,
    questTitle: currentQuest.title,
    gradeLabel: currentQuest.gradeLabel,
    domain: currentQuest.domain,
    prompt: currentQuestion.prompt,
    userAnswer: userAns,
    correctAnswer: expectedAns,
    solution: currentQuestion.solution
  };
  state.mistakes.unshift(entry);
  if (state.mistakes.length > 20) state.mistakes = state.mistakes.slice(0, 20);
  saveState();
  renderDashboard();
}

function openMistakeModal() {
  renderMistakeList();
  document.getElementById('mistake-modal').classList.remove('hidden');
  document.getElementById('mistake-modal').classList.add('flex');
}

function closeMistakeModal() {
  document.getElementById('mistake-modal').classList.add('hidden');
  document.getElementById('mistake-modal').classList.remove('flex');
}

function removeMistake(id) {
  state.mistakes = state.mistakes.filter(m => m.id !== id);
  saveState();
  renderDashboard();
  renderMistakeList();
}

function clearAllMistakes() {
  state.mistakes = [];
  saveState();
  renderDashboard();
  renderMistakeList();
  showToast('Mistake log cleared.');
}

function practiceFromMistake(questId) {
  closeMistakeModal();
  openQuestModal(questId);
}

function renderMistakeList() {
  const box = document.getElementById('mistake-list');
  if (!state.mistakes.length) {
    box.innerHTML = `<div class="rounded-2xl bg-slate-900/80 p-8 text-center text-sm text-slate-400">No saved mistakes yet. Missed questions during practice or Exam Sprints will appear here automatically.</div>`;
    return;
  }
  box.innerHTML = state.mistakes.map(m => `
    <div class="rounded-2xl bg-slate-900/90 p-4 ring-1 ring-slate-800 space-y-2">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-teal-300">${escapeHtml(m.domain)}</span>
          <span class="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-extrabold text-amber-300">${escapeHtml(m.gradeLabel)}</span>
          <span class="text-xs font-bold text-white">${escapeHtml(m.questTitle)}</span>
        </div>
        <div class="flex items-center gap-1.5">
          <button onclick="practiceFromMistake('${escapeHtml(m.questId)}')" class="rounded-lg bg-teal-500/20 px-2.5 py-1 text-[11px] font-bold text-teal-300 ring-1 ring-teal-400/30 hover:bg-teal-500/30">Practise Similar</button>
          <button onclick="removeMistake('${escapeHtml(m.id)}')" class="rounded-lg bg-slate-800 px-2 py-1 text-[11px] font-bold text-slate-400 hover:text-white">✓ Cleared</button>
        </div>
      </div>
      <div class="math-expr text-xs font-semibold text-slate-200">${m.prompt}</div>
      <div class="flex flex-wrap gap-3 text-[11px]">
        <span class="text-rose-300">Your answer: <strong>${escapeHtml(m.userAnswer)}</strong></span>
        <span class="text-emerald-300">Correct: <strong>${escapeHtml(m.correctAnswer)}</strong></span>
      </div>
      <div class="rounded-xl bg-slate-950/70 px-3 py-2 text-[11px] text-slate-300">${m.solution}</div>
    </div>
  `).join('');
}

// =========================================================================
// 9. PRACTICE MODAL, ANTI-DUPLICATE GENERATOR & NEAR-MISS VALIDATION
// =========================================================================
function generateUniqueQuestion(questObj) {
  let q = questObj.generate();
  let attempts = 0;
  while (q.prompt === lastGeneratedPrompt && attempts < 6) {
    q = questObj.generate();
    attempts++;
  }
  lastGeneratedPrompt = q.prompt;
  return q;
}

function openQuestModal(id) {
  SoundFX.click();
  clearInterval(sprint.timerId);
  sprint.active = false;
  bossBattle.active = false;
  fiveADay.active = false;
  currentQuest = (window.IGCSE_QUESTS || []).find(q => q.id === id);
  if (!currentQuest) return;
  document.getElementById('sprint-live-bar').classList.add('hidden');
  document.getElementById('five-a-day-bar').classList.add('hidden');
  document.getElementById('boss-live-bar').classList.add('hidden');
  document.getElementById('sprint-summary-body').classList.add('hidden');
  document.getElementById('boss-summary-body').classList.add('hidden');
  document.getElementById('q-active-body').classList.remove('hidden');
  document.getElementById('q-modal-footer').classList.remove('hidden');

  document.getElementById('quest-modal').classList.remove('hidden');
  document.getElementById('quest-modal').classList.add('flex');
  nextQuestQuestion();
}

function closeQuestModal() {
  clearInterval(sprint.timerId);
  sprint.active = false;
  bossBattle.active = false;
  fiveADay.active = false;
  document.getElementById('boss-live-bar').classList.add('hidden');
  document.getElementById('five-a-day-bar').classList.add('hidden');
  document.getElementById('quest-modal').classList.add('hidden');
  document.getElementById('quest-modal').classList.remove('flex');
  currentQuest = null;
}

function updateModalHeader() {
  const p = getQuestProgress(currentQuest.id);
  const isMastered = p.active === 10;
  const combo = getComboInfo(sessionStreak);
  document.getElementById('q-domain-badge').textContent = currentQuest.domain;
  document.getElementById('q-domain-badge').className = 'rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] font-bold text-teal-300';
  document.getElementById('q-grade-pill').textContent = currentQuest.gradeLabel;
  document.getElementById('q-grade-pill').className = 'rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-300';
  document.getElementById('q-tier-pill').textContent = currentQuest.tier === 'higher' ? 'Higher' : 'Foundation';
  document.getElementById('q-tier-pill').className = currentQuest.tier === 'higher'
    ? 'rounded-full bg-violet-500/20 px-2 py-0.5 text-[10px] font-bold text-violet-300'
    : 'rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300';

  const scoreEl = document.getElementById('q-score-label');
  scoreEl.textContent = isMastered ? '🏆 10/10 MASTERED' : `${p.active}/10 pts`;
  scoreEl.className = isMastered
    ? 'rounded-full bg-amber-400/20 px-2.5 py-0.5 text-xs font-black text-amber-300 ring-1 ring-amber-400/50'
    : 'text-xs font-bold text-slate-300';

  const modalCard = document.getElementById('quest-modal-card');
  const masteryBanner = document.getElementById('q-mastery-banner');
  if (modalCard) {
    modalCard.classList.toggle('modal-mastered-glow', isMastered);
    modalCard.classList.toggle('ring-amber-400/60', isMastered);
    modalCard.classList.toggle('ring-slate-700', !isMastered);
  }
  if (masteryBanner) {
    masteryBanner.classList.toggle('hidden', !isMastered);
    if (isMastered) {
      document.getElementById('q-mastery-banner-title').textContent = `🏆 10/10 MASTERED: ${currentQuest.title}!`;
      document.getElementById('q-mastery-banner-sub').textContent = `You hit 10 questions on this ${currentQuest.gradeLabel} learning objective!`;
    }
  }

  document.getElementById('q-shield-label').classList.toggle('hidden', !p.shielded);
  const qCombo = document.getElementById('q-combo-pill');
  if (qCombo) {
    qCombo.textContent = `🔥 ${sessionStreak} • ${combo.badge}`;
    qCombo.className = `rounded-full px-2 py-0.5 text-[10px] font-extrabold ${combo.cls}`;
  }
  document.getElementById('q-title').textContent = currentQuest.title;
  updateHintTokenButton();
}

function nextQuestQuestion() {
  if (bossBattle.active) {
    if (bossBattle.bossHp <= 0) { finishBossBattle(true); return; }
    if (bossBattle.playerHearts <= 0) { finishBossBattle(false); return; }
    currentQuest = pick(bossBattle.pool);
  } else if (fiveADay.active) {
    if (fiveADay.index >= fiveADay.queue.length) { finishFiveADay(); return; }
    currentQuest = fiveADay.queue[fiveADay.index];
    document.getElementById('five-a-day-progress').textContent = `Question ${fiveADay.index + 1} / 5`;
    fiveADay.index++;
  } else if (sprint.active) {
    currentQuest = pick(sprint.pool);
  }
  if (!currentQuest) return;
  questionAnswered = false;
  hintStage = 0;
  currentQuestion = generateUniqueQuestion(currentQuest);
  if (bossBattle.active) bossBattle.questionsFaced++;
  updateModalHeader();
  if (bossBattle.active) updateBossLiveBar();

  const vis = document.getElementById('q-visual');
  const visWrap = document.getElementById('q-visual-wrapper');
  if (currentQuestion.visual) {
    const callout = getDiagramCallout(currentQuest, currentQuestion.visual);
    vis.innerHTML = `
      <div id="q-svg-wrap" class="svg-interactive-wrap flex w-full flex-col items-center gap-2">
        <div onclick="openSvgInspector()" title="Click to Enlarge Diagram" class="flex w-full justify-center">${currentQuestion.visual}</div>
        <div class="flex w-full flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-2">
          <span id="q-svg-callout" class="hidden text-[11px] font-medium text-amber-200 flex-1">${callout}</span>
          <span id="q-svg-tip" class="text-[10px] text-slate-400">Tap diagram to inspect • Press H for geometric callouts</span>
          <button type="button" onclick="openSvgInspector()" class="rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-bold text-teal-300 ring-1 ring-teal-500/35 hover:bg-slate-700">🔍 Enlarge Diagram</button>
        </div>
      </div>
    `;
    vis.classList.remove('hidden');
    if (visWrap) visWrap.classList.remove('hidden');
  } else {
    vis.innerHTML = '';
    vis.classList.add('hidden');
    if (visWrap) visWrap.classList.add('hidden');
  }

  document.getElementById('q-prompt').innerHTML = currentQuestion.prompt;
  document.getElementById('q-hint-box').classList.add('hidden');
  document.getElementById('q-hint-box').innerHTML = '';
  const hBtn = document.getElementById('q-hint-btn');
  if (hBtn) hBtn.textContent = '💡 Hint Step 1/2 (H)';
  document.getElementById('q-feedback-box').classList.add('hidden');
  document.getElementById('q-next-btn').classList.add('hidden');

  const mcArea = document.getElementById('q-mc-area');
  const inputArea = document.getElementById('q-input-area');

  if (currentQuestion.mode === 'mc') {
    inputArea.classList.add('hidden');
    mcArea.classList.remove('hidden');
    mcArea.innerHTML = currentQuestion.options.map((opt, idx) => `
      <button onclick="selectMC(${idx})" id="mc-opt-${idx}" class="flex items-center gap-2.5 rounded-2xl border border-slate-700 bg-slate-900 px-4 py-3 text-left text-sm font-bold text-white transition hover:border-teal-400 hover:bg-slate-800">
        <span class="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-slate-800 text-[10px] font-extrabold text-slate-400">${idx + 1}</span>
        <span>${opt}</span>
      </button>
    `).join('');
  } else {
    mcArea.classList.add('hidden');
    inputArea.classList.remove('hidden');
    const inp = document.getElementById('q-free-input');
    inp.value = '';
    inp.disabled = false;
    document.getElementById('q-check-btn').disabled = false;
    document.getElementById('q-format-hint').textContent = currentQuestion.formatHint || '';
    setTimeout(() => inp.focus(), 50);
  }
}

function recordCorrect() {
  const id = currentQuest.id;
  const prev = getQuestProgress(id);
  const newActive = Math.min(10, prev.active + 1);
  const newPeak = Math.max(prev.peak, newActive);
  const newCompletions = (newActive === 10 && prev.active < 10) ? prev.completions + 1 : prev.completions;

  sessionStreak++;
  if (sessionStreak > state.bestStreak) state.bestStreak = sessionStreak;

  state.quests[id] = {
    peak: newPeak,
    active: newActive,
    lastPracticed: Date.now(),
    completions: newCompletions
  };

  const res = awardXPAndGold(25, 10, true);
  let bonusNote = '';
  const justHitTen = (newActive === 10 && prev.active < 10);

  if (newActive === 5 && prev.active < 5) {
    awardXPAndGold(50, 25, false);
    bonusNote = ' • +50 XP & +25 🪙 Unlock Bonus!';
    showToast(`🎉 Unlocked ${currentQuest.title} (${currentQuest.gradeLabel})! +50 XP & +25 Gold`);
  } else if (justHitTen) {
    awardXPAndGold(100, 50, false);
    SoundFX.levelUp();
    bonusNote = ' • +100 XP & +50 🪙 Mastery Bonus!';
    showToast(`🏆 Mastered ${currentQuest.title} (10/10)! +100 XP & +50 Gold`);
  }

  saveState();
  updateModalHeader();
  renderDashboard();
  renderQuests();

  if (justHitTen) {
    const masteryBanner = document.getElementById('q-mastery-banner');
    if (masteryBanner) {
      document.getElementById('q-mastery-banner-title').textContent = `🏆 10/10 MASTERED: ${currentQuest.title}!`;
      document.getElementById('q-mastery-banner-sub').textContent = `Incredible work! You reached 10/10 on this ${currentQuest.gradeLabel} objective (+100 XP & +50 Gold).`;
      masteryBanner.classList.remove('animate-mastery-pop');
      void masteryBanner.offsetWidth;
      masteryBanner.classList.add('animate-mastery-pop');
    }
  }

  return { gainedXp: res.gainedXp, gainedGold: res.gainedGold, mult: res.mult, bonusNote, justHitTen };
}

function showFeedback(isCorrect, userAnswerText = '') {
  questionAnswered = true;
  const fb = document.getElementById('q-feedback-box');
  fb.classList.remove('hidden');
  const ansText = currentQuestion.mode === 'mc' ? currentQuestion.options[currentQuestion.answerIndex] : currentQuestion.displayAnswer;
  const workedHtml = formatEdexcelWorkedSolution(currentQuestion.solution);

  if (sprint.active) {
    sprint.attempted++;
    if (isCorrect) {
      sprint.correct++;
      sprint.streak++;
      if (sprint.streak > sprint.bestStreak) sprint.bestStreak = sprint.streak;
    } else {
      sprint.streak = 0;
    }
    updateSprintBar();
  }

  if (fiveADay.active && isCorrect) {
    fiveADay.correct++;
    fiveADay.bestStreak = Math.max(fiveADay.bestStreak, sessionStreak + 1);
  }

  if (isCorrect) {
    const rec = recordCorrect();
    let bossMsg = '';
    if (bossBattle.active) {
      const isCrit = sessionStreak >= 3;
      const dmg = isCrit ? 2 : 1;
      bossBattle.bossHp = Math.max(0, bossBattle.bossHp - dmg);
      bossBattle.hitsLanded++;
      if (isCrit) bossBattle.critsLanded++;
      SoundFX.bossHit();
      triggerBossVisualHit(isCrit);
      updateBossLiveBar();
      bossMsg = isCrit
        ? ` • <span class="text-amber-300 font-black">⚡ CRITICAL HIT (-2 Boss HP)!</span>`
        : ` • <span class="text-amber-300 font-bold">⚔️ Boss Hit (-1 HP)!</span>`;
    } else if (!rec.justHitTen) {
      SoundFX.correct();
    }
    const multTag = rec.mult > 1 ? ` (${rec.mult}× Combo)` : '';
    fb.className = 'rounded-2xl bg-emerald-500/15 p-4 text-xs leading-relaxed text-emerald-200 ring-1 ring-emerald-400/40 sm:text-sm';
    fb.innerHTML = `<strong>✓ Correct! (+1 pt • +${rec.gainedXp} XP • +${rec.gainedGold} 🪙${multTag}${rec.bonusNote})</strong>${bossMsg}${workedHtml}`;

    if (bossBattle.active && bossBattle.bossHp <= 0) {
      document.getElementById('q-next-btn').textContent = '👑 Claim Boss Victory →';
    } else if (fiveADay.active && fiveADay.index >= 5) {
      document.getElementById('q-next-btn').textContent = '🌟 Finish 5-a-Day & Claim +100 🪙 →';
    } else {
      document.getElementById('q-next-btn').textContent = 'Next Question (Enter) →';
    }
  } else {
    let freezeNote = '';
    if (sessionStreak > 0 && (state.inventory.streakFreezes || 0) > 0) {
      state.inventory.streakFreezes--;
      freezeNote = ` <span class="rounded bg-sky-500/25 px-1.5 py-0.5 text-[11px] font-black text-sky-200">🔥 Streak Freeze protected your ${sessionStreak} streak!</span>`;
      saveState();
    } else {
      sessionStreak = 0;
    }

    SoundFX.wrong();
    logMistake(userAnswerText || '—', ansText);
    let bossCounter = '';
    if (bossBattle.active) {
      bossBattle.playerHearts = Math.max(0, bossBattle.playerHearts - 1);
      triggerBossCounterAttack();
      updateBossLiveBar();
      bossCounter = bossBattle.playerHearts === 0
        ? ` • <span class="text-rose-300 font-black">💀 No Hearts Left!</span>`
        : ` • <span class="text-rose-300 font-black">💥 Boss Counter-Attack! (-1 ❤️)</span>`;
    }
    updateModalHeader();
    renderDashboard();
    fb.className = 'rounded-2xl bg-rose-500/15 p-4 text-xs leading-relaxed text-rose-200 ring-1 ring-rose-400/40 sm:text-sm';
    fb.innerHTML = `<strong>✕ Not quite (saved to Mistake Log).</strong> Expected: <strong>${ansText}</strong>${freezeNote}${bossCounter}${workedHtml}`;

    if (bossBattle.active && bossBattle.playerHearts <= 0) {
      document.getElementById('q-next-btn').textContent = 'View Battle Result →';
    } else if (fiveADay.active && fiveADay.index >= 5) {
      document.getElementById('q-next-btn').textContent = '🌟 Finish 5-a-Day →';
    } else {
      document.getElementById('q-next-btn').textContent = 'Next Question (Enter) →';
    }
  }
  document.getElementById('q-next-btn').classList.remove('hidden');
}

function selectMC(idx) {
  if (questionAnswered) return;
  const isCorrect = idx === currentQuestion.answerIndex;
  currentQuestion.options.forEach((_, i) => {
    const btn = document.getElementById(`mc-opt-${i}`);
    btn.disabled = true;
    if (i === currentQuestion.answerIndex) btn.classList.add('border-emerald-400', 'bg-emerald-500/20');
    else if (i === idx && !isCorrect) btn.classList.add('border-rose-400', 'bg-rose-500/20');
  });
  showFeedback(isCorrect, currentQuestion.options[idx]);
}

function submitFreeResponse() {
  if (questionAnswered) return;
  const inp = document.getElementById('q-free-input');
  const val = inp.value.trim();
  if (!val) return;

  if (typeof evaluateStudentAnswer === 'function') {
    const evalRes = evaluateStudentAnswer(val, currentQuestion.expected, {
      tolerance: currentQuestion.tol || 0.05,
      strictFraction: currentQuestion.strictFraction,
      strictDp: currentQuestion.strictDp,
      strictSf: currentQuestion.strictSf
    });

    if (evalRes.status === 'near_miss') {
      SoundFX.click();
      const fb = document.getElementById('q-feedback-box');
      fb.classList.remove('hidden');
      fb.className = 'rounded-2xl bg-amber-500/15 p-3.5 text-xs font-semibold leading-relaxed text-amber-200 ring-1 ring-amber-400/45 sm:text-sm';
      fb.innerHTML = `⚠️ <strong>Almost!</strong> ${escapeHtml(evalRes.reason)}`;
      inp.focus();
      return;
    }

    inp.disabled = true;
    document.getElementById('q-check-btn').disabled = true;
    showFeedback(evalRes.status === 'correct', val);
    return;
  }

  inp.disabled = true;
  document.getElementById('q-check-btn').disabled = true;
  const isCorrect = checkEquivalentAnswer(val, currentQuestion.expected, 'auto', currentQuestion.tol || 0.05);
  showFeedback(isCorrect, val);
}

function toggleHintBox() {
  if (!currentQuestion) return;
  SoundFX.click();
  const box = document.getElementById('q-hint-box');
  const btn = document.getElementById('q-hint-btn');
  const hints = buildProgressiveHints(currentQuestion, currentQuest);

  hintStage = (hintStage + 1) % 3;
  if (hintStage === 0) {
    box.classList.add('hidden');
    if (btn) btn.textContent = '💡 Hint Step 1/2 (H)';
    return;
  }

  const svgWrap = document.getElementById('q-svg-wrap');
  const svgCallout = document.getElementById('q-svg-callout');
  const svgTip = document.getElementById('q-svg-tip');
  if (svgWrap) svgWrap.classList.add('hint-highlight');
  if (svgCallout) svgCallout.classList.remove('hidden');
  if (svgTip) svgTip.classList.add('hidden');

  box.classList.remove('hidden');
  if (hintStage === 1) {
    box.innerHTML = `
      <div class="space-y-1">
        <div><span class="rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-black text-amber-300 mr-1.5">STEP 1 • FORMULA / SETUP</span>${hints.step1}</div>
        <div class="text-[11px] text-amber-300/75">Press <strong>H</strong> again for Step 2 (Substitution / Method).</div>
      </div>
    `;
    if (btn) btn.textContent = '💡 Hint Step 2/2 (H)';
  } else {
    box.innerHTML = `
      <div class="space-y-1.5">
        <div><span class="rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-black text-amber-300 mr-1.5">STEP 1 • SETUP</span>${hints.step1}</div>
        <div class="border-t border-amber-400/20 pt-1.5"><span class="rounded bg-teal-400/20 px-1.5 py-0.5 text-[10px] font-black text-teal-300 mr-1.5">STEP 2 • METHOD</span>${hints.step2}</div>
      </div>
    `;
    if (btn) btn.textContent = 'Hide Hints (H)';
  }
}

// =========================================================================
// 10. COLLAPSIBLE MATH KEYPAD, SCIENTIFIC CALCULATOR & SAVE TRANSFER
// =========================================================================
function initMathKeypad() {
  const drawer = document.getElementById('math-keypad-drawer');
  const toggleBtn = document.getElementById('toggle-keypad-btn');
  const input = document.getElementById('q-free-input');
  if (!drawer || !toggleBtn || !input) return;

  const setOpen = (open) => {
    drawer.classList.toggle('hidden', !open);
    toggleBtn.classList.toggle('active', open);
    toggleBtn.setAttribute('aria-expanded', String(open));
  };

  toggleBtn.addEventListener('click', () => {
    const isHidden = drawer.classList.contains('hidden');
    setOpen(isHidden);
    if (isHidden) input.focus();
  });

  drawer.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    if (btn.dataset.action === 'close') {
      setOpen(false);
      input.focus();
      return;
    }
    if (input.disabled) return;

    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? input.value.length;

    if (btn.dataset.action === 'backspace') {
      if (start !== end) {
        input.value = input.value.slice(0, start) + input.value.slice(end);
        input.setSelectionRange(start, start);
      } else if (start > 0) {
        input.value = input.value.slice(0, start - 1) + input.value.slice(end);
        input.setSelectionRange(start - 1, start - 1);
      }
    } else if (btn.dataset.insert !== undefined) {
      const token = btn.dataset.insert;
      input.value = input.value.slice(0, start) + token + input.value.slice(end);
      const pos = start + token.length;
      input.setSelectionRange(pos, pos);
    }
    input.focus();
  });
}

function evaluateSciExpression(rawExpr, lastAns) {
  let expr = String(rawExpr || '').trim();
  if (!expr) return 0;
  expr = expr
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/\^/g, '**')
    .replace(/\bAns\b/gi, `(${lastAns})`)
    .replace(/\bpi\b|π/gi, 'Math.PI')
    .replace(/√\(/g, 'Math.sqrt(')
    .replace(/\bsqrt\(/gi, 'Math.sqrt(')
    .replace(/\bsin\(/gi, 'Math.sin((Math.PI/180)*')
    .replace(/\bcos\(/gi, 'Math.cos((Math.PI/180)*')
    .replace(/\btan\(/gi, 'Math.tan((Math.PI/180)*');

  const openCount = (expr.match(/\(/g) || []).length;
  const closeCount = (expr.match(/\)/g) || []).length;
  if (openCount > closeCount) {
    expr += ')'.repeat(openCount - closeCount);
  }

  const scrubbed = expr.replace(/Math\.(PI|sqrt|sin|cos|tan)/g, '');
  if (/[^0-9+\-*/().,\s]/.test(scrubbed)) {
    throw new Error('Invalid token');
  }

  const res = Function(`"use strict"; return (${expr});`)();
  if (typeof res !== 'number' || !Number.isFinite(res)) {
    throw new Error('Math error');
  }
  return Math.round(res * 1e10) / 1e10;
}

function initScientificCalculator() {
  const toggleBtn = document.getElementById('toggle-calc-btn');
  const closeBtn = document.getElementById('calc-close-btn');
  const panel = document.getElementById('sci-calc-panel');
  const keys = document.getElementById('sci-calc-keys');
  const exprEl = document.getElementById('sci-calc-expr');
  const dispEl = document.getElementById('sci-calc-display');
  const insertBtn = document.getElementById('calc-insert-ans-btn');
  if (!toggleBtn || !panel || !keys || !dispEl) return;

  let expr = '';
  let lastAns = 0;

  const setOpen = (open) => {
    panel.classList.toggle('hidden', !open);
    toggleBtn.classList.toggle('active', open);
    toggleBtn.setAttribute('aria-expanded', String(open));
  };

  toggleBtn.addEventListener('click', () => {
    setOpen(panel.classList.contains('hidden'));
  });
  if (closeBtn) closeBtn.addEventListener('click', () => setOpen(false));

  keys.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-calc]');
    if (!btn) return;
    const tok = btn.dataset.calc;

    if (tok === 'AC') {
      expr = '';
      exprEl.textContent = '';
      dispEl.textContent = '0';
      return;
    }
    if (tok === 'DEL') {
      expr = expr.slice(0, -1);
      dispEl.textContent = expr || '0';
      return;
    }
    if (tok === '=') {
      if (!expr) return;
      try {
        const val = evaluateSciExpression(expr, lastAns);
        exprEl.textContent = `${expr} =`;
        dispEl.textContent = String(val);
        lastAns = val;
        expr = String(val);
      } catch {
        dispEl.textContent = 'Syntax Error';
        expr = '';
      }
      return;
    }

    if (dispEl.textContent === 'Syntax Error') expr = '';
    expr += tok;
    dispEl.textContent = expr;
  });

  if (insertBtn) {
    insertBtn.addEventListener('click', () => {
      const target = document.getElementById('q-free-input');
      if (!target || target.disabled || target.closest('.hidden')) {
        showToast(`Calculated value: ${dispEl.textContent}`);
        return;
      }
      const val = dispEl.textContent;
      if (!val || val === 'Syntax Error') return;
      const start = target.selectionStart ?? target.value.length;
      const end = target.selectionEnd ?? target.value.length;
      target.value = target.value.slice(0, start) + val + target.value.slice(end);
      target.focus();
      target.setSelectionRange(start + val.length, start + val.length);
      showToast(`Inserted ${val} into answer box`);
    });
  }
}

function encodeSaveCode(obj) {
  const json = JSON.stringify(obj);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  bytes.forEach(b => { bin += String.fromCharCode(b); });
  return btoa(bin);
}

function decodeSaveCode(code) {
  const clean = String(code || '').trim().replace(/\s+/g, '');
  const bin = atob(clean);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return JSON.parse(new TextDecoder().decode(bytes));
}

function initSaveTransfer() {
  const exportBtn = document.getElementById('export-save-btn');
  const importBtn = document.getElementById('import-save-btn');
  const modal = document.getElementById('save-code-modal');
  const titleEl = document.getElementById('save-modal-title');
  const descEl = document.getElementById('save-modal-desc');
  const textarea = document.getElementById('save-code-textarea');
  const feedbackEl = document.getElementById('save-modal-feedback');
  const actionBtn = document.getElementById('save-modal-action-btn');
  if (!exportBtn || !importBtn || !modal) return;

  let mode = 'export';

  exportBtn.addEventListener('click', () => {
    mode = 'export';
    titleEl.textContent = '📤 Export IGCSE Save Code';
    descEl.textContent = 'Copy this save code and paste it on another device (school/home) using Import Save.';
    textarea.value = encodeSaveCode(state);
    textarea.readOnly = true;
    feedbackEl.textContent = '';
    actionBtn.textContent = 'Copy Code';
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    textarea.focus();
    textarea.select();
  });

  importBtn.addEventListener('click', () => {
    mode = 'import';
    titleEl.textContent = '📥 Import IGCSE Save Code';
    descEl.textContent = 'Paste a previously exported save code below to restore your grades, Gold, Armoury items, and progress.';
    textarea.value = '';
    textarea.readOnly = false;
    feedbackEl.textContent = '';
    actionBtn.textContent = 'Load Progress';
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    textarea.focus();
  });

  actionBtn.addEventListener('click', async () => {
    if (mode === 'export') {
      try {
        await navigator.clipboard.writeText(textarea.value);
        feedbackEl.className = 'text-xs font-bold text-emerald-300';
        feedbackEl.textContent = '✓ Save code copied to clipboard!';
      } catch {
        textarea.select();
        feedbackEl.className = 'text-xs font-bold text-amber-300';
        feedbackEl.textContent = 'Press Ctrl+C / Cmd+C to copy the selected code.';
      }
      return;
    }

    try {
      const parsed = decodeSaveCode(textarea.value);
      if (!parsed || typeof parsed !== 'object' || typeof parsed.quests !== 'object') {
        throw new Error('Invalid save format');
      }
      const hasProgress = (parsed.xp || 0) > 0 || (parsed.gold || 0) > 0 || Object.keys(parsed.quests || {}).length > 0;
      state = {
        ...state,
        ...parsed,
        heroChosen: parsed.heroChosen !== undefined ? Boolean(parsed.heroChosen) : hasProgress,
        theme: parsed.theme === 'light' ? 'light' : 'dark',
        quests: parsed.quests || {},
        mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes : [],
        inventory: {
          hintTokens: Number(parsed.inventory?.hintTokens) || 0,
          streakFreezes: Number(parsed.inventory?.streakFreezes) || 0,
          bossExtraHearts: Number(parsed.inventory?.bossExtraHearts) || 0
        },
        unlockedCosmetics: parsed.unlockedCosmetics || {},
        bossesDefeated: parsed.bossesDefeated || {}
      };
      if (CLASS_MIGRATION[state.heroClass]) {
        state.heroClass = CLASS_MIGRATION[state.heroClass];
      }
      saveState();
      updateFilterButtons();
      renderDashboard();
      renderQuests();
      modal.classList.add('hidden');
      modal.classList.remove('flex');
      showToast('✓ IGCSE progress successfully restored!');
    } catch {
      feedbackEl.className = 'text-xs font-bold text-rose-300';
      feedbackEl.textContent = '✕ Invalid save code. Please paste the full exported string.';
    }
  });
}

// =========================================================================
// 11. CONTROLS, KEYBOARD SHORTCUTS & INITIALISATION
// =========================================================================
function setTierFilter(tier) {
  state.tierFilter = tier;
  saveState();
  updateFilterButtons();
  renderDashboard();
  renderQuests();
}

function setDomain(dom) {
  state.domainFilter = dom;
  saveState();
  updateFilterButtons();
  renderQuests();
}

function setGradeFilter(g) {
  state.gradeFilter = g;
  saveState();
  updateFilterButtons();
  renderQuests();
}

function toggleRepairFilter() {
  state.repairOnly = !state.repairOnly;
  saveState();
  updateFilterButtons();
  renderQuests();
}

function toggleShield() {
  const shieldEl = document.getElementById('shield-toggle');
  state.shieldEnabled = shieldEl ? shieldEl.checked : !state.shieldEnabled;
  saveState();
  renderDashboard();
  renderQuests();
}

function handleResetClick() {
  const btn = document.getElementById('reset-progress-btn');
  if (!resetConfirmPending) {
    resetConfirmPending = true;
    btn.textContent = 'Click again to confirm reset';
    btn.classList.add('ring-2', 'ring-amber-300');
    setTimeout(() => {
      resetConfirmPending = false;
      if (btn) {
        btn.textContent = 'Reset Progress';
        btn.classList.remove('ring-2', 'ring-amber-300');
      }
    }, 4000);
    return;
  }
  resetConfirmPending = false;
  btn.textContent = 'Reset Progress';
  btn.classList.remove('ring-2', 'ring-amber-300');

  state.quests = {};
  state.mistakes = [];
  state.bestStreak = 0;
  state.mentalBestScore = 0;
  state.xp = 0;
  state.gold = 0;
  state.level = 1;
  state.heroChosen = false;
  state.inventory = { hintTokens: 0, streakFreezes: 0, bossExtraHearts: 0 };
  state.unlockedCosmetics = {};
  state.equippedTitle = '';
  state.equippedFrame = '';
  state.bossesDefeated = {};
  sessionStreak = 0;
  saveState();
  renderDashboard();
  renderQuests();
  showToast('All IGCSE progress reset. Choose your hero!');
  openHeroPickerModal(false);
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('toast-banner');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 3200);
}

document.addEventListener('keydown', (e) => {
  const saveModal = document.getElementById('save-code-modal');
  const calcPanel = document.getElementById('sci-calc-panel');
  const svgModal = document.getElementById('svg-zoom-modal');
  const armouryModal = document.getElementById('armoury-modal');
  const mentalModal = document.getElementById('mental-math-modal');
  const parentModal = document.getElementById('parent-portal-modal');
  const heroPickerModal = document.getElementById('hero-picker-modal');

  if (e.key === 'Escape') {
    if (heroPickerModal && !heroPickerModal.classList.contains('hidden')) {
      if (heroPickerFromArmoury) cancelHeroPicker();
      return;
    }
    if (svgModal && !svgModal.classList.contains('hidden')) {
      closeSvgInspector();
      return;
    }
    if (armouryModal && !armouryModal.classList.contains('hidden')) {
      closeArmouryModal();
      return;
    }
    if (mentalModal && !mentalModal.classList.contains('hidden')) {
      closeMentalMathModal();
      return;
    }
    if (parentModal && !parentModal.classList.contains('hidden')) {
      closeParentPortal();
      return;
    }
    if (calcPanel && !calcPanel.classList.contains('hidden')) {
      calcPanel.classList.add('hidden');
      const tBtn = document.getElementById('toggle-calc-btn');
      if (tBtn) { tBtn.classList.remove('active'); tBtn.setAttribute('aria-expanded', 'false'); }
      return;
    }
    if (saveModal && !saveModal.classList.contains('hidden')) {
      saveModal.classList.add('hidden');
      saveModal.classList.remove('flex');
      return;
    }
    closeQuestModal();
    closeSprintSetup();
    closeMistakeModal();
    return;
  }

  const modal = document.getElementById('quest-modal');
  if (modal.classList.contains('hidden') || !currentQuestion) return;

  const activeTag = document.activeElement?.tagName;
  if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') {
    if (e.key === 'Enter' && questionAnswered) {
      e.preventDefault();
      nextQuestQuestion();
    }
    return;
  }

  if (e.key.toLowerCase() === 'h') {
    e.preventDefault();
    toggleHintBox();
  } else if (!questionAnswered && currentQuestion.mode === 'mc' && ['1', '2', '3', '4'].includes(e.key)) {
    const idx = Number(e.key) - 1;
    if (idx < currentQuestion.options.length) {
      e.preventDefault();
      selectMC(idx);
    }
  } else if (questionAnswered && e.key === 'Enter') {
    e.preventDefault();
    nextQuestQuestion();
  }
});

// Boot application
loadState();
applyTheme();
updateFilterButtons();
renderDashboard();
renderQuests();
initMathKeypad();
initScientificCalculator();
initSaveTransfer();

if (!state.heroChosen) {
  openHeroPickerModal(false);
}