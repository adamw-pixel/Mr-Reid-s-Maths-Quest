// =========================================================================
// 4. STATE MANAGEMENT, 14-DAY DECAY, MISTAKES & LOCALSTORAGE
// =========================================================================
const STORAGE_KEY = 'mr_reid_igcse_y10_v2_objectives';
const MS_PER_DAY = 86400000;
const CLASS_MIGRATION = {
  monster: 'dragon',
  rogue: 'necromancer'
};

let state = {
  heroClass: 'wizard',
  shieldEnabled: false,
  soundEnabled: true,
  tierFilter: 'all',
  domainFilter: 'All',
  gradeFilter: 'all',
  repairOnly: false,
  bestStreak: 0,
  xp: 0,
  level: 1,
  bossesDefeated: {},
  quests: {},
  mistakes: []
};

let currentQuest = null;
let currentQuestion = null;
let questionAnswered = false;
let sessionStreak = 0;
let resetConfirmPending = false;
let previewStage = 0; // 0 = Live progress stage, 1..5 = manual evolution preview
let lastGeneratedPrompt = '';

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
      state = {
        ...state,
        ...parsed,
        quests: parsed.quests || {},
        mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes : [],
        bestStreak: Number(parsed.bestStreak) || 0,
        soundEnabled: parsed.soundEnabled !== undefined ? Boolean(parsed.soundEnabled) : true,
        xp: Number(parsed.xp) || 0,
        level: Math.max(1, Math.min(50, Number(parsed.level) || 1)),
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
// 5. HERO AVATAR, TIER-RESCALED RADAR CHART & DASHBOARD RENDERING
// =========================================================================
const GITHUB_AVATAR_BASE = 'https://raw.githubusercontent.com/adamw-pixel/igcse-game-assets/main/';

const HERO_CLASSES = {
  wizard: {
    name: 'Arcane Wizard',
    color: '#38bdf8',
    symbol: '∑',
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

  domains.forEach(d => {
    const allDomainQuests = IGCSE_QUESTS.filter(q => q.domain === d);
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

  return `<svg viewBox="0 0 320 230" class="h-auto w-full max-w-[320px] overflow-visible">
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
// v2.8 MODULES: SOUND FX, XP/LEVELS/COMBO, 8 BOSS RAIDS, HINTS & SVG INSPECTOR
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

function awardXP(baseAmount, applyCombo = true) {
  const prevLvl = getLevelProgress().level;
  const combo = getComboInfo(sessionStreak);
  const gained = applyCombo ? Math.round(baseAmount * combo.mult) : baseAmount;
  state.xp = (state.xp || 0) + gained;
  const after = getLevelProgress();
  saveState();
  if (after.level > prevLvl) {
    SoundFX.levelUp();
    showToast(`⬆️ LEVEL UP! You reached Hero Level ${after.level}!`);
  }
  return { gained, mult: applyCombo ? combo.mult : 1.0, leveledUp: after.level > prevLvl, newLevel: after.level };
}

const GRADE_BOSSES = {
  2: { id: 'boss-g2', gradeNum: 2, imgKey: 'boss_g2', name: 'The Fraction Gargoyle', arena: 'Stone Bastion', hp: 10, maxMistakes: 1, icon: '🗿', accent: '#94a3b8', desc: '10 HP • Only 1 mistake allowed! Rapid-fire Number & Shape fundamentals.' },
  3: { id: 'boss-g3', gradeNum: 3, imgKey: 'boss_g3', name: 'Chronos, Keeper of Ratios', arena: 'Clockwork Vault', hp: 10, maxMistakes: 1, icon: '⏳', accent: '#fbbf24', desc: '10 HP • Only 1 mistake allowed! Ratio, Percentages & Angle properties.' },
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
  pool: [],
  hitsLanded: 0,
  critsLanded: 0,
  questionsFaced: 0,
  lastGradeNum: 2
};

let hintStage = 0;

function getGradeBossLockStatus(gradeNum) {
  const gradeQuests = IGCSE_QUESTS.filter(q => q.gradeNum === gradeNum);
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
  `;
  return `
    <img src="${imgSrc}"
         alt="${escapeHtml(boss.name)}"
         class="h-full w-full object-cover object-top"
         onerror="this.parentElement.innerHTML = \`${fallbackSvg.replace(/`/g, '\\`')}\`;" />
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

  const pool = IGCSE_QUESTS.filter(q => q.gradeNum === gradeNum);
  if (!pool.length) return;

  SoundFX.click();
  clearInterval(sprint.timerId);
  sprint.active = false;

  bossBattle = {
    active: true,
    boss,
    bossHp: boss.hp,
    bossMaxHp: boss.hp,
    playerHearts: 2,
    pool,
    hitsLanded: 0,
    critsLanded: 0,
    questionsFaced: 0,
    lastGradeNum: gradeNum
  };

  document.getElementById('sprint-live-bar').classList.add('hidden');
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
  const totalActive = IGCSE_QUESTS.reduce((sum, q) => sum + getQuestProgress(q.id).active, 0);
  const stage = previewStage > 0 ? previewStage : getStageInfo(totalActive).stage;
  const clsCfg = HERO_CLASSES[state.heroClass] || HERO_CLASSES.wizard;

  document.getElementById('boss-arena-pill').textContent = `${b.icon} ${b.arena}`;
  document.getElementById('boss-live-name').textContent = b.name;
  document.getElementById('boss-mistake-pill').textContent = bossBattle.playerHearts === 2 ? '⚠️ 1 Mistake Left' : '🚨 FINAL HEART';
  document.getElementById('boss-mistake-pill').className = bossBattle.playerHearts === 2
    ? 'rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-black text-amber-200 ring-1 ring-amber-400/40'
    : 'rounded-full bg-rose-600/35 px-2.5 py-0.5 text-[10px] font-black text-rose-200 ring-1 ring-rose-400/60 animate-pulse';

  const hearts = '❤️'.repeat(Math.max(0, bossBattle.playerHearts)) + '🖤'.repeat(Math.max(0, 2 - bossBattle.playerHearts));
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
  document.getElementById('boss-player-sub').textContent = `${bossBattle.playerHearts}/2 Hearts • 1 Mistake Max`;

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
    IGCSE_QUESTS.filter(q => q.gradeNum === b.gradeNum).forEach(q => {
      const p = getQuestProgress(q.id);
      if (p.decayedPts > 0) {
        const rec = state.quests[q.id] || { peak: 0, active: 0, lastPracticed: 0, completions: 0 };
        rec.lastPracticed = Date.now();
        rec.completions = Math.max(rec.completions, 0) + 1;
        state.quests[q.id] = rec;
        repairedCount++;
      }
    });

    const xpRes = awardXP(350, false);
    saveState();
    renderDashboard();
    renderQuests();

    document.getElementById('boss-sum-icon').textContent = '👑';
    document.getElementById('boss-sum-title').textContent = `Victory! ${b.name} Defeated!`;
    document.getElementById('boss-sum-sub').textContent = `${b.arena} conquered • ${bossBattle.hitsLanded} hits landed (${bossBattle.critsLanded} crits) • ${bossBattle.questionsFaced} questions faced`;
    document.getElementById('boss-sum-rewards').innerHTML = `
      <div class="font-extrabold text-amber-300">🏆 10-HP Boss Raid Rewards:</div>
      <div>• <strong class="text-sky-300">+${xpRes.gained} XP</strong> awarded to your Hero!</div>
      <div>• <strong class="text-amber-300">Gold Boss Crest</strong> ${firstTime ? 'permanently stamped' : 're-affirmed'} on Grade ${b.gradeNum === 2 ? '1–2' : b.gradeNum}!</div>
      <div>• <strong class="text-emerald-300">Mastery Shield Charge:</strong> ${repairedCount > 0 ? `${repairedCount} decayed objective(s) fortified in this grade!` : 'All objectives in this grade are already rust-free!'}</div>
    `;
  } else {
    SoundFX.wrong();
    document.getElementById('boss-sum-icon').textContent = '💀';
    document.getElementById('boss-sum-title').textContent = `Defeated by ${b.name}`;
    document.getElementById('boss-sum-sub').textContent = `Only 1 mistake is allowed per raid — ${b.name} still had ${bossBattle.bossHp}/${bossBattle.bossMaxHp} HP left.`;
    document.getElementById('boss-sum-rewards').innerHTML = `
      <div class="font-extrabold text-rose-300">Combat Debrief (1-Mistake Rule):</div>
      <div>• You took 2 hits (only <strong>1 mistake</strong> is permitted in Boss Raids).</div>
      <div>• Missed questions were saved to your <strong>Mistake Log</strong> for review.</div>
      <div>• Build a <strong>3+ streak</strong> to land <strong>2× Critical Damage</strong> and clear all 10 HP faster!</div>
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
  const stats = computeDomainStats(state.tierFilter);
  const scale = getRadarScaleConfig(state.tierFilter);
  const totalObjs = IGCSE_QUESTS.length;
  const maxPts = totalObjs * 10;
  let totalActive = 0, achievedCount = 0, decayedQuests = 0;

  IGCSE_QUESTS.forEach(q => {
    const p = getQuestProgress(q.id);
    totalActive += p.active;
    if (p.achieved) achievedCount++;
    if (p.decayedPts > 0) decayedQuests++;
  });

  const stageInfo = getStageInfo(totalActive);
  const clsCfg = HERO_CLASSES[state.heroClass] || HERO_CLASSES.wizard;
  const shownStage = previewStage > 0 ? previewStage : stageInfo.stage;
  const stageSubtitle = clsCfg.stageTitles[shownStage - 1];
  const domKeys = ['Number', 'Algebra', 'Shape', 'Data'];
  const unlockedGrades = domKeys.map(k => stats[k].displayActive).filter(g => g > 0);
  const avgGrade = unlockedGrades.length
    ? Math.round(unlockedGrades.reduce((acc, g) => acc + g, 0) / unlockedGrades.length)
    : 0;

  document.getElementById('header-subtitle').textContent = `Grades 1–9 Progression • ${totalObjs} Learning Objectives • Exam Sprint & Mistake Log`;
  document.getElementById('hero-avatar-box').innerHTML = renderHeroAvatar(state.heroClass, shownStage);
  document.getElementById('hero-rank-badge').textContent = previewStage > 0
    ? `Previewing Stage ${shownStage} • ${stageSubtitle}`
    : stageInfo.label;
  document.getElementById('hero-grade-display').textContent = avgGrade > 0 ? `Overall: Grade ${avgGrade}` : 'Overall: Grade —';
  document.getElementById('hero-class-name').textContent = `${clsCfg.name} (${stageSubtitle})`;

  [0, 1, 2, 3, 4, 5].forEach(s => {
    const sBtn = document.getElementById(`stg-btn-${s}`);
    if (!sBtn) return;
    sBtn.className = previewStage === s
      ? 'rounded-lg bg-amber-400 px-1.5 py-0.5 text-[10px] font-black text-slate-950 transition'
      : 'rounded-lg px-1.5 py-0.5 text-[10px] font-bold text-slate-400 hover:text-white transition';
  });
  document.getElementById('hero-power-display').textContent = `${totalActive} / ${maxPts} pts`;
  const lvlProg = getLevelProgress();
  const comboInfo = getComboInfo(sessionStreak);
  const bossCount = Object.keys(state.bossesDefeated || {}).filter(k => state.bossesDefeated[k]).length;
  document.getElementById('hero-level-badge').textContent = `⚡ Lv. ${lvlProg.level} (${state.xp || 0} Total XP)`;
  const cBadge = document.getElementById('hero-combo-badge');
  cBadge.textContent = comboInfo.label ? `${comboInfo.label} • ${comboInfo.badge}` : comboInfo.badge;
  cBadge.className = `rounded-full px-2 py-0.5 text-[10px] font-extrabold ${comboInfo.cls}`;
  document.getElementById('hero-xp-text').textContent = lvlProg.level >= 50 ? 'MAX LEVEL' : `${lvlProg.currentXp} / ${lvlProg.nextXp} XP`;
  document.getElementById('hero-xp-bar').style.width = `${lvlProg.pct}%`;
  document.getElementById('streak-banner').textContent = `🔥 Best Streak: ${state.bestStreak} • 👑 Bosses: ${bossCount}/8`;
  updateSoundButton();

  document.getElementById('dom-tab-All').textContent = `All (${totalObjs})`;
  document.getElementById('dom-tab-Number').textContent = `Number • STR (${IGCSE_QUESTS.filter(q => q.domain === 'Number').length})`;
  document.getElementById('dom-tab-Algebra').textContent = `Algebra • MAG (${IGCSE_QUESTS.filter(q => q.domain === 'Algebra').length})`;
  document.getElementById('dom-tab-Shape').textContent = `Shape • AGI (${IGCSE_QUESTS.filter(q => q.domain === 'Shape').length})`;
  document.getElementById('dom-tab-Data').textContent = `Data • WIS (${IGCSE_QUESTS.filter(q => q.domain === 'Data').length})`;

  ['wizard', 'dragon', 'knight', 'ninja', 'archer', 'necromancer'].forEach(k => {
    const btn = document.getElementById(`cls-${k}`);
    if (!btn) return;
    btn.className = k === state.heroClass
      ? 'rounded-xl bg-teal-500/25 px-2 py-1.5 text-xs font-extrabold text-teal-200 ring-1 ring-teal-400/50 transition'
      : 'rounded-xl bg-slate-800/80 px-2 py-1.5 text-xs font-bold text-slate-400 hover:bg-slate-700 transition';
  });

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

  document.getElementById('shield-toggle').checked = state.shieldEnabled;
  document.getElementById('grades-achieved-label').textContent = `${achievedCount} / ${totalObjs}`;
  document.getElementById('decayed-count-label').textContent = `${decayedQuests} Objectives`;

  const mCount = state.mistakes.length;
  document.getElementById('mistakes-nav-btn').textContent = `Mistakes (${mCount})`;
  document.getElementById('mistakes-dash-label').textContent = `${mCount} to Review`;
}

// =========================================================================
// 6. FILTERS, TRAIN WEAKEST, SORTING & QUEST RENDERING
// =========================================================================
function getFilteredQuests() {
  const search = (document.getElementById('search-box')?.value || '').trim().toLowerCase();
  return IGCSE_QUESTS.filter(q => {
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
  const pool = getFilteredQuests();
  const candidates = pool.length ? pool : IGCSE_QUESTS;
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

  // Priority flat grid view when sorting by Most Decayed or Lowest Score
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
              <span class="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-slate-300">${boss.arena} • ${boss.hp} HP • 1 Mistake Max</span>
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
  const pool = getFilteredQuests();
  const tierTxt = state.tierFilter === 'all' ? 'All Grades (1–9)' : state.tierFilter === 'foundation' ? 'Foundation (1–5)' : state.tierFilter === 'core' ? 'Grades 3–6' : 'Higher (6–9)';
  const domTxt = state.domainFilter === 'All' ? 'All Domains' : state.domainFilter;
  const grTxt = state.gradeFilter === 'all' ? '' : ` • Grade ${state.gradeFilter}`;
  document.getElementById('sprint-pool-info').innerHTML =
    `Questions will be drawn randomly from <strong>${pool.length || IGCSE_QUESTS.length} learning objectives</strong> (${tierTxt} • ${domTxt}${grTxt}). Every correct answer still adds <strong>+1 pt</strong> to that objective!`;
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
  const filtered = getFilteredQuests();
  sprint = {
    active: true,
    timerId: null,
    remainingSec: durationSec,
    pool: filtered.length ? filtered : IGCSE_QUESTS,
    attempted: 0,
    correct: 0,
    streak: 0,
    bestStreak: 0
  };

  bossBattle.active = false;
  document.getElementById('boss-live-bar').classList.add('hidden');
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
  currentQuest = IGCSE_QUESTS.find(q => q.id === id);
  if (!currentQuest) return;
  document.getElementById('sprint-live-bar').classList.add('hidden');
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
  document.getElementById('boss-live-bar').classList.add('hidden');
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
  document.getElementById('q-syllabus-note').textContent = `Learning Objective: ${currentQuest.syllabus}`;
}

function nextQuestQuestion() {
  if (bossBattle.active) {
    if (bossBattle.bossHp <= 0) { finishBossBattle(true); return; }
    if (bossBattle.playerHearts <= 0) { finishBossBattle(false); return; }
    currentQuest = pick(bossBattle.pool);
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

  const xpRes = awardXP(25, true);
  let bonusNote = '';
  const justHitTen = (newActive === 10 && prev.active < 10);

  if (newActive === 5 && prev.active < 5) {
    awardXP(50, false);
    bonusNote = ' • +50 XP Unlock Bonus!';
    showToast(`🎉 Unlocked ${currentQuest.title} (${currentQuest.gradeLabel})! +50 XP`);
  } else if (justHitTen) {
    awardXP(100, false);
    SoundFX.levelUp();
    bonusNote = ' • +100 XP Mastery Bonus!';
    showToast(`🏆 Mastered ${currentQuest.title} (10/10)! +100 XP`);
  }

  saveState();
  updateModalHeader();
  renderDashboard();
  renderQuests();

  if (justHitTen) {
    const masteryBanner = document.getElementById('q-mastery-banner');
    if (masteryBanner) {
      document.getElementById('q-mastery-banner-title').textContent = `🏆 10/10 MASTERED: ${currentQuest.title}!`;
      document.getElementById('q-mastery-banner-sub').textContent = `Incredible work! You reached 10/10 on this ${currentQuest.gradeLabel} objective (+100 XP Bonus).`;
      masteryBanner.classList.remove('animate-mastery-pop');
      void masteryBanner.offsetWidth;
      masteryBanner.classList.add('animate-mastery-pop');
    }
  }

  return { gainedXp: xpRes.gained, mult: xpRes.mult, bonusNote, justHitTen };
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
    fb.innerHTML = `<strong>✓ Correct! (+1 pt • +${rec.gainedXp} XP${multTag}${rec.bonusNote})</strong>${bossMsg}${workedHtml}`;

    if (bossBattle.active && bossBattle.bossHp <= 0) {
      document.getElementById('q-next-btn').textContent = '👑 Claim Boss Victory →';
    } else {
      document.getElementById('q-next-btn').textContent = 'Next Question (Enter) →';
    }
  } else {
    sessionStreak = 0;
    SoundFX.wrong();
    logMistake(userAnswerText || '—', ansText);
    let bossCounter = '';
    if (bossBattle.active) {
      bossBattle.playerHearts = Math.max(0, bossBattle.playerHearts - 1);
      triggerBossCounterAttack();
      updateBossLiveBar();
      bossCounter = bossBattle.playerHearts === 0
        ? ` • <span class="text-rose-300 font-black">💀 2nd Mistake — No Hearts Left!</span>`
        : ` • <span class="text-rose-300 font-black">💥 Boss Counter-Attack! (-1 ❤️ • 0 Mistakes Left)</span>`;
    }
    updateModalHeader();
    renderDashboard();
    fb.className = 'rounded-2xl bg-rose-500/15 p-4 text-xs leading-relaxed text-rose-200 ring-1 ring-rose-400/40 sm:text-sm';
    fb.innerHTML = `<strong>✕ Not quite (saved to Mistake Log).</strong> Expected: <strong>${ansText}</strong>${bossCounter}${workedHtml}`;

    if (bossBattle.active && bossBattle.playerHearts <= 0) {
      document.getElementById('q-next-btn').textContent = 'View Battle Result →';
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

  // Use evaluateStudentAnswer if available in questions.js for near-miss coaching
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
    localStorage.setItem('igcse_keypad_open', open ? '1' : '0');
  };

  setOpen(localStorage.getItem('igcse_keypad_open') === '1');

  toggleBtn.addEventListener('click', () => setOpen(drawer.classList.contains('hidden')));

  drawer.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    if (btn.dataset.action === 'close') {
      setOpen(false);
      return;
    }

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
    } else if (btn.dataset.insert) {
      const char = btn.dataset.insert;
      input.value = input.value.slice(0, start) + char + input.value.slice(end);
      input.setSelectionRange(start + char.length, start + char.length);
    }
    input.focus();
  });
}

function initScientificCalc() {
  const widget = document.getElementById('sci-calc-widget');
  const panel = document.getElementById('sci-calc-panel');
  const toggleBtn = document.getElementById('toggle-calc-btn');
  const closeBtn = document.getElementById('calc-close-btn');
  const useAnsBtn = document.getElementById('calc-insert-ans-btn');
  const keysBox = document.getElementById('sci-calc-keys');
  const exprEl = document.getElementById('sci-calc-expr');
  const dispEl = document.getElementById('sci-calc-display');
  if (!widget || !panel || !toggleBtn || !keysBox) return;

  let expr = '';
  let lastAns = 0;

  const setOpen = (open) => {
    panel.classList.toggle('hidden', !open);
    toggleBtn.classList.toggle('active', open);
    toggleBtn.setAttribute('aria-expanded', String(open));
  };

  const evaluateCalc = (raw) => {
    if (!raw.trim()) return 0;
    const openParens = (raw.match(/\(/g) || []).length;
    const closeParens = (raw.match(/\)/g) || []).length;
    let balanced = raw + ')'.repeat(Math.max(0, openParens - closeParens));

    const jsExpr = balanced
      .replace(/Ans/g, `(${lastAns})`)
      .replace(/pi/g, `(${Math.PI})`)
      .replace(/sqrt\(/g, 'Math.sqrt(')
      .replace(/sin\(/g, 'Math.sin((Math.PI/180)*')
      .replace(/cos\(/g, 'Math.cos((Math.PI/180)*')
      .replace(/tan\(/g, 'Math.tan((Math.PI/180)*')
      .replace(/\^/g, '**');

    if (/[^0-9+\-*/().,\sMathsqrtincotapPI]/.test(jsExpr)) {
      throw new Error('Invalid characters');
    }
    const val = Function(`"use strict"; return (${jsExpr});`)();
    if (!Number.isFinite(val)) throw new Error('Math error');
    return Number(val.toPrecision(10));
  };

  toggleBtn.addEventListener('click', () => setOpen(panel.classList.contains('hidden')));
  if (closeBtn) closeBtn.addEventListener('click', () => setOpen(false));

  document.addEventListener('click', (e) => {
    if (!panel.classList.contains('hidden') && !widget.contains(e.target)) {
      setOpen(false);
    }
  });

  if (useAnsBtn) {
    useAnsBtn.addEventListener('click', () => {
      const inp = document.getElementById('q-free-input');
      const inputArea = document.getElementById('q-input-area');
      if (inp && inputArea && !inputArea.classList.contains('hidden') && !inp.disabled) {
        inp.value = String(dispEl.textContent === 'Error' ? lastAns : dispEl.textContent);
        inp.focus();
        showToast('Inserted calculator result into answer box.');
      } else {
        showToast('Open a free-response question to insert your answer.');
      }
    });
  }

  keysBox.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-calc]');
    if (!btn) return;
    const token = btn.dataset.calc;

    if (token === 'AC') {
      expr = '';
      exprEl.textContent = '';
      dispEl.textContent = '0';
      return;
    }
    if (token === 'DEL') {
      expr = expr.slice(0, -1);
      exprEl.textContent = expr;
      if (!expr) dispEl.textContent = '0';
      return;
    }
    if (token === '=') {
      try {
        const res = evaluateCalc(expr);
        lastAns = res;
        exprEl.textContent = `${expr} =`;
        dispEl.textContent = String(res);
        expr = String(res);
      } catch {
        dispEl.textContent = 'Error';
      }
      return;
    }

    expr += token;
    exprEl.textContent = expr;
  });
}

function initSaveTransfer() {
  const modal = document.getElementById('save-code-modal');
  const title = document.getElementById('save-modal-title');
  const desc = document.getElementById('save-modal-desc');
  const textarea = document.getElementById('save-code-textarea');
  const feedback = document.getElementById('save-modal-feedback');
  const actionBtn = document.getElementById('save-modal-action-btn');
  const exportBtn = document.getElementById('export-save-btn');
  const importBtn = document.getElementById('import-save-btn');

  if (!modal || !exportBtn || !importBtn) return;

  let mode = 'export';

  exportBtn.addEventListener('click', () => {
    mode = 'export';
    title.textContent = '📤 Export Save Code';
    desc.textContent = 'Copy this code and paste it on another device to transfer your XP, mastery, and mistake journal.';
    feedback.textContent = '';
    actionBtn.textContent = '📋 Copy to Clipboard';
    textarea.readOnly = true;

    const payload = { v: 1, ts: Date.now(), state };
    textarea.value = btoa(encodeURIComponent(JSON.stringify(payload)));
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    textarea.select();
  });

  importBtn.addEventListener('click', () => {
    mode = 'import';
    title.textContent = '📥 Import Save Code';
    desc.textContent = 'Paste a save code from another device below. This will replace your current local progress.';
    feedback.textContent = '';
    actionBtn.textContent = '✅ Restore Progress';
    textarea.readOnly = false;
    textarea.value = '';
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    textarea.focus();
  });

  actionBtn.addEventListener('click', async () => {
    if (mode === 'export') {
      try {
        await navigator.clipboard.writeText(textarea.value);
        feedback.style.color = '#34d399';
        feedback.textContent = 'Copied! Paste this code on your other device.';
      } catch {
        textarea.select();
        feedback.style.color = '#fbbf24';
        feedback.textContent = 'Press Ctrl+C / Cmd+C to copy the highlighted code.';
      }
      return;
    }

    const raw = textarea.value.trim();
    if (!raw) {
      feedback.style.color = '#f87171';
      feedback.textContent = 'Please paste a save code first.';
      return;
    }

    try {
      const parsed = JSON.parse(decodeURIComponent(atob(raw)));
      if (!parsed || typeof parsed.state !== 'object' || !parsed.state.quests) {
        throw new Error('Invalid save format');
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed.state));
      feedback.style.color = '#34d399';
      feedback.textContent = 'Progress restored! Reloading dashboard...';
      setTimeout(() => location.reload(), 650);
    } catch {
      feedback.style.color = '#f87171';
      feedback.textContent = 'Invalid or corrupted save code. Double-check that you copied the full text.';
    }
  });
}

// Unified Global Keyboard Handler (Escape for all modals/drawers + Quest shortcuts)
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const calcPanel = document.getElementById('sci-calc-panel');
    if (calcPanel && !calcPanel.classList.contains('hidden')) {
      calcPanel.classList.add('hidden');
      document.getElementById('toggle-calc-btn')?.classList.remove('active');
      return;
    }
    const keypadDrawer = document.getElementById('math-keypad-drawer');
    if (keypadDrawer && !keypadDrawer.classList.contains('hidden') && document.activeElement?.id === 'q-free-input') {
      keypadDrawer.classList.add('hidden');
      document.getElementById('toggle-keypad-btn')?.classList.remove('active');
      return;
    }
    const svgModal = document.getElementById('svg-zoom-modal');
    if (svgModal && !svgModal.classList.contains('hidden')) {
      closeSvgInspector();
      return;
    }
    const saveModal = document.getElementById('save-code-modal');
    if (saveModal && !saveModal.classList.contains('hidden')) {
      saveModal.classList.add('hidden');
      saveModal.classList.remove('flex');
      return;
    }
    const mistakeModal = document.getElementById('mistake-modal');
    if (mistakeModal && !mistakeModal.classList.contains('hidden')) {
      closeMistakeModal();
      return;
    }
    const sprintModal = document.getElementById('sprint-setup-modal');
    if (sprintModal && !sprintModal.classList.contains('hidden')) {
      closeSprintSetup();
      return;
    }
    const questModal = document.getElementById('quest-modal');
    if (questModal && !questModal.classList.contains('hidden')) {
      closeQuestModal();
      return;
    }
  }

  const modalOpen = !document.getElementById('quest-modal').classList.contains('hidden');
  const summaryVisible = !document.getElementById('sprint-summary-body').classList.contains('hidden');
  if (!modalOpen || summaryVisible) return;

  const activeTag = document.activeElement?.tagName;
  if (questionAnswered && e.key === 'Enter') {
    e.preventDefault();
    nextQuestQuestion();
    return;
  }
  if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;

  if (e.key.toLowerCase() === 'h') {
    toggleHintBox();
  } else if (!questionAnswered && currentQuestion?.mode === 'mc' && ['1', '2', '3', '4'].includes(e.key)) {
    const idx = Number(e.key) - 1;
    if (idx < currentQuestion.options.length) selectMC(idx);
  }
});

// =========================================================================
// 11. UI CONTROLS & INITIALISATION
// =========================================================================
function setTierFilter(t) {
  if (!['all', 'foundation', 'core', 'higher'].includes(t)) return;
  state.tierFilter = t;
  saveState();
  updateFilterButtons();
  renderDashboard();
  renderQuests();
  const labels = {
    all: 'Active tier set to All Grades (1–9)',
    foundation: 'Active tier set to Foundation (1–5) • Radar scaled 0–5',
    core: 'Active tier set to Core Crossover (3–6) • Radar scaled 2–6',
    higher: 'Active tier set to Higher Only (6–9) • Radar scaled 5–9'
  };
  showToast(labels[t]);
}

function setDomain(d) {
  state.domainFilter = d;
  updateFilterButtons();
  renderQuests();
}

function setGradeFilter(g) {
  state.gradeFilter = g;
  updateFilterButtons();
  renderQuests();
}

function toggleRepairFilter() {
  state.repairOnly = !state.repairOnly;
  updateFilterButtons();
  renderQuests();
}

function setHeroClass(cls) {
  state.heroClass = CLASS_MIGRATION[cls] || cls;
  saveState();
  renderDashboard();
}

function setPreviewStage(st) {
  previewStage = st;
  renderDashboard();
}

function toggleShield() {
  state.shieldEnabled = document.getElementById('shield-toggle').checked;
  saveState();
  renderDashboard();
  renderQuests();
  showToast(state.shieldEnabled ? 'Mastery Shield enabled (28-day decay)' : 'Mastery Shield disabled (14-day decay)');
}

function handleResetClick() {
  const btn = document.getElementById('reset-progress-btn');
  if (!resetConfirmPending) {
    resetConfirmPending = true;
    btn.textContent = 'Click again to confirm reset';
    setTimeout(() => {
      resetConfirmPending = false;
      btn.textContent = 'Reset Progress';
    }, 3500);
    return;
  }
  resetConfirmPending = false;
  btn.textContent = 'Reset Progress';
  state.quests = {};
  state.mistakes = [];
  state.bestStreak = 0;
  state.xp = 0;
  state.level = 1;
  state.bossesDefeated = {};
  saveState();
  renderDashboard();
  renderQuests();
  showToast('All Year 10 IGCSE progress reset.');
}

function init() {
  loadState();
  updateFilterButtons();
  renderDashboard();
  renderQuests();
  initMathKeypad();
  initScientificCalc();
  initSaveTransfer();
}

init();
```[cite: 19]

---

### 2. Complete `index_4.html`

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Mr Reid's Maths Quest RPG v2.8 — Year 10 Edexcel IGCSE (Boss Raids, XP &amp; Diagrams)</title>
  <!-- Tailwind CSS -->
  <script src="https://cdn.tailwindcss.com"></script>
  <!-- Google Fonts: Inter -->
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="styles.css" />
</head>
<body class="min-h-screen antialiased selection:bg-teal-500 selection:text-white">
  <!-- ========================================================= -->
  <!-- TOP NAVIGATION BAR (EDEXCEL IGCSE THEME)                  -->
  <!-- ========================================================= -->
  <header class="sticky top-0 z-30 border-b border-slate-800/90 bg-slate-950/90 backdrop-blur-md">
    <div class="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
      <div class="flex items-center gap-3">
        <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 via-sky-500 to-indigo-600 text-lg font-black text-white shadow-lg shadow-teal-500/20">
          ∫
        </div>
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <h1 class="text-base font-extrabold tracking-tight text-white sm:text-lg">Mr Reid's Maths Quest RPG</h1>
            <span class="rounded-full bg-teal-500/20 px-2.5 py-0.5 text-xs font-bold text-teal-300 ring-1 ring-teal-400/35">Year 10 • Edexcel IGCSE</span>
          </div>
          <p id="header-subtitle" class="text-xs text-slate-400">Grades 1–9 • Boss Raids, XP &amp; Diagrams • Exam Sprint &amp; Mistake Log</p>
        </div>
      </div>

      <!-- Actions & Tier Filter -->
      <div class="flex flex-wrap items-center gap-2">
        <button onclick="toggleSound()" id="sound-toggle-btn" title="Toggle Web Audio Sound FX" class="rounded-xl bg-slate-800/90 px-3 py-2 text-xs font-bold text-teal-300 ring-1 ring-slate-700 transition hover:bg-slate-700">
          🔊 SFX On
        </button>
        <button onclick="launchWeakestObjective()" id="train-weakest-btn" title="Practice your most decayed or lowest-scoring objective" class="rounded-xl bg-teal-500/15 px-3 py-2 text-xs font-extrabold text-teal-300 ring-1 ring-teal-400/35 transition hover:bg-teal-500/25">
          🎯 Train Weakest
        </button>
        <button onclick="openSprintSetup()" class="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:brightness-110">
          ⏱ Exam Sprint
        </button>
        <button onclick="openMistakeModal()" id="mistakes-nav-btn" class="rounded-xl bg-rose-500/15 px-3 py-2 text-xs font-bold text-rose-300 ring-1 ring-rose-400/35 transition hover:bg-rose-500/25">
          Mistakes (0)
        </button>
        <div class="flex flex-wrap items-center gap-1 rounded-2xl bg-slate-900 p-1 ring-1 ring-slate-800">
          <button onclick="setTierFilter('all')" id="tier-btn-all" class="rounded-xl px-2.5 py-1.5 text-xs font-bold transition-all">All (1–9)</button>
          <button onclick="setTierFilter('foundation')" id="tier-btn-foundation" class="rounded-xl px-2.5 py-1.5 text-xs font-bold transition-all">Found (1–5)</button>
          <button onclick="setTierFilter('core')" id="tier-btn-core" class="rounded-xl px-2.5 py-1.5 text-xs font-bold transition-all">Core (3–6)</button>
          <button onclick="setTierFilter('higher')" id="tier-btn-higher" class="rounded-xl px-2.5 py-1.5 text-xs font-bold transition-all">Higher (6–9)</button>
        </div>
      </div>
    </div>
  </header>

  <main class="mx-auto max-w-7xl space-y-6 px-4 py-6">
    <!-- ========================================================= -->
    <!-- TOP DASHBOARD: HERO GRADE CARD, RADAR CHART, DECAY STATUS -->
    <!-- ========================================================= -->
    <section class="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <!-- Hero Character & IGCSE Grade Card -->
      <div class="glass-panel flex flex-col justify-between rounded-3xl p-5 lg:col-span-5">
        <div class="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div class="flex shrink-0 flex-col items-center gap-1.5">
            <div id="hero-avatar-box" class="flex h-40 w-28 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 p-1 ring-1 ring-slate-700/80 shadow-inner"></div>
            <div class="flex items-center gap-1 rounded-xl bg-slate-900/95 p-1 ring-1 ring-slate-800" title="Preview Hero Evolution Stages">
              <button onclick="setPreviewStage(0)" id="stg-btn-0" class="rounded-lg px-1.5 py-0.5 text-[10px] font-extrabold transition">Live</button>
              <button onclick="setPreviewStage(1)" id="stg-btn-1" class="rounded-lg px-1.5 py-0.5 text-[10px] font-bold transition">1</button>
              <button onclick="setPreviewStage(2)" id="stg-btn-2" class="rounded-lg px-1.5 py-0.5 text-[10px] font-bold transition">2</button>
              <button onclick="setPreviewStage(3)" id="stg-btn-3" class="rounded-lg px-1.5 py-0.5 text-[10px] font-bold transition">3</button>
              <button onclick="setPreviewStage(4)" id="stg-btn-4" class="rounded-lg px-1.5 py-0.5 text-[10px] font-bold transition">4</button>
              <button onclick="setPreviewStage(5)" id="stg-btn-5" class="rounded-lg px-1.5 py-0.5 text-[10px] font-bold transition">5</button>
            </div>
          </div>
          <div class="min-w-0 flex-1 space-y-2">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span id="hero-rank-badge" class="rounded-full bg-teal-500/20 px-2.5 py-0.5 text-xs font-bold text-teal-300 ring-1 ring-teal-400/30">Stage 1 • Foundation Initiate</span>
              <span id="hero-grade-display" class="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-xs font-extrabold text-amber-300 ring-1 ring-amber-400/35">Overall: Grade —</span>
            </div>
            <div class="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
              <h2 id="hero-class-name" class="min-w-0 flex-1 text-xl font-extrabold text-white">Arcane Wizard</h2>
              <span id="hero-power-display" class="shrink-0 whitespace-nowrap text-[11px] font-semibold text-slate-400">0 / 990 pts</span>
            </div>
            <!-- v2.8 XP, Level & Combo Multiplier Bar -->
            <div class="rounded-2xl bg-slate-900/90 p-2.5 ring-1 ring-slate-800/90 space-y-1.5">
              <div class="flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-extrabold">
                <span id="hero-level-badge" class="text-sky-300">⚡ Lv. 1</span>
                <span id="hero-combo-badge" class="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-slate-300">1.0× XP</span>
                <span id="hero-xp-text" class="text-slate-400 font-semibold">0 / 100 XP</span>
              </div>
              <div class="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div id="hero-xp-bar" class="h-full rounded-full bg-gradient-to-r from-sky-400 via-teal-400 to-amber-400 transition-all duration-500" style="width:0%"></div>
              </div>
            </div>
            <p class="text-xs text-slate-400">Reach <strong class="text-teal-300">5/10 active pts</strong> in any learning objective to unlock that IGCSE Grade in your domain and evolve your hero!</p>
            <div class="grid grid-cols-3 gap-1.5 pt-1" title="Switch Hero Class">
              <button onclick="setHeroClass('wizard')" id="cls-wizard" class="rounded-xl px-2 py-1.5 text-xs font-bold transition">Wizard</button>
              <button onclick="setHeroClass('dragon')" id="cls-dragon" class="rounded-xl px-2 py-1.5 text-xs font-bold transition">Dragon</button>
              <button onclick="setHeroClass('knight')" id="cls-knight" class="rounded-xl px-2 py-1.5 text-xs font-bold transition">Knight</button>
              <button onclick="setHeroClass('ninja')" id="cls-ninja" class="rounded-xl px-2 py-1.5 text-xs font-bold transition">Ninja</button>
              <button onclick="setHeroClass('archer')" id="cls-archer" class="rounded-xl px-2 py-1.5 text-xs font-bold transition">Archer</button>
              <button onclick="setHeroClass('necromancer')" id="cls-necromancer" class="rounded-xl px-2 py-1.5 text-xs font-bold transition">Necromancer</button>
            </div>
          </div>
        </div>

        <!-- 4 IGCSE Domain Grades & Reset -->
        <div class="mt-5 space-y-3">
          <div class="grid grid-cols-2 gap-2.5 sm:grid-cols-4" id="domain-summary-cards"></div>
          <div class="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
            <span id="streak-banner" class="text-[11px] font-semibold text-amber-300">Best Streak: 0</span>
            <button onclick="handleResetClick()" id="reset-progress-btn" class="rounded-xl bg-rose-950/70 px-3 py-1.5 text-xs font-bold text-rose-300 ring-1 ring-rose-500/35 transition hover:bg-rose-900/70">
              Reset Progress
            </button>
          </div>
        </div>
      </div>

      <!-- Live Peak vs Active IGCSE Grade Radar Chart -->
      <div class="glass-panel flex flex-col items-center justify-between rounded-3xl p-5 lg:col-span-4">
        <div class="flex w-full items-center justify-between gap-2">
          <div>
            <h3 id="radar-title" class="text-sm font-extrabold text-white">IGCSE Grade Radar (1–9)</h3>
            <p id="radar-subtitle" class="text-xs text-slate-400">Peak Mastery vs. Active (Decayed)</p>
          </div>
          <div class="flex items-center gap-3 text-[11px] font-semibold">
            <span class="flex items-center gap-1 text-amber-400"><span class="h-2.5 w-2.5 rounded-full bg-amber-400/60 ring-1 ring-amber-400"></span>Peak</span>
            <span class="flex items-center gap-1 text-teal-400"><span class="h-2.5 w-2.5 rounded-full bg-teal-400/70 ring-1 ring-teal-300"></span>Active</span>
          </div>
        </div>
        <div id="radar-box" class="my-1 flex w-full flex-1 items-center justify-center"></div>
        <p id="radar-caption" class="text-center text-xs text-slate-400"></p>
      </div>

      <!-- Real-Time Skill Decay, Mastery Shield & Mistakes -->
      <div class="glass-panel flex flex-col justify-between rounded-3xl p-5 lg:col-span-3">
        <div>
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-extrabold text-white">Exam Readiness</h3>
            <span class="rounded-full bg-orange-500/20 px-2 py-0.5 text-[11px] font-bold text-orange-300">14-Day Decay</span>
          </div>
          <p class="mt-1.5 text-xs leading-relaxed text-slate-400">
            Unpractised objectives decay by <strong class="text-orange-300">1 pt every 14 days</strong>. Correct answers award <strong class="text-emerald-300">+1 pt</strong> (max 10).
          </p>

          <label class="mt-3 flex cursor-pointer items-center justify-between rounded-2xl bg-slate-900/90 px-3 py-2.5 ring-1 ring-slate-800">
            <div>
              <div class="text-xs font-bold text-white">Mastery Shield</div>
              <div class="text-[10px] text-slate-400">3+ completions → 28-day decay</div>
            </div>
            <input type="checkbox" id="shield-toggle" onchange="toggleShield()" class="h-4 w-4 accent-teal-500" />
          </label>
        </div>

        <div class="mt-4 rounded-2xl bg-slate-900/90 p-3 ring-1 ring-slate-800 space-y-1.5">
          <div class="flex items-center justify-between text-xs">
            <span class="text-slate-400">Objectives Unlocked:</span>
            <span id="grades-achieved-label" class="font-extrabold text-teal-300">0 / 99</span>
          </div>
          <div class="flex items-center justify-between text-xs">
            <span class="text-slate-400">Decayed Objectives:</span>
            <span id="decayed-count-label" class="font-extrabold text-orange-400">0 Objectives</span>
          </div>
          <div class="flex items-center justify-between text-xs">
            <span class="text-slate-400">Saved Mistakes:</span>
            <button onclick="openMistakeModal()" id="mistakes-dash-label" class="font-extrabold text-rose-400 hover:underline">0 to Review</button>
          </div>
        </div>
      </div>
    </section>

    <!-- ========================================================= -->
    <!-- DOMAIN TABS, GRADE FILTER, SORT & SEARCH                  -->
    <!-- ========================================================= -->
    <section class="glass-panel flex flex-col gap-3 rounded-3xl p-4">
      <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div class="flex flex-wrap items-center gap-1.5" id="domain-tabs">
          <button onclick="setDomain('All')" data-dom="All" id="dom-tab-All" class="dom-btn rounded-xl px-3.5 py-2 text-xs font-bold transition">All</button>
          <button onclick="setDomain('Number')" data-dom="Number" id="dom-tab-Number" class="dom-btn rounded-xl px-3.5 py-2 text-xs font-bold transition">Number • STR</button>
          <button onclick="setDomain('Algebra')" data-dom="Algebra" id="dom-tab-Algebra" class="dom-btn rounded-xl px-3.5 py-2 text-xs font-bold transition">Algebra • MAG</button>
          <button onclick="setDomain('Shape')" data-dom="Shape" id="dom-tab-Shape" class="dom-btn rounded-xl px-3.5 py-2 text-xs font-bold transition">Shape • AGI</button>
          <button onclick="setDomain('Data')" data-dom="Data" id="dom-tab-Data" class="dom-btn rounded-xl px-3.5 py-2 text-xs font-bold transition">Data • WIS</button>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <select
            id="sort-select"
            onchange="renderQuests()"
            aria-label="Sort learning objectives"
            class="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-bold text-slate-200 focus:border-teal-500 focus:outline-none"
          >
            <option value="grade">Sort: Grade Order</option>
            <option value="decayed">Sort: Most Decayed First</option>
            <option value="lowest">Sort: Lowest Score First</option>
          </select>
          <button onclick="toggleRepairFilter()" id="repair-only-btn" class="rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-bold text-orange-300 ring-1 ring-orange-500/30 transition hover:bg-slate-700">
            Decayed Only
          </button>
          <input
            type="text"
            id="search-box"
            oninput="renderQuests()"
            placeholder="Search learning objectives (e.g. standard form, reverse %)..."
            class="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs text-white placeholder-slate-400 focus:border-teal-500 focus:outline-none sm:w-72"
          />
        </div>
      </div>

      <!-- Grade Quick-Filter Row -->
      <div class="flex flex-wrap items-center gap-1.5 border-t border-slate-800/80 pt-3">
        <span class="mr-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">Grade:</span>
        <button onclick="setGradeFilter('all')" data-grade="all" class="grade-btn rounded-lg px-2.5 py-1 text-[11px] font-bold transition">All</button>
        <button onclick="setGradeFilter(2)" data-grade="2" class="grade-btn rounded-lg px-2.5 py-1 text-[11px] font-bold transition">G1–2</button>
        <button onclick="setGradeFilter(3)" data-grade="3" class="grade-btn rounded-lg px-2.5 py-1 text-[11px] font-bold transition">G3</button>
        <button onclick="setGradeFilter(4)" data-grade="4" class="grade-btn rounded-lg px-2.5 py-1 text-[11px] font-bold transition">G4</button>
        <button onclick="setGradeFilter(5)" data-grade="5" class="grade-btn rounded-lg px-2.5 py-1 text-[11px] font-bold transition">G5</button>
        <button onclick="setGradeFilter(6)" data-grade="6" class="grade-btn rounded-lg px-2.5 py-1 text-[11px] font-bold transition">G6</button>
        <button onclick="setGradeFilter(7)" data-grade="7" class="grade-btn rounded-lg px-2.5 py-1 text-[11px] font-bold transition">G7</button>
        <button onclick="setGradeFilter(8)" data-grade="8" class="grade-btn rounded-lg px-2.5 py-1 text-[11px] font-bold transition">G8</button>
        <button onclick="setGradeFilter(9)" data-grade="9" class="grade-btn rounded-lg px-2.5 py-1 text-[11px] font-bold transition">G9</button>
      </div>
    </section>

    <!-- ========================================================= -->
    <!-- LEARNING OBJECTIVES SECTIONS (GROUPED BY GRADE)           -->
    <!-- ========================================================= -->
    <section id="quests-container" class="space-y-7"></section>
  </main>

  <!-- ========================================================= -->
  <!-- FOOTER: CROSS-DEVICE SAVE TRANSFER                        -->
  <!-- ========================================================= -->
  <footer class="mx-auto max-w-7xl border-t border-slate-800/80 px-4 py-6">
    <div class="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
      <span>Progress is saved automatically in this browser. Transfer between school &amp; home:</span>
      <div class="flex items-center gap-2">
        <button type="button" id="export-save-btn" class="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-200 ring-1 ring-slate-700 transition hover:bg-slate-800 hover:text-teal-300">
          📤 Export Save
        </button>
        <button type="button" id="import-save-btn" class="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-200 ring-1 ring-slate-700 transition hover:bg-slate-800 hover:text-teal-300">
          📥 Import Save
        </button>
      </div>
    </div>
  </footer>

  <!-- ========================================================= -->
  <!-- FLOATING SCIENTIFIC CALCULATOR (MINIMIZED PILL + PANEL)   -->
  <!-- ========================================================= -->
  <div id="sci-calc-widget" class="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-2">
    <!-- Expanded Calculator Panel -->
    <div id="sci-calc-panel" class="hidden w-72 rounded-2xl border border-slate-700 bg-slate-950/95 p-3.5 shadow-2xl backdrop-blur-md">
      <div class="mb-2 flex items-center justify-between border-b border-slate-800 pb-2">
        <span class="text-xs font-extrabold text-teal-300">🧮 IGCSE Scientific Calc</span>
        <div class="flex items-center gap-1.5">
          <button type="button" id="calc-insert-ans-btn" title="Insert result into answer box" class="rounded-lg bg-teal-500/20 px-2 py-0.5 text-[10px] font-bold text-teal-300 ring-1 ring-teal-400/30 hover:bg-teal-500/30">
            ↳ Use Ans
          </button>
          <button type="button" id="calc-close-btn" title="Minimize calculator (Esc)" class="rounded-lg bg-slate-800 px-2 py-0.5 text-xs font-bold text-slate-300 hover:bg-slate-700 hover:text-white">
            ✕
          </button>
        </div>
      </div>
      <!-- Display -->
      <div class="mb-2.5 rounded-xl bg-slate-900 px-3 py-2 text-right font-mono ring-1 ring-slate-800">
        <div id="sci-calc-expr" class="min-h-[1rem] truncate text-[11px] text-slate-400"></div>
        <div id="sci-calc-display" class="truncate text-lg font-extrabold text-white">0</div>
      </div>
      <!-- Scientific & Numeric Keys -->
      <div id="sci-calc-keys" class="grid grid-cols-5 gap-1.5 text-xs font-bold">
        <button type="button" data-calc="sin(" class="rounded-lg bg-slate-800/90 py-2 text-sky-300 hover:bg-slate-700">sin</button>
        <button type="button" data-calc="cos(" class="rounded-lg bg-slate-800/90 py-2 text-sky-300 hover:bg-slate-700">cos</button>
        <button type="button" data-calc="tan(" class="rounded-lg bg-slate-800/90 py-2 text-sky-300 hover:bg-slate-700">tan</button>
        <button type="button" data-calc="sqrt(" class="rounded-lg bg-slate-800/90 py-2 text-sky-300 hover:bg-slate-700">√</button>
        <button type="button" data-calc="DEL" class="rounded-lg bg-rose-950/80 py-2 text-rose-300 hover:bg-rose-900">DEL</button>

        <button type="button" data-calc="^2" class="rounded-lg bg-slate-800/90 py-2 text-sky-300 hover:bg-slate-700">x²</button>
        <button type="button" data-calc="^" class="rounded-lg bg-slate-800/90 py-2 text-sky-300 hover:bg-slate-700">xʸ</button>
        <button type="button" data-calc="(" class="rounded-lg bg-slate-800/90 py-2 text-slate-200 hover:bg-slate-700">(</button>
        <button type="button" data-calc=")" class="rounded-lg bg-slate-800/90 py-2 text-slate-200 hover:bg-slate-700">)</button>
        <button type="button" data-calc="AC" class="rounded-lg bg-rose-950/80 py-2 text-rose-300 hover:bg-rose-900">AC</button>

        <button type="button" data-calc="7" class="rounded-lg bg-slate-900 py-2 text-white ring-1 ring-slate-800 hover:bg-slate-800">7</button>
        <button type="button" data-calc="8" class="rounded-lg bg-slate-900 py-2 text-white ring-1 ring-slate-800 hover:bg-slate-800">8</button>
        <button type="button" data-calc="9" class="rounded-lg bg-slate-900 py-2 text-white ring-1 ring-slate-800 hover:bg-slate-800">9</button>
        <button type="button" data-calc="/" class="rounded-lg bg-slate-800 py-2 text-amber-300 hover:bg-slate-700">÷</button>
        <button type="button" data-calc="pi" class="rounded-lg bg-slate-800/90 py-2 text-sky-300 hover:bg-slate-700">π</button>

        <button type="button" data-calc="4" class="rounded-lg bg-slate-900 py-2 text-white ring-1 ring-slate-800 hover:bg-slate-800">4</button>
        <button type="button" data-calc="5" class="rounded-lg bg-slate-900 py-2 text-white ring-1 ring-slate-800 hover:bg-slate-800">5</button>
        <button type="button" data-calc="6" class="rounded-lg bg-slate-900 py-2 text-white ring-1 ring-slate-800 hover:bg-slate-800">6</button>
        <button type="button" data-calc="*" class="rounded-lg bg-slate-800 py-2 text-amber-300 hover:bg-slate-700">×</button>
        <button type="button" data-calc="Ans" class="rounded-lg bg-slate-800/90 py-2 text-teal-300 hover:bg-slate-700">Ans</button>

        <button type="button" data-calc="1" class="rounded-lg bg-slate-900 py-2 text-white ring-1 ring-slate-800 hover:bg-slate-800">1</button>
        <button type="button" data-calc="2" class="rounded-lg bg-slate-900 py-2 text-white ring-1 ring-slate-800 hover:bg-slate-800">2</button>
        <button type="button" data-calc="3" class="rounded-lg bg-slate-900 py-2 text-white ring-1 ring-slate-800 hover:bg-slate-800">3</button>
        <button type="button" data-calc="-" class="rounded-lg bg-slate-800 py-2 text-amber-300 hover:bg-slate-700">−</button>
        <button type="button" data-calc="=" class="row-span-2 rounded-lg bg-teal-600 py-2 text-sm font-black text-white hover:bg-teal-500">=</button>

        <button type="button" data-calc="0" class="col-span-2 rounded-lg bg-slate-900 py-2 text-white ring-1 ring-slate-800 hover:bg-slate-800">0</button>
        <button type="button" data-calc="." class="rounded-lg bg-slate-900 py-2 text-white ring-1 ring-slate-800 hover:bg-slate-800">.</button>
        <button type="button" data-calc="+" class="rounded-lg bg-slate-800 py-2 text-amber-300 hover:bg-slate-700">+</button>
      </div>
    </div>

    <!-- Minimized Toggle Pill -->
    <button
      type="button"
      id="toggle-calc-btn"
      aria-expanded="false"
      title="Toggle Scientific Calculator"
      class="flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-900/95 px-3.5 py-2 text-xs font-extrabold text-teal-300 shadow-xl backdrop-blur-md transition hover:border-teal-400 hover:bg-slate-800"
    >
      🧮 Calc
    </button>
  </div>

  <!-- ========================================================= -->
  <!-- IGCSE PRACTICE & SPRINT MODAL                             -->
  <!-- ========================================================= -->
  <div id="quest-modal" role="dialog" aria-modal="true" aria-labelledby="q-title" class="fixed inset-0 z-50 hidden items-center justify-center bg-slate-950/85 p-3 backdrop-blur-sm sm:p-6">
    <div id="quest-modal-card" class="glass-panel relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl shadow-2xl ring-1 ring-slate-700 transition-all duration-500">
      <!-- v2.8 Boss Raid Live Bar -->
      <div id="boss-live-bar" class="hidden border-b border-rose-500/40 bg-gradient-to-r from-rose-950/95 via-slate-950/95 to-purple-950/95 px-5 py-3.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2.5">
            <span id="boss-arena-pill" class="rounded-full bg-rose-500/25 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-rose-200 ring-1 ring-rose-400/40">BOSS RAID</span>
            <span id="boss-live-name" class="text-sm font-black text-white">Boss Name</span>
          </div>
          <div class="flex flex-wrap items-center gap-2.5 text-xs font-extrabold">
            <span id="boss-mistake-pill" class="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-black text-amber-200 ring-1 ring-amber-400/40">⚠️ 1 Mistake Left</span>
            <span id="boss-player-hearts" class="tracking-widest text-rose-400" title="Player Hearts (1 mistake allowed)">❤️❤️</span>
            <span id="boss-combo-pill" class="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-black text-amber-300 ring-1 ring-amber-400/40">1.0× XP</span>
          </div>
        </div>

        <!-- Hero vs Boss Face-Off Stage -->
        <div class="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-2xl border border-slate-800/90 bg-slate-950/75 px-3.5 py-2.5">
          <!-- Player Side -->
          <div id="boss-player-fighter" class="flex items-center gap-2.5 transition-transform duration-300">
            <div id="boss-player-avatar" class="h-16 w-12 shrink-0 overflow-hidden rounded-xl bg-slate-900 ring-1 ring-teal-400/40 [&>div>span]:hidden"></div>
            <div class="min-w-0">
              <div class="truncate text-xs font-extrabold text-teal-300" id="boss-player-label">You</div>
              <div class="text-[10px] text-slate-400" id="boss-player-sub">2/2 Hearts • 1 Mistake Max</div>
            </div>
          </div>

          <!-- VS Emblem -->
          <div class="flex flex-col items-center justify-center px-1">
            <span id="boss-vs-badge" class="rounded-full bg-gradient-to-r from-rose-500 to-amber-500 px-2.5 py-1 text-[11px] font-black tracking-wider text-slate-950 shadow-lg shadow-rose-500/25">VS</span>
            <span id="boss-q-counter" class="mt-1 text-[10px] font-bold text-slate-400">Q1 • 10 HP</span>
          </div>

          <!-- Boss Side -->
          <div id="boss-enemy-fighter" class="flex flex-row-reverse items-center gap-2.5 text-right transition-transform duration-300">
            <div id="boss-enemy-avatar" class="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-slate-900 ring-1 ring-rose-400/50 animate-boss-idle"></div>
            <div class="min-w-0">
              <div class="truncate text-xs font-black text-rose-300" id="boss-enemy-title">Boss</div>
              <div class="text-[10px] text-amber-300/90" id="boss-enemy-hp-sub">10 / 10 HP</div>
            </div>
          </div>
        </div>

        <!-- Boss 10 HP Bar -->
        <div class="mt-2.5 flex items-center gap-2.5">
          <span id="boss-hp-text" class="text-[11px] font-black text-rose-300 shrink-0">HP 10 / 10</span>
          <div class="relative h-3 flex-1 overflow-hidden rounded-full bg-slate-800 ring-1 ring-rose-500/30">
            <div id="boss-hp-bar" class="h-full rounded-full bg-gradient-to-r from-rose-600 via-red-500 to-amber-400 transition-all duration-300" style="width:100%"></div>
          </div>
          <span id="boss-crit-hint" class="text-[10px] font-bold text-amber-300 hidden sm:inline">3+ Streak = 2 CRIT DMG!</span>
        </div>
      </div>

      <!-- Sprint Live Bar -->
      <div id="sprint-live-bar" class="hidden flex flex-wrap items-center justify-between gap-2 border-b border-amber-500/30 bg-amber-500/15 px-5 py-2.5">
        <div class="flex items-center gap-2">
          <span class="rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-black text-slate-950">EXAM SPRINT</span>
          <span id="sprint-timer-display" class="font-mono text-sm font-black text-amber-300">05:00</span>
        </div>
        <div class="flex items-center gap-3 text-xs font-bold">
          <span id="sprint-score-display" class="text-emerald-300">Score: 0 / 0</span>
          <span id="sprint-streak-display" class="text-amber-300">🔥 0</span>
          <button onclick="endSprint()" class="rounded-lg bg-slate-900/90 px-2.5 py-1 text-[11px] font-bold text-slate-200 ring-1 ring-slate-700 hover:bg-slate-800">Finish</button>
        </div>
      </div>

      <!-- Modal Top -->
      <div class="flex items-start justify-between gap-3 border-b border-slate-800 bg-slate-900/90 px-5 py-4">
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <span id="q-domain-badge" class="rounded-full px-2.5 py-0.5 text-[11px] font-bold"></span>
            <span id="q-grade-pill" class="rounded-full px-2.5 py-0.5 text-[11px] font-extrabold"></span>
            <span id="q-tier-pill" class="rounded-full px-2 py-0.5 text-[10px] font-bold"></span>
            <span id="q-score-label" class="text-xs font-bold text-slate-300"></span>
            <span id="q-shield-label" class="hidden rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300 ring-1 ring-emerald-400/30">Shielded (28d)</span>
            <span id="q-combo-pill" class="rounded-full bg-sky-500/15 px-2 py-0.5 text-[10px] font-extrabold text-sky-300 ring-1 ring-sky-400/30">🔥 0 • 1.0× XP</span>
          </div>
          <h3 id="q-title" class="mt-1.5 text-base font-extrabold text-white sm:text-lg"></h3>
        </div>
        <button onclick="closeQuestModal()" class="rounded-xl bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-300 hover:bg-slate-700 hover:text-white">✕ Close</button>
      </div>

      <!-- Modal Content -->
      <div id="q-active-body" class="flex-1 space-y-4 overflow-y-auto p-5">
        <!-- 10/10 Objective Mastery Celebration Banner -->
        <div id="q-mastery-banner" class="hidden rounded-2xl border border-amber-400/60 bg-gradient-to-r from-amber-500/25 via-yellow-500/20 to-amber-500/25 px-4 py-3 text-amber-100 shadow-lg shadow-amber-500/15">
          <div class="flex items-center gap-3">
            <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-400/25 text-xl ring-1 ring-amber-300/50">🏆</span>
            <div>
              <div id="q-mastery-banner-title" class="text-xs font-black uppercase tracking-wider text-amber-300">10/10 Objective Mastered!</div>
              <div id="q-mastery-banner-sub" class="text-xs text-amber-100/90">You hit 10 questions on this learning objective! +100 XP Mastery Bonus unlocked.</div>
            </div>
          </div>
        </div>

        <div id="q-syllabus-note" class="rounded-xl bg-slate-900/85 px-3.5 py-2 text-xs text-slate-300 ring-1 ring-slate-800"></div>

        <!-- Optional SVG Diagram -->
        <div id="q-visual-wrapper" class="rounded-2xl bg-slate-900/90 p-3 ring-1 ring-slate-800">
          <div id="q-visual" class="hidden flex justify-center"></div>
        </div>

        <!-- Question Prompt -->
        <div id="q-prompt" class="math-expr text-base font-bold leading-relaxed text-white sm:text-lg"></div>

        <!-- Multiple Choice Area -->
        <div id="q-mc-area" class="grid grid-cols-1 gap-2.5 sm:grid-cols-2"></div>

        <!-- Free-Response Area with Collapsible Math Keypad -->
        <div id="q-input-area" class="hidden space-y-2">
          <div class="input-action-row flex flex-col gap-2 sm:flex-row sm:items-stretch">
            <div class="flex flex-1 gap-2">
              <input
                type="text"
                id="q-free-input"
                autocomplete="off"
                onkeydown="if (event.key === 'Enter') { event.stopPropagation(); submitFreeResponse(); }"
                placeholder="Enter answer (e.g., 3/4, 0.75, 12pi, -4)..."
                class="input-field flex-1 rounded-2xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm font-semibold text-white placeholder-slate-400 focus:border-teal-500 focus:outline-none"
              />
              <button
                type="button"
                id="toggle-keypad-btn"
                title="Toggle Math Keys"
                aria-expanded="false"
                class="btn-ghost-sm rounded-2xl border border-slate-700 bg-slate-800/90 px-3 py-3 text-xs font-bold text-slate-300 transition hover:border-teal-400 hover:text-teal-300"
              >
                ⌨️ Keys
              </button>
            </div>
            <button onclick="submitFreeResponse()" id="q-check-btn" class="rounded-2xl bg-teal-600 px-5 py-3 text-xs font-extrabold text-white transition hover:bg-teal-500">
              Check Answer
            </button>
          </div>

          <!-- Collapsible Math Keypad Drawer -->
          <div id="math-keypad-drawer" class="math-keypad hidden flex flex-wrap gap-1.5 rounded-2xl border border-slate-800 bg-slate-900/95 p-2" role="group" aria-label="Math symbols">
            <button type="button" data-insert="-" class="min-h-[2.25rem] flex-1 basis-9 rounded-xl border border-slate-700 bg-slate-800 text-sm font-bold text-white hover:border-teal-400 active:scale-95">−</button>
            <button type="button" data-insert="/" class="min-h-[2.25rem] flex-1 basis-9 rounded-xl border border-slate-700 bg-slate-800 text-sm font-bold text-white hover:border-teal-400 active:scale-95">/</button>
            <button type="button" data-insert="." class="min-h-[2.25rem] flex-1 basis-9 rounded-xl border border-slate-700 bg-slate-800 text-sm font-bold text-white hover:border-teal-400 active:scale-95">.</button>
            <button type="button" data-insert="pi" class="min-h-[2.25rem] flex-1 basis-9 rounded-xl border border-slate-700 bg-slate-800 text-sm font-bold text-sky-300 hover:border-teal-400 active:scale-95">π</button>
            <button type="button" data-insert="^" class="min-h-[2.25rem] flex-1 basis-9 rounded-xl border border-slate-700 bg-slate-800 text-sm font-bold text-sky-300 hover:border-teal-400 active:scale-95">^</button>
            <button type="button" data-insert="(" class="min-h-[2.25rem] flex-1 basis-9 rounded-xl border border-slate-700 bg-slate-800 text-sm font-bold text-white hover:border-teal-400 active:scale-95">(</button>
            <button type="button" data-insert=")" class="min-h-[2.25rem] flex-1 basis-9 rounded-xl border border-slate-700 bg-slate-800 text-sm font-bold text-white hover:border-teal-400 active:scale-95">)</button>
            <button type="button" data-action="backspace" aria-label="Backspace" class="min-h-[2.25rem] flex-1 basis-10 rounded-xl border border-slate-700 bg-slate-800 text-sm font-bold text-amber-300 hover:border-amber-400 active:scale-95">⌫</button>
            <button type="button" data-action="close" class="keypad-close-btn min-h-[2.25rem] basis-9 rounded-xl border border-slate-700 bg-slate-900 text-xs font-bold text-slate-400 hover:text-white" title="Hide keypad">✕</button>
          </div>

          <p id="q-format-hint" class="text-[11px] text-slate-400"></p>
        </div>

        <!-- Hint & Feedback -->
        <div class="flex flex-wrap items-center gap-2 pt-1">
          <button id="q-hint-btn" onclick="toggleHintBox()" class="rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-bold text-amber-300 ring-1 ring-amber-500/30 transition hover:bg-slate-700">
            💡 Hint Step 1/2 (H)
          </button>
          <button onclick="nextQuestQuestion()" class="rounded-xl bg-slate-800/80 px-3.5 py-2 text-xs font-bold text-slate-300 ring-1 ring-slate-700 transition hover:bg-slate-700 hover:text-white">
            ↻ Skip / New Question
          </button>
        </div>
        <div id="q-hint-box" class="hidden rounded-2xl bg-amber-500/10 p-3.5 text-xs leading-relaxed text-amber-200 ring-1 ring-amber-400/30"></div>
        <div id="q-feedback-box" class="hidden rounded-2xl p-4 text-xs leading-relaxed sm:text-sm"></div>
      </div>

      <!-- v2.8 Boss Battle Result Screen -->
      <div id="boss-summary-body" class="hidden flex-1 space-y-4 overflow-y-auto p-6 text-center">
        <div id="boss-sum-icon" class="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/20 text-4xl ring-1 ring-amber-400/40">👑</div>
        <div>
          <h4 id="boss-sum-title" class="text-xl font-black text-white">Boss Defeated!</h4>
          <p id="boss-sum-sub" class="mt-1 text-xs text-slate-300"></p>
        </div>
        <div id="boss-sum-rewards" class="mx-auto max-w-md rounded-2xl bg-slate-900/90 p-4 text-left text-xs text-slate-200 ring-1 ring-slate-800 space-y-1.5"></div>
        <div class="flex flex-wrap justify-center gap-2 pt-2">
          <button onclick="retryCurrentBoss()" id="boss-retry-btn" class="rounded-xl bg-rose-500 px-4 py-2.5 text-xs font-extrabold text-white hover:brightness-110">⚔️ Rematch Boss</button>
          <button onclick="closeQuestModal()" class="rounded-xl bg-slate-800 px-4 py-2.5 text-xs font-bold text-slate-200 ring-1 ring-slate-700 hover:bg-slate-700">Return to Quests</button>
        </div>
      </div>

      <!-- Sprint Summary Screen -->
      <div id="sprint-summary-body" class="hidden flex-1 space-y-4 overflow-y-auto p-6 text-center">
        <div class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/20 text-3xl ring-1 ring-amber-400/40">🏆</div>
        <div>
          <h4 class="text-xl font-black text-white">Exam Sprint Complete!</h4>
          <p id="sprint-summary-sub" class="mt-1 text-xs text-slate-400"></p>
        </div>
        <div class="grid grid-cols-3 gap-3">
          <div class="rounded-2xl bg-slate-900/90 p-3 ring-1 ring-slate-800">
            <div class="text-[11px] font-bold text-slate-400">Score</div>
            <div id="sum-score" class="mt-1 text-lg font-black text-emerald-300">0/0</div>
          </div>
          <div class="rounded-2xl bg-slate-900/90 p-3 ring-1 ring-slate-800">
            <div class="text-[11px] font-bold text-slate-400">Accuracy</div>
            <div id="sum-acc" class="mt-1 text-lg font-black text-sky-300">0%</div>
          </div>
          <div class="rounded-2xl bg-slate-900/90 p-3 ring-1 ring-slate-800">
            <div class="text-[11px] font-bold text-slate-400">Best Streak</div>
            <div id="sum-streak" class="mt-1 text-lg font-black text-amber-300">0</div>
          </div>
        </div>
        <div class="flex flex-wrap justify-center gap-2 pt-2">
          <button onclick="openSprintSetup()" class="rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-extrabold text-slate-950 hover:brightness-110">Run Another Sprint</button>
          <button onclick="closeQuestModal(); openMistakeModal();" class="rounded-xl bg-rose-500/20 px-4 py-2.5 text-xs font-bold text-rose-300 ring-1 ring-rose-400/35 hover:bg-rose-500/30">Review Mistakes</button>
          <button onclick="closeQuestModal()" class="rounded-xl bg-slate-800 px-4 py-2.5 text-xs font-bold text-slate-200 hover:bg-slate-700">Back to Dashboard</button>
        </div>
      </div>

      <!-- Modal Footer -->
      <div id="q-modal-footer" class="flex items-center justify-between gap-3 border-t border-slate-800 bg-slate-900/90 px-5 py-3.5">
        <span class="text-[11px] text-slate-400">Shortcuts: <strong class="text-slate-300">1–4</strong> MC • <strong class="text-slate-300">H</strong> Hint • <strong class="text-slate-300">Enter</strong> Next</span>
        <button onclick="nextQuestQuestion()" id="q-next-btn" class="hidden rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 px-4 py-2 text-xs font-extrabold text-white shadow-lg shadow-teal-500/20 transition hover:brightness-110">
          Next Question →
        </button>
      </div>
    </div>
  </div>

  <!-- ========================================================= -->
  <!-- EXAM SPRINT SETUP MODAL                                   -->
  <!-- ========================================================= -->
  <div id="sprint-setup-modal" role="dialog" aria-modal="true" aria-labelledby="sprint-setup-title" class="fixed inset-0 z-50 hidden items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm">
    <div class="glass-panel w-full max-w-md rounded-3xl p-6 shadow-2xl ring-1 ring-slate-700 space-y-4">
      <div class="flex items-center justify-between">
        <h3 id="sprint-setup-title" class="text-lg font-extrabold text-white">⏱ Start IGCSE Exam Sprint</h3>
        <button onclick="closeSprintSetup()" class="rounded-xl bg-slate-800 px-2.5 py-1 text-xs font-bold text-slate-300 hover:bg-slate-700">✕</button>
      </div>
      <p id="sprint-pool-info" class="text-xs leading-relaxed text-slate-300"></p>
      <div class="grid grid-cols-3 gap-2.5">
        <button onclick="startSprint(180)" class="rounded-2xl bg-slate-900 p-3 text-center ring-1 ring-slate-700 transition hover:border-amber-400 hover:bg-amber-500/15">
          <div class="text-base font-black text-amber-300">3 min</div>
          <div class="text-[10px] text-slate-400">Warm-Up</div>
        </button>
        <button onclick="startSprint(300)" class="rounded-2xl bg-amber-500/15 p-3 text-center ring-1 ring-amber-400/50 transition hover:bg-amber-500/25">
          <div class="text-base font-black text-amber-300">5 min</div>
          <div class="text-[10px] text-amber-200">Standard</div>
        </button>
        <button onclick="startSprint(600)" class="rounded-2xl bg-slate-900 p-3 text-center ring-1 ring-slate-700 transition hover:border-amber-400 hover:bg-amber-500/15">
          <div class="text-base font-black text-amber-300">10 min</div>
          <div class="text-[10px] text-slate-400">Mock Drill</div>
        </button>
      </div>
    </div>
  </div>

  <!-- ========================================================= -->
  <!-- MISTAKE REVIEW MODAL                                      -->
  <!-- ========================================================= -->
  <div id="mistake-modal" role="dialog" aria-modal="true" aria-labelledby="mistake-modal-title" class="fixed inset-0 z-50 hidden items-center justify-center bg-slate-950/85 p-3 backdrop-blur-sm sm:p-6">
    <div class="glass-panel flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl shadow-2xl ring-1 ring-slate-700">
      <div class="flex items-center justify-between gap-3 border-b border-slate-800 bg-slate-900/90 px-5 py-4">
        <div>
          <h3 id="mistake-modal-title" class="text-base font-extrabold text-white sm:text-lg">Mistake Review Log (Tricky Topics)</h3>
          <p class="text-xs text-slate-400">Review missed IGCSE questions and practise a fresh randomised version.</p>
        </div>
        <div class="flex items-center gap-2">
          <button onclick="clearAllMistakes()" class="rounded-xl bg-rose-950/80 px-3 py-1.5 text-xs font-bold text-rose-300 ring-1 ring-rose-500/30 hover:bg-rose-900/80">Clear All</button>
          <button onclick="closeMistakeModal()" class="rounded-xl bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-300 hover:bg-slate-700">✕ Close</button>
        </div>
      </div>
      <div id="mistake-list" class="flex-1 space-y-3 overflow-y-auto p-5"></div>
    </div>
  </div>

  <!-- ========================================================= -->
  <!-- CROSS-DEVICE SAVE CODE MODAL (EXPORT / IMPORT)            -->
  <!-- ========================================================= -->
  <div id="save-code-modal" role="dialog" aria-modal="true" aria-labelledby="save-modal-title" class="fixed inset-0 z-50 hidden items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm">
    <div class="glass-panel w-full max-w-md rounded-3xl p-6 shadow-2xl ring-1 ring-slate-700 space-y-4">
      <div class="flex items-center justify-between">
        <h3 id="save-modal-title" class="text-lg font-extrabold text-white">Transfer Progress</h3>
        <button type="button" onclick="document.getElementById('save-code-modal').classList.add('hidden')" class="rounded-xl bg-slate-800 px-2.5 py-1 text-xs font-bold text-slate-300 hover:bg-slate-700">✕</button>
      </div>
      <p id="save-modal-desc" class="text-xs leading-relaxed text-slate-300"></p>
      <textarea
        id="save-code-textarea"
        rows="5"
        placeholder="Paste your save code here..."
        class="w-full rounded-2xl border border-slate-700 bg-slate-900 p-3 font-mono text-xs text-slate-200 placeholder-slate-500 focus:border-teal-500 focus:outline-none"
      ></textarea>
      <div id="save-modal-feedback" class="text-xs font-bold"></div>
      <div class="flex justify-end gap-2">
        <button type="button" onclick="document.getElementById('save-code-modal').classList.add('hidden')" class="rounded-xl bg-slate-800 px-4 py-2 text-xs font-bold text-slate-300 hover:bg-slate-700">Cancel</button>
        <button type="button" id="save-modal-action-btn" class="rounded-xl bg-teal-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-teal-500">Copy Code</button>
      </div>
    </div>
  </div>

  <!-- Toast Banner -->
  <div id="toast-banner" class="pointer-events-none fixed bottom-16 right-5 z-50 hidden rounded-2xl bg-slate-900 px-4 py-3 text-xs font-bold text-white shadow-2xl ring-1 ring-teal-500/40"></div>

  <!-- v2.8 Interactive SVG Diagram Inspector Lightbox -->
  <div id="svg-zoom-modal" role="dialog" aria-modal="true" aria-labelledby="svg-zoom-title" onclick="if(event.target===this) closeSvgInspector()" class="fixed inset-0 z-[60] hidden items-center justify-center bg-slate-950/90 p-4 backdrop-blur-md">
    <div class="glass-panel flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl shadow-2xl ring-1 ring-teal-500/40">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/95 px-5 py-3">
        <div class="flex items-center gap-2">
          <span class="rounded-full bg-teal-500/20 px-2.5 py-0.5 text-[11px] font-extrabold text-teal-300 ring-1 ring-teal-400/40">🔍 Diagram Inspector</span>
          <span id="svg-zoom-title" class="text-xs font-bold text-slate-300">Geometry &amp; Graph View</span>
        </div>
        <div class="flex items-center gap-1.5">
          <button onclick="setSvgZoomScale(1)" class="rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-bold text-slate-300 hover:bg-slate-700">1.0×</button>
          <button onclick="setSvgZoomScale(1.35)" class="rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-bold text-teal-300 hover:bg-slate-700">1.35×</button>
          <button onclick="setSvgZoomScale(1.7)" class="rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-bold text-amber-300 hover:bg-slate-700">1.7×</button>
          <button onclick="closeSvgInspector()" class="ml-2 rounded-xl bg-slate-800 px-3 py-1 text-xs font-bold text-slate-300 hover:bg-slate-700 hover:text-white">✕ Close</button>
        </div>
      </div>
      <div class="flex-1 overflow-auto bg-slate-950/80 p-6 flex items-center justify-center">
        <div id="svg-zoom-stage" class="transition-transform duration-200 origin-center"></div>
      </div>
      <div id="svg-zoom-callout" class="border-t border-slate-800 bg-amber-500/10 px-5 py-3 text-xs leading-relaxed text-amber-200"></div>
    </div>
  </div>

  <script src="questions.js"></script>
  <script src="app.js"></script>
</body>
</html>
```[cite: 20]