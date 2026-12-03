// =========================================================================
// 1. SAFE HELPERS & MATH UTILITIES
// =========================================================================
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

function gcd(a, b) {
  a = Math.abs(Math.round(a));
  b = Math.abs(Math.round(b));
  while (b) {
    [a, b] = [b, a % b];
  }
  return a || 1;
}

const lcm = (a, b) => Math.abs(a * b) / gcd(a, b);
const roundTo = (n, dp) => Number(n.toFixed(dp));

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function makeMC(correct, distractors) {
  const cStr = String(correct);
  const unique = [cStr];
  for (const d of distractors) {
    const dStr = String(d);
    if (!unique.includes(dStr)) unique.push(dStr);
    if (unique.length === 4) break;
  }
  let fallback = 1;
  while (unique.length < 4) {
    const cand = `${cStr} (${fallback++})`;
    if (!unique.includes(cand)) unique.push(cand);
  }
  const options = shuffle(unique);
  return { options, answerIndex: options.indexOf(cStr) };
}

function fmtSign(n) {
  return n >= 0 ? `+ ${n}` : `- ${Math.abs(n)}`;
}

function showToast(msg) {
  try {
    const el = document.getElementById('toast-banner');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(window._y10ToastTimer);
    window._y10ToastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
  } catch (e) {}
}

function normalizeTextAnswer(val) {
  return String(val || '')
    .trim()
    .toLowerCase()
    .replace(/^[a-z]\s*=\s*/, '')
    .replace(/−|–|—/g, '-')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/π/g, 'pi')
    .replace(/sqrt\s*\(([^)]+)\)/g, '√($1)')
    .replace(/sqrt\s*([0-9]+(?:\.[0-9]+)?)/g, '√$1')
    .replace(/°/g, '')
    .replace(/£|\$/g, '')
    .replace(/cm²|cm³|cm|m\/s|m/g, '')
    .replace(/%/g, '')
    .replace(/\s+/g, '');
}

const normalizeMathStr = normalizeTextAnswer;

function evalSurdToken(token) {
  const t = token.replace(/\*/g, '');
  const m = t.match(/^([+-]?\d*\.?\d*)√\(?([+-]?\d*\.?\d+)\)?$/);
  if (!m) return NaN;
  const coeff = m[1] === '' || m[1] === '+' ? 1 : (m[1] === '-' ? -1 : Number(m[1]));
  const radicand = Number(m[2]);
  if (!Number.isFinite(coeff) || !Number.isFinite(radicand) || radicand < 0) return NaN;
  return coeff * Math.sqrt(radicand);
}

function parseNumericValue(str) {
  const cleaned = normalizeTextAnswer(str).replace(/,/g, '');
  if (!cleaned) return NaN;
  if (cleaned.includes('√')) {
    const surdVal = evalSurdToken(cleaned);
    if (Number.isFinite(surdVal)) return surdVal;
  }
  const mixedMatch = cleaned.match(/^(-?\d+)[+\s]?(\d+)\/(\d+)$/);
  if (mixedMatch) {
    const whole = Number(mixedMatch[1]);
    const num = Number(mixedMatch[2]);
    const den = Number(mixedMatch[3]);
    if (!den) return NaN;
    return whole >= 0 ? whole + num / den : whole - num / den;
  }
  const fracMatch = cleaned.match(/^(-?\d+)\/(-?\d+)$/);
  if (fracMatch) {
    const num = Number(fracMatch[1]);
    const den = Number(fracMatch[2]);
    return den ? num / den : NaN;
  }
  const piExpr = cleaned.replace(/\*/g, '');
  if (piExpr === 'pi') return Math.PI;
  const piMult = piExpr.match(/^(-?\d*\.?\d*)pi$/);
  if (piMult) {
    const coeff = piMult[1] === '' || piMult[1] === '+' ? 1 : (piMult[1] === '-' ? -1 : Number(piMult[1]));
    return coeff * Math.PI;
  }
  const piDiv = piExpr.match(/^(-?\d*\.?\d*)pi\/(-?\d*\.?\d*)$/);
  if (piDiv) {
    const num = (piDiv[1] === '' ? 1 : Number(piDiv[1])) * Math.PI;
    const den = Number(piDiv[2]);
    return den ? num / den : NaN;
  }
  const sciMatch = cleaned.match(/^(-?\d*\.?\d+)(?:e|x10\^|\*10\^)(-?\d+)$/);
  if (sciMatch) {
    return Number(sciMatch[1]) * Math.pow(10, Number(sciMatch[2]));
  }
  const direct = Number(cleaned);
  return Number.isFinite(direct) ? direct : NaN;
}

/**
 * Checks strict decimal-place or significant-figure formatting.
 * Also supports legacy 2-arg call: checkStrictRounding(questionObj, userInput)
 */
function checkStrictRounding(userRaw, expected, strictDp, strictSf) {
  if (userRaw && typeof userRaw === 'object' && !Array.isArray(userRaw)) {
    const q = userRaw;
    const inp = expected;
    if (!q.exact && typeof q.strictDp !== 'number' && typeof q.strictSf !== 'number') return null;
    const expPrimary = Array.isArray(q.expected) ? q.expected[0] : q.expected;
    if (typeof q.strictDp === 'number' || typeof q.strictSf === 'number') {
      return checkStrictRounding(inp, expPrimary, q.strictDp, q.strictSf);
    }
    const clean = String(inp).trim().replace(/\s+/g, '');
    const expectedList = Array.isArray(q.expected) ? q.expected : [q.expected];
    return expectedList.some(exp => clean === String(exp).trim());
  }

  const expPrimary = Array.isArray(expected) ? expected[0] : expected;
  const uClean = String(userRaw).trim().replace(/,/g, '').replace(/[°£$%]/g, '');
  const eClean = String(expPrimary).trim().replace(/,/g, '').replace(/[°£$%]/g, '');
  const uVal = Number(uClean);
  const eVal = Number(eClean);

  if (!uClean || Number.isNaN(uVal) || Number.isNaN(eVal)) return false;
  if (Math.abs(uVal - eVal) > 1e-6) return false;

  if (typeof strictDp === 'number') {
    const parts = uClean.replace(/^-/, '').split('.');
    const decimals = parts[1] ? parts[1].length : 0;
    return decimals === strictDp;
  }

  if (typeof strictSf === 'number') {
    // Strip sign, decimal point, and leading zeros to count significant digits
    const sigStr = uClean.replace(/^-/, '').replace('.', '').replace(/^0+/, '');
    return sigStr.length === strictSf;
  }

  return true;
}

function checkEquivalentAnswer(userInput, expected, kind = 'auto', tol = 0.05, exact = false) {
  if (typeof kind === 'number') {
    tol = kind;
    kind = 'auto';
  }
  const effectiveTol = typeof tol === 'number' ? tol : 0.05;

  if (exact || (typeof currentQuestion !== 'undefined' && currentQuestion && currentQuestion.exact)) {
    const clean = String(userInput).trim().replace(/\s+/g, '');
    const expectedList = Array.isArray(expected) ? expected : [expected];
    return expectedList.some(exp => clean === String(exp).trim());
  }
  const uNorm = normalizeTextAnswer(userInput);
  const expectedList = Array.isArray(expected) ? expected : [expected];
  for (const exp of expectedList) {
    const eNorm = normalizeTextAnswer(exp);
    if (uNorm === eNorm) return true;
    if (kind !== 'text') {
      const uNum = parseNumericValue(userInput);
      const eNum = parseNumericValue(exp);
      if (Number.isFinite(uNum) && Number.isFinite(eNum) && Math.abs(uNum - eNum) <= effectiveTol) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Evaluates a student's free-text answer with IGCSE mark-scheme awareness.
 * Returns: { status: 'correct' | 'near_miss' | 'wrong', reason?: string }
 */
function evaluateStudentAnswer(userRaw, expected, qObj = {}) {
  const primaryExpected = Array.isArray(expected) ? expected[0] : expected;
  const uNorm = normalizeMathStr(userRaw);
  const eNorm = normalizeMathStr(primaryExpected);

  if (!uNorm) {
    return { status: 'near_miss', reason: 'Enter an answer before submitting.' };
  }

  // 1. Strict simplified fraction check (e.g. num-g3-frac, dat-g5-cond)
  if (qObj.strictFraction && eNorm.includes('/')) {
    if (uNorm === eNorm) return { status: 'correct' };

    const fracMatch = uNorm.match(/^(-?\d+)\/(-?\d+)$/);
    if (fracMatch) {
      const num = parseInt(fracMatch[1], 10);
      const den = parseInt(fracMatch[2], 10);
      if (den === 0) return { status: 'wrong' };

      // Normalize negative sign position (e.g. 1/-2 -> -1/2)
      const normSignNum = den < 0 ? -num : num;
      const normSignDen = Math.abs(den);
      const divisor = gcd(normSignNum, normSignDen);
      const reduced = `${normSignNum / divisor}/${normSignDen / divisor}`;

      if (reduced === eNorm) {
        if (divisor > 1) {
          return {
            status: 'near_miss',
            reason: 'Right value, but simplify the fraction completely!'
          };
        }
        return { status: 'correct' };
      }
    } else {
      // Student typed a decimal (e.g. 0.5) when a fraction (1/2) was required
      const uVal = parseNumericValue(uNorm);
      const eVal = parseNumericValue(eNorm);
      if (!Number.isNaN(uVal) && !Number.isNaN(eVal) && Math.abs(uVal - eVal) < 1e-4) {
        return {
          status: 'near_miss',
          reason: `Write your answer as a simplified fraction (e.g. ${primaryExpected}), not a decimal.`
        };
      }
    }
    return { status: 'wrong' };
  }

  // 2. Strict rounding check (1 d.p., 2 d.p., 3 s.f.)
  if (typeof qObj.strictDp === 'number' || typeof qObj.strictSf === 'number') {
    if (checkStrictRounding(userRaw, primaryExpected, qObj.strictDp, qObj.strictSf)) {
      return { status: 'correct' };
    }
    const uVal = parseNumericValue(uNorm);
    const eVal = parseNumericValue(eNorm);
    if (!Number.isNaN(uVal) && !Number.isNaN(eVal) && Math.abs(uVal - eVal) < 0.05) {
      const targetFmt = typeof qObj.strictSf === 'number'
        ? `${qObj.strictSf} s.f.`
        : `${qObj.strictDp} d.p.`;
      return {
        status: 'near_miss',
        reason: `Almost! Check your rounding to ${targetFmt}.`
      };
    }
    return { status: 'wrong' };
  }

  // 3. Standard numeric & algebraic equivalence
  const tol = typeof qObj.tolerance === 'number' ? qObj.tolerance : qObj.tol;
  if (checkEquivalentAnswer(userRaw, expected, 'auto', tol)) {
    return { status: 'correct' };
  }

  return { status: 'wrong' };
}

// =========================================================================
// 2. INLINE SVG EXAM DIAGRAMS (EDEXCEL IGCSE STYLE)
// =========================================================================

function svgDynamicSector(r, deg) {
  const clamped = Math.max(20, Math.min(340, deg));
  const cx = 130, cy = 74, rad = 46;
  const startX = cx + rad;
  const startY = cy;
  const angRad = (-clamped * Math.PI) / 180;
  const endX = cx + rad * Math.cos(angRad);
  const endY = cy + rad * Math.sin(angRad);
  const largeArc = clamped > 180 ? 1 : 0;
  const midRad = (-clamped / 2 * Math.PI) / 180;
  const lx = cx + 22 * Math.cos(midRad);
  const ly = cy + 22 * Math.sin(midRad);
  return `<svg viewBox="0 0 260 150" class="w-full max-w-xs">
    <circle cx="${cx}" cy="${cy}" r="${rad}" fill="none" stroke="#334155" stroke-width="1.4" stroke-dasharray="3 3"/>
    <path d="M ${cx},${cy} L ${startX.toFixed(1)},${startY.toFixed(1)} A ${rad},${rad} 0 ${largeArc},0 ${endX.toFixed(1)},${endY.toFixed(1)} Z" fill="#0d9488" fill-opacity="0.38" stroke="#2dd4bf" stroke-width="2.4"/>
    <circle cx="${cx}" cy="${cy}" r="3" fill="#fbbf24"/>
    <text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" fill="#fde68a" font-size="11" font-weight="800" text-anchor="middle">${deg}°</text>
    <text x="${cx}" y="138" fill="#e2e8f0" font-size="11" font-weight="700" text-anchor="middle">Sector • r = ${r} cm • θ = ${deg}°</text>
  </svg>`;
}

function svgCalcTriangle(aLabel, bLabel, angleDeg) {
  const isObtuse = angleDeg > 90;
  const pts = isObtuse ? "72,116 226,116 52,32" : "52,116 226,116 112,30";
  const angTextX = isObtuse ? "92" : "80";
  return `<svg viewBox="0 0 280 148" class="w-full max-w-xs">
    <polygon points="${pts}" fill="#4f46e5" fill-opacity="0.28" stroke="#818cf8" stroke-width="2.4"/>
    <path d="M 94,116 A 24,24 0 0,0 84,95" fill="none" stroke="#fbbf24" stroke-width="2"/>
    <text x="${angTextX}" y="108" fill="#fde68a" font-size="11" font-weight="800">${angleDeg}°</text>
    <text x="145" y="134" fill="#f8fafc" font-size="12" font-weight="700" text-anchor="middle">${bLabel}</text>
    <text x="66" y="72" fill="#5eead4" font-size="12" font-weight="700" text-anchor="end">${aLabel}</text>
  </svg>`;
}

function svgRightTriangle(adjLabel, oppLabel, hypLabel, angleLabel = '') {
  return `<svg viewBox="0 0 280 145" class="w-full max-w-xs">
    <polygon points="45,115 225,115 225,28" fill="#0f766e" fill-opacity="0.35" stroke="#2dd4bf" stroke-width="2.4"/>
    <rect x="213" y="103" width="12" height="12" fill="none" stroke="#fbbf24" stroke-width="1.6"/>
    <text x="135" y="133" fill="#f8fafc" font-size="12" font-weight="700" text-anchor="middle">${adjLabel}</text>
    <text x="234" y="75" fill="#f8fafc" font-size="12" font-weight="700" text-anchor="start">${oppLabel}</text>
    <text x="122" y="64" fill="#fde68a" font-size="12" font-weight="700" text-anchor="end">${hypLabel}</text>
    ${angleLabel ? `<text x="76" y="108" fill="#38bdf8" font-size="11" font-weight="700">${angleLabel}</text>` : ''}
  </svg>`;
}

function svgNonRightTriangle(aLabel, bLabel, angleDeg) {
  return `<svg viewBox="0 0 280 145" class="w-full max-w-xs">
    <polygon points="48,116 232,116 112,28" fill="#4f46e5" fill-opacity="0.28" stroke="#818cf8" stroke-width="2.4"/>
    <path d="M 74,116 A 26,26 0 0,0 64,94" fill="none" stroke="#fbbf24" stroke-width="2"/>
    <text x="82" y="108" fill="#fde68a" font-size="11" font-weight="800">${angleDeg}°</text>
    <text x="140" y="134" fill="#f8fafc" font-size="12" font-weight="700" text-anchor="middle">${bLabel}</text>
    <text x="70" y="66" fill="#5eead4" font-size="12" font-weight="700" text-anchor="end">${aLabel}</text>
  </svg>`;
}

function svgSector(r, deg) {
  if (deg === 90) {
    return `<svg viewBox="0 0 260 145" class="w-full max-w-xs">
      <path d="M 90,115 L 90,35 A 80,80 0 0,1 170,115 Z" fill="#0d9488" fill-opacity="0.35" stroke="#2dd4bf" stroke-width="2.4"/>
      <rect x="90" y="101" width="14" height="14" fill="none" stroke="#fbbf24" stroke-width="1.8"/>
      <text x="114" y="102" fill="#fde68a" font-size="11" font-weight="800">90°</text>
      <text x="130" y="132" fill="#f8fafc" font-size="11" font-weight="700" text-anchor="middle">r = ${r} cm</text>
    </svg>`;
  }
  return `<svg viewBox="0 0 260 145" class="w-full max-w-xs">
    <path d="M 55,105 A 75,75 0 0,1 205,105 Z" fill="#0d9488" fill-opacity="0.35" stroke="#2dd4bf" stroke-width="2.4"/>
    <circle cx="130" cy="105" r="3" fill="#fbbf24"/>
    <text x="130" y="92" fill="#fde68a" font-size="11" font-weight="800" text-anchor="middle">180°</text>
    <text x="168" y="124" fill="#f8fafc" font-size="11" font-weight="700" text-anchor="middle">r = ${r} cm</text>
  </svg>`;
}

function svgSimilarShapes(k, smallLabel, largeLabel) {
  return `<svg viewBox="0 0 280 130" class="w-full max-w-xs">
    <rect x="28" y="56" width="52" height="38" rx="4" fill="#0d9488" fill-opacity="0.35" stroke="#2dd4bf" stroke-width="2.2"/>
    <text x="54" y="79" fill="#f8fafc" font-size="10" font-weight="800" text-anchor="middle">${smallLabel}</text>
    <text x="54" y="110" fill="#94a3b8" font-size="10" font-weight="700" text-anchor="middle">Smaller</text>
    <line x1="94" y1="75" x2="144" y2="75" stroke="#fbbf24" stroke-width="2"/>
    <polygon points="144,75 136,70 136,80" fill="#fbbf24"/>
    <text x="119" y="64" fill="#fde68a" font-size="11" font-weight="800" text-anchor="middle">SF = ×${k}</text>
    <rect x="160" y="28" width="92" height="66" rx="6" fill="#6366f1" fill-opacity="0.35" stroke="#818cf8" stroke-width="2.2"/>
    <text x="206" y="65" fill="#f8fafc" font-size="11" font-weight="800" text-anchor="middle">${largeLabel}</text>
    <text x="206" y="110" fill="#94a3b8" font-size="10" font-weight="700" text-anchor="middle">Larger</text>
  </svg>`;
}

function svgSphere(r) {
  return `<svg viewBox="0 0 260 140" class="w-full max-w-xs">
    <circle cx="130" cy="66" r="46" fill="#0f766e" fill-opacity="0.35" stroke="#2dd4bf" stroke-width="2.2"/>
    <ellipse cx="130" cy="66" rx="46" ry="13" fill="none" stroke="#5eead4" stroke-width="1.5" stroke-dasharray="4 3"/>
    <circle cx="130" cy="66" r="3" fill="#fbbf24"/>
    <line x1="130" y1="66" x2="176" y2="66" stroke="#fbbf24" stroke-width="2"/>
    <text x="153" y="58" fill="#fde68a" font-size="11" font-weight="800" text-anchor="middle">r = ${r}</text>
    <text x="130" y="130" fill="#e2e8f0" font-size="11" font-weight="700" text-anchor="middle">Sphere • r = ${r} cm</text>
  </svg>`;
}

function svgIntersectingChords(a, b, c, dLabel) {
  return `<svg viewBox="0 0 260 150" class="w-full max-w-xs">
    <circle cx="130" cy="75" r="56" fill="#1e1b4b" fill-opacity="0.35" stroke="#818cf8" stroke-width="2.2"/>
    <line x1="76" y1="62" x2="184" y2="88" stroke="#2dd4bf" stroke-width="2.2"/>
    <line x1="100" y1="122" x2="156" y2="25" stroke="#fbbf24" stroke-width="2.2"/>
    <circle cx="128" cy="74" r="3.2" fill="#f8fafc"/>
    <text x="98" y="62" fill="#5eead4" font-size="11" font-weight="800">${a}</text>
    <text x="156" y="76" fill="#5eead4" font-size="11" font-weight="800">${b}</text>
    <text x="142" y="48" fill="#fde68a" font-size="11" font-weight="800">${c}</text>
    <text x="104" y="106" fill="#fde68a" font-size="11" font-weight="800">${dLabel}</text>
  </svg>`;
}

function svgCircleTangent(angleO) {
  return `<svg viewBox="0 0 270 148" class="w-full max-w-xs">
    <circle cx="102" cy="70" r="46" fill="#1e1b4b" fill-opacity="0.35" stroke="#818cf8" stroke-width="2.2"/>
    <line x1="36" y1="116" x2="236" y2="116" stroke="#2dd4bf" stroke-width="2.4"/>
    <line x1="102" y1="70" x2="102" y2="116" stroke="#fbbf24" stroke-width="2.2"/>
    <line x1="102" y1="70" x2="215" y2="116" stroke="#38bdf8" stroke-width="2.2"/>
    <rect x="102" y="104" width="12" height="12" fill="none" stroke="#fbbf24" stroke-width="1.8"/>
    <circle cx="102" cy="70" r="3.2" fill="#fbbf24"/>
    <text x="92" y="64" fill="#f8fafc" font-size="11" font-weight="800">O</text>
    <text x="122" y="88" fill="#fde68a" font-size="11" font-weight="800">${angleO}°</text>
    <text x="182" y="110" fill="#38bdf8" font-size="11" font-weight="800">x°</text>
    <text x="136" y="136" fill="#94a3b8" font-size="10" font-weight="700" text-anchor="middle">Tangent meets radius at 90°</text>
  </svg>`;
}

function svgBearing(deg) {
  const rad = ((deg - 90) * Math.PI) / 180;
  const x2 = 120 + 62 * Math.cos(rad);
  const y2 = 82 + 62 * Math.sin(rad);
  return `<svg viewBox="0 0 240 145" class="w-full max-w-xs">
    <line x1="120" y1="82" x2="120" y2="18" stroke="#94a3b8" stroke-width="2" stroke-dasharray="4 3"/>
    <polygon points="120,14 115,24 125,24" fill="#94a3b8"/>
    <text x="120" y="12" fill="#cbd5e1" font-size="10" font-weight="800" text-anchor="middle">N</text>
    <line x1="120" y1="82" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#2dd4bf" stroke-width="2.6"/>
    <circle cx="120" cy="82" r="3.5" fill="#fbbf24"/>
    <text x="108" y="86" fill="#f8fafc" font-size="11" font-weight="800">A</text>
    <text x="${(x2 + 8).toFixed(1)}" y="${(y2 + 4).toFixed(1)}" fill="#5eead4" font-size="11" font-weight="800">B</text>
    <text x="148" y="54" fill="#fde68a" font-size="11" font-weight="800">${String(deg).padStart(3, '0')}°</text>
  </svg>`;
}

function svgLinearGraph(m, c) {
  const ox = 130, oy = 76;
  const x1 = -4, y1 = m * x1 + c;
  const x2 = 4, y2 = m * x2 + c;
  const sx = (x) => ox + x * 22;
  const sy = (y) => oy - y * 8;
  return `<svg viewBox="0 0 260 140" class="w-full max-w-xs">
    <line x1="25" y1="${oy}" x2="235" y2="${oy}" stroke="#64748b" stroke-width="1.6"/>
    <line x1="${ox}" y1="12" x2="${ox}" y2="128" stroke="#64748b" stroke-width="1.6"/>
    <line x1="${sx(x1)}" y1="${Math.max(10, Math.min(130, sy(y1)))}" x2="${sx(x2)}" y2="${Math.max(10, Math.min(130, sy(y2)))}" stroke="#a855f7" stroke-width="2.6"/>
    <circle cx="${ox}" cy="${Math.max(16, Math.min(124, sy(c)))}" r="4" fill="#fbbf24"/>
    <text x="${ox + 8}" y="${Math.max(20, Math.min(124, sy(c) - 4))}" fill="#fde68a" font-size="10" font-weight="800">(0, ${c})</text>
    <text x="232" y="${oy - 6}" fill="#94a3b8" font-size="10" font-weight="700">x</text>
    <text x="${ox + 6}" y="20" fill="#94a3b8" font-size="10" font-weight="700">y</text>
  </svg>`;
}

function svgProbTree(p1, p2) {
  const q1 = roundTo(1 - p1, 2);
  const q2 = roundTo(1 - p2, 2);
  return `<svg viewBox="0 0 280 145" class="w-full max-w-xs">
    <line x1="26" y1="72" x2="112" y2="38" stroke="#2dd4bf" stroke-width="2.2"/>
    <line x1="26" y1="72" x2="112" y2="106" stroke="#64748b" stroke-width="2"/>
    <line x1="112" y1="38" x2="215" y2="20" stroke="#fbbf24" stroke-width="2.2"/>
    <line x1="112" y1="38" x2="215" y2="56" stroke="#64748b" stroke-width="1.8"/>
    <line x1="112" y1="106" x2="215" y2="88" stroke="#64748b" stroke-width="1.8"/>
    <line x1="112" y1="106" x2="215" y2="124" stroke="#64748b" stroke-width="1.8"/>
    <text x="64" y="47" fill="#5eead4" font-size="10" font-weight="800">${p1}</text>
    <text x="64" y="102" fill="#94a3b8" font-size="10" font-weight="700">${q1}</text>
    <text x="160" y="23" fill="#fde68a" font-size="10" font-weight="800">${p2}</text>
    <text x="160" y="57" fill="#94a3b8" font-size="10" font-weight="700">${q2}</text>
    <text x="222" y="24" fill="#fde68a" font-size="10" font-weight="800">A &amp; B</text>
    <text x="112" y="30" fill="#f8fafc" font-size="10" font-weight="800" text-anchor="middle">A</text>
    <text x="112" y="122" fill="#94a3b8" font-size="10" font-weight="700" text-anchor="middle">A'</text>
  </svg>`;
}

function svgPieChart(deg, label) {
  const rad = ((deg - 90) * Math.PI) / 180;
  const x = 130 + 48 * Math.cos(rad);
  const y = 72 + 48 * Math.sin(rad);
  const largeArc = deg > 180 ? 1 : 0;
  return `<svg viewBox="0 0 260 142" class="w-full max-w-xs">
    <circle cx="130" cy="72" r="48" fill="#1e293b" stroke="#475569" stroke-width="2"/>
    <path d="M 130,72 L 130,24 A 48,48 0 ${largeArc},1 ${x.toFixed(1)},${y.toFixed(1)} Z" fill="#0d9488" fill-opacity="0.5" stroke="#2dd4bf" stroke-width="2.2"/>
    <text x="130" y="135" fill="#fde68a" font-size="11" font-weight="800" text-anchor="middle">${label} • Sector Angle = ?</text>
  </svg>`;
}

function svgVectorTriangle(oaLabel, abLabel, obLabel) {
  return `<svg viewBox="0 0 280 145" class="w-full max-w-xs">
    <polygon points="48,116 132,30 232,116" fill="#0f766e" fill-opacity="0.2" stroke="#334155" stroke-width="1.4"/>
    <line x1="48" y1="116" x2="132" y2="30" stroke="#2dd4bf" stroke-width="2.4"/>
    <line x1="132" y1="30" x2="232" y2="116" stroke="#818cf8" stroke-width="2.4"/>
    <line x1="48" y1="116" x2="232" y2="116" stroke="#fbbf24" stroke-width="2.4" stroke-dasharray="5 3"/>
    <circle cx="48" cy="116" r="3.5" fill="#f8fafc"/>
    <circle cx="132" cy="30" r="3.5" fill="#f8fafc"/>
    <circle cx="232" cy="116" r="3.5" fill="#f8fafc"/>
    <text x="36" y="122" fill="#f8fafc" font-size="11" font-weight="800">O</text>
    <text x="132" y="20" fill="#f8fafc" font-size="11" font-weight="800" text-anchor="middle">A</text>
    <text x="242" y="122" fill="#f8fafc" font-size="11" font-weight="800">B</text>
    <text x="76" y="66" fill="#5eead4" font-size="11" font-weight="800" text-anchor="end">${oaLabel}</text>
    <text x="190" y="66" fill="#a5b4fc" font-size="11" font-weight="800" text-anchor="start">${abLabel}</text>
    <text x="140" y="134" fill="#fde68a" font-size="11" font-weight="800" text-anchor="middle">${obLabel}</text>
  </svg>`;
}

function svgCuboid3D(l, w, h) {
  return `<svg viewBox="0 0 280 145" class="w-full max-w-xs">
    <rect x="65" y="55" width="115" height="62" fill="#0d9488" fill-opacity="0.22" stroke="#2dd4bf" stroke-width="2"/>
    <polygon points="65,55 105,28 220,28 180,55" fill="#0d9488" fill-opacity="0.16" stroke="#2dd4bf" stroke-width="2"/>
    <polygon points="180,55 220,28 220,90 180,117" fill="#0d9488" fill-opacity="0.28" stroke="#2dd4bf" stroke-width="2"/>
    <line x1="105" y1="28" x2="105" y2="90" stroke="#475569" stroke-width="1.4" stroke-dasharray="4 3"/>
    <line x1="65" y1="117" x2="105" y2="90" stroke="#475569" stroke-width="1.4" stroke-dasharray="4 3"/>
    <line x1="105" y1="90" x2="220" y2="90" stroke="#475569" stroke-width="1.4" stroke-dasharray="4 3"/>
    <line x1="65" y1="117" x2="220" y2="28" stroke="#fbbf24" stroke-width="2.4" stroke-dasharray="5 3"/>
    <text x="122" y="133" fill="#f8fafc" font-size="11" font-weight="700" text-anchor="middle">${l} cm</text>
    <text x="208" y="114" fill="#5eead4" font-size="11" font-weight="700">${w} cm</text>
    <text x="228" y="64" fill="#f8fafc" font-size="11" font-weight="700">${h} cm</text>
    <text x="148" y="64" fill="#fde68a" font-size="11" font-weight="800">d = ?</text>
  </svg>`;
}

function svgParabola(labelText) {
  return `<svg viewBox="0 0 260 135" class="w-full max-w-xs">
    <line x1="35" y1="112" x2="230" y2="112" stroke="#475569" stroke-width="1.5"/>
    <line x1="55" y1="16" x2="55" y2="122" stroke="#475569" stroke-width="1.5"/>
    <path d="M 78,24 Q 140,148 202,24" fill="none" stroke="#a855f7" stroke-width="2.6"/>
    <circle cx="140" cy="86" r="4.5" fill="#fbbf24"/>
    <line x1="112" y1="86" x2="168" y2="86" stroke="#fbbf24" stroke-width="1.6" stroke-dasharray="4 3"/>
    <text x="140" y="105" fill="#fde68a" font-size="10" font-weight="800" text-anchor="middle">${labelText}</text>
  </svg>`;
}

function svgCumulativeFreq(n) {
  return `<svg viewBox="0 0 280 140" class="w-full max-w-xs">
    <line x1="48" y1="18" x2="48" y2="112" stroke="#64748b" stroke-width="1.8"/>
    <line x1="48" y1="112" x2="252" y2="112" stroke="#64748b" stroke-width="1.8"/>
    <path d="M 48,112 C 110,112 135,30 238,24" fill="none" stroke="#2dd4bf" stroke-width="2.6"/>
    <line x1="48" y1="68" x2="142" y2="68" stroke="#fbbf24" stroke-width="1.8" stroke-dasharray="4 3"/>
    <line x1="142" y1="68" x2="142" y2="112" stroke="#fbbf24" stroke-width="1.8" stroke-dasharray="4 3"/>
    <text x="42" y="28" fill="#cbd5e1" font-size="10" font-weight="800" text-anchor="end">N=${n}</text>
    <text x="42" y="72" fill="#fde68a" font-size="10" font-weight="800" text-anchor="end">?</text>
    <text x="142" y="128" fill="#5eead4" font-size="10" font-weight="800" text-anchor="middle">Median</text>
  </svg>`;
}

function svgBagCounters(c1Name, n1, c1Hex, c2Name, n2, c2Hex) {
  const dots1 = Array.from({ length: Math.min(n1, 6) }, (_, i) =>
    `<circle cx="${72 + (i % 3) * 24}" cy="${56 + Math.floor(i / 3) * 24}" r="8" fill="${c1Hex}" stroke="#f8fafc" stroke-width="1.2"/>`
  ).join('');
  const dots2 = Array.from({ length: Math.min(n2, 6) }, (_, i) =>
    `<circle cx="${164 + (i % 3) * 24}" cy="${56 + Math.floor(i / 3) * 24}" r="8" fill="${c2Hex}" stroke="#f8fafc" stroke-width="1.2"/>`
  ).join('');
  return `<svg viewBox="0 0 280 125" class="w-full max-w-xs">
    <rect x="34" y="20" width="212" height="82" rx="16" fill="#0f172a" stroke="#475569" stroke-width="2"/>
    ${dots1}${dots2}
    <text x="140" y="118" fill="#cbd5e1" font-size="11" font-weight="700" text-anchor="middle">${n1} ${c1Name} • ${n2} ${c2Name} (No Replacement)</text>
  </svg>`;
}

function svgVennDiagram(onlyA, both, onlyB, outside, labelA = 'A', labelB = 'B') {
  return `<svg viewBox="0 0 280 145" class="w-full max-w-xs">
    <rect x="14" y="12" width="252" height="122" rx="10" fill="#0f172a" stroke="#475569" stroke-width="1.8"/>
    <circle cx="110" cy="73" r="44" fill="#0d9488" fill-opacity="0.28" stroke="#2dd4bf" stroke-width="2"/>
    <circle cx="170" cy="73" r="44" fill="#6366f1" fill-opacity="0.28" stroke="#818cf8" stroke-width="2"/>
    <text x="78" y="34" fill="#5eead4" font-size="11" font-weight="800">${labelA}</text>
    <text x="196" y="34" fill="#a5b4fc" font-size="11" font-weight="800">${labelB}</text>
    <text x="90" y="77" fill="#f8fafc" font-size="13" font-weight="700" text-anchor="middle">${onlyA}</text>
    <text x="140" y="77" fill="#fde68a" font-size="13" font-weight="800" text-anchor="middle">${both}</text>
    <text x="190" y="77" fill="#f8fafc" font-size="13" font-weight="700" text-anchor="middle">${onlyB}</text>
    <text x="242" y="122" fill="#94a3b8" font-size="12" font-weight="700" text-anchor="middle">${outside}</text>
  </svg>`;
}

function svgCircleTheorem(centerDeg, circumLabel) {
  return `<svg viewBox="0 0 260 150" class="w-full max-w-xs">
    <circle cx="130" cy="76" r="56" fill="#1e1b4b" fill-opacity="0.4" stroke="#818cf8" stroke-width="2.2"/>
    <circle cx="130" cy="76" r="3.5" fill="#fbbf24"/>
    <polygon points="90,115 170,115 130,76" fill="none" stroke="#fbbf24" stroke-width="2"/>
    <polygon points="90,115 170,115 130,20" fill="none" stroke="#38bdf8" stroke-width="2"/>
    <text x="130" y="102" fill="#fde68a" font-size="11" font-weight="800" text-anchor="middle">${centerDeg}</text>
    <text x="130" y="42" fill="#38bdf8" font-size="11" font-weight="800" text-anchor="middle">${circumLabel}</text>
  </svg>`;
}

function svgCyclicQuad(oppDeg, xLabel = 'x°') {
  return `<svg viewBox="0 0 260 150" class="w-full max-w-xs">
    <circle cx="130" cy="76" r="54" fill="#1e1b4b" fill-opacity="0.35" stroke="#818cf8" stroke-width="2"/>
    <polygon points="92,40 176,46 164,116 82,102" fill="#0f766e" fill-opacity="0.28" stroke="#2dd4bf" stroke-width="2.2"/>
    <text x="98" y="56" fill="#fde68a" font-size="11" font-weight="800">${oppDeg}°</text>
    <text x="150" y="104" fill="#38bdf8" font-size="11" font-weight="800">${xLabel}</text>
  </svg>`;
}

function svgBoxPlot(minV, lq, med, uq, maxV) {
  return `<svg viewBox="0 0 280 105" class="w-full max-w-xs">
    <line x1="25" y1="82" x2="255" y2="82" stroke="#475569" stroke-width="1.5"/>
    <line x1="45" y1="45" x2="90" y2="45" stroke="#2dd4bf" stroke-width="2.2"/>
    <line x1="45" y1="35" x2="45" y2="55" stroke="#2dd4bf" stroke-width="2.2"/>
    <rect x="90" y="28" width="95" height="34" fill="#0d9488" fill-opacity="0.35" stroke="#2dd4bf" stroke-width="2.2"/>
    <line x1="142" y1="28" x2="142" y2="62" stroke="#fbbf24" stroke-width="2.6"/>
    <line x1="185" y1="45" x2="235" y2="45" stroke="#2dd4bf" stroke-width="2.2"/>
    <line x1="235" y1="35" x2="235" y2="55" stroke="#2dd4bf" stroke-width="2.2"/>
    <text x="45" y="96" fill="#cbd5e1" font-size="10" font-weight="700" text-anchor="middle">${minV}</text>
    <text x="90" y="96" fill="#5eead4" font-size="10" font-weight="700" text-anchor="middle">LQ=${lq}</text>
    <text x="142" y="19" fill="#fde68a" font-size="10" font-weight="700" text-anchor="middle">Med=${med}</text>
    <text x="185" y="96" fill="#5eead4" font-size="10" font-weight="700" text-anchor="middle">UQ=${uq}</text>
    <text x="235" y="96" fill="#cbd5e1" font-size="10" font-weight="700" text-anchor="middle">${maxV}</text>
  </svg>`;
}

function svgHistogramBar(widthLabel, fdLabel) {
  return `<svg viewBox="0 0 280 135" class="w-full max-w-xs">
    <line x1="36" y1="18" x2="36" y2="108" stroke="#64748b" stroke-width="1.8"/>
    <line x1="36" y1="108" x2="256" y2="108" stroke="#64748b" stroke-width="1.8"/>
    <rect x="65" y="34" width="120" height="74" fill="#6366f1" fill-opacity="0.45" stroke="#818cf8" stroke-width="2.2"/>
    <text x="125" y="75" fill="#f8fafc" font-size="11" font-weight="800" text-anchor="middle">Area = Frequency</text>
    <text x="125" y="124" fill="#fde68a" font-size="11" font-weight="700" text-anchor="middle">Class width = ${widthLabel}</text>
    <text x="30" y="38" fill="#38bdf8" font-size="10" font-weight="700" text-anchor="end">FD=${fdLabel}</text>
  </svg>`;
}

function svgConeOrSphere(titleText, dimText) {
  return `<svg viewBox="0 0 260 140" class="w-full max-w-xs">
    <ellipse cx="130" cy="102" rx="46" ry="12" fill="#0f766e" fill-opacity="0.45" stroke="#2dd4bf" stroke-width="2"/>
    <line x1="84" y1="102" x2="130" y2="24" stroke="#2dd4bf" stroke-width="2.2"/>
    <line x1="176" y1="102" x2="130" y2="24" stroke="#2dd4bf" stroke-width="2.2"/>
    <line x1="130" y1="24" x2="130" y2="102" stroke="#fbbf24" stroke-width="1.8" stroke-dasharray="4 3"/>
    <text x="130" y="130" fill="#e2e8f0" font-size="11" font-weight="700" text-anchor="middle">${titleText} • ${dimText}</text>
  </svg>`;
}

function svgParallelLines(givenDeg, givenPos, xPos) {
  const coords = {
    'top-TR': { x: 196, y: 27, arc: 'M 193,36 A 18,18 0 0,0 188,24' },
    'top-TL': { x: 152, y: 26, arc: 'M 188,24 A 18,18 0 0,0 157,36' },
    'top-BL': { x: 151, y: 52, arc: 'M 157,36 A 18,18 0 0,0 162,48' },
    'top-BR': { x: 194, y: 53, arc: 'M 162,48 A 18,18 0 0,0 193,36' },
    'bot-TR': { x: 129, y: 89, arc: 'M 125,98 A 18,18 0 0,0 120,86' },
    'bot-TL': { x: 85,  y: 88, arc: 'M 120,86 A 18,18 0 0,0 89,98' },
    'bot-BL': { x: 84,  y: 114, arc: 'M 89,98 A 18,18 0 0,0 94,110' },
    'bot-BR': { x: 126, y: 115, arc: 'M 94,110 A 18,18 0 0,0 125,98' }
  };
  const g = coords[givenPos] || coords['top-BL'];
  const u = coords[xPos] || coords['bot-TR'];
  return `<svg viewBox="0 0 280 138" class="w-full max-w-xs">
    <line x1="25" y1="36" x2="255" y2="36" stroke="#38bdf8" stroke-width="2.4"/>
    <line x1="25" y1="98" x2="255" y2="98" stroke="#38bdf8" stroke-width="2.4"/>
    <polyline points="50,31 58,36 50,41" fill="none" stroke="#38bdf8" stroke-width="2"/>
    <polyline points="50,93 58,98 50,103" fill="none" stroke="#38bdf8" stroke-width="2"/>
    <line x1="78" y1="124" x2="202" y2="12" stroke="#fbbf24" stroke-width="2.4"/>
    <path d="${g.arc}" fill="none" stroke="#fde68a" stroke-width="1.8"/>
    <path d="${u.arc}" fill="none" stroke="#34d399" stroke-width="1.8"/>
    <text x="${g.x}" y="${g.y}" fill="#fde68a" font-size="12" font-weight="800" text-anchor="middle">${givenDeg}°</text>
    <text x="${u.x}" y="${u.y}" fill="#34d399" font-size="12" font-weight="800" text-anchor="middle">x°</text>
  </svg>`;
}

function svgCircleArea(val, isDiameter) {
  return `<svg viewBox="0 0 240 136" class="w-full max-w-xs">
    <circle cx="120" cy="68" r="48" fill="#0f766e" fill-opacity="0.28" stroke="#2dd4bf" stroke-width="2.4"/>
    <circle cx="120" cy="68" r="3" fill="#fbbf24"/>
    ${isDiameter
      ? `<line x1="72" y1="68" x2="168" y2="68" stroke="#fbbf24" stroke-width="2.4"/>
         <text x="120" y="60" fill="#fde68a" font-size="12" font-weight="800" text-anchor="middle">d = ${val} cm</text>`
      : `<line x1="120" y1="68" x2="168" y2="68" stroke="#fbbf24" stroke-width="2.4"/>
         <text x="144" y="60" fill="#fde68a" font-size="12" font-weight="800" text-anchor="middle">r = ${val} cm</text>`
    }
  </svg>`;
}

// =========================================================================
// 3. EDEXCEL IGCSE LEARNING OBJECTIVES CATALOG (99 INDIVIDUAL OBJECTIVES)
// =========================================================================
const IGCSE_QUESTS = [
  // =======================================================================
  // 1. NUMBER (STRENGTH) — 31 INDIVIDUAL LEARNING OBJECTIVES
  // =======================================================================
  // Grade 1–2
  {
    id: 'num-g2-bidmas', domain: 'Number', gradeNum: 2, gradeLabel: 'Grade 1–2', tier: 'foundation',
    title: 'BIDMAS & Order of Operations',
    syllabus: 'Apply correct order of operations including brackets and indices (BIDMAS).',
    generate() {
      const type = randInt(0, 4);
      if (type === 0) {
        const a = randInt(3, 12), b = randInt(2, 7), c = randInt(2, 6);
        const ans = a + b * c;
        return {
          mode: 'free',
          prompt: `Evaluate using BIDMAS: <strong>${a} + ${b} × ${c}</strong>`,
          expected: [String(ans)], displayAnswer: String(ans),
          formatHint: 'Enter a whole number.',
          hint: `Calculate ${b} × ${c} = ${b * c} first, then add ${a}.`,
          solution: `${a} + (${b} × ${c}) = ${a} + ${b * c} = <strong>${ans}</strong>.`
        };
      } else if (type === 1) {
        const a = randInt(2, 9), b = randInt(2, 7), c = randInt(2, 6);
        const ans = (a + b) * c;
        return {
          mode: 'free',
          prompt: `Evaluate using BIDMAS: <strong>(${a} + ${b}) × ${c}</strong>`,
          expected: [String(ans)], displayAnswer: String(ans),
          formatHint: 'Enter a whole number.',
          hint: `Calculate ${a} + ${b} = ${a + b}, then multiply by ${c}.`,
          solution: `(${a + b}) × ${c} = <strong>${ans}</strong>.`
        };
      } else if (type === 2) {
        const a = randInt(3, 15), b = randInt(2, 7);
        const ans = a + b * b;
        return {
          mode: 'free',
          prompt: `Evaluate using BIDMAS: <strong>${a} + ${b}<sup>2</sup></strong>`,
          expected: [String(ans)], displayAnswer: String(ans),
          formatHint: 'Enter a whole number.',
          hint: `${b}² = ${b * b}, then add ${a}.`,
          solution: `${a} + ${b * b} = <strong>${ans}</strong>.`
        };
      } else if (type === 3) {
        const a = randInt(2, 5), b = randInt(2, 5);
        const ans = a * b * b;
        return {
          mode: 'free',
          prompt: `Evaluate using BIDMAS: <strong>${a} × ${b}<sup>2</sup></strong>`,
          expected: [String(ans)], displayAnswer: String(ans),
          formatHint: 'Enter a whole number.',
          hint: `Work out ${b}² = ${b * b} first, then multiply by ${a}.`,
          solution: `${a} × ${b * b} = <strong>${ans}</strong>.`
        };
      } else {
        const a = randInt(2, 5), b = randInt(1, 4), c = randInt(2, 10);
        const s = a + b;
        const ans = s * s - c;
        return {
          mode: 'free',
          prompt: `Evaluate using BIDMAS: <strong>(${a} + ${b})<sup>2</sup> − ${c}</strong>`,
          expected: [String(ans)], displayAnswer: String(ans),
          formatHint: 'Enter a whole number.',
          hint: `(${a} + ${b}) = ${s}, then ${s}² = ${s * s}, then subtract ${c}.`,
          solution: `${s}<sup>2</sup> − ${c} = ${s * s} − ${c} = <strong>${ans}</strong>.`
        };
      }
    }
  },
  {
    id: 'num-g2-primes', domain: 'Number', gradeNum: 2, gradeLabel: 'Grade 1–2', tier: 'foundation',
    title: 'Prime Numbers & Factors',
    syllabus: 'Identify prime numbers, composite numbers, and factors of whole numbers.',
    generate() {
      const type = randInt(0, 2);
      if (type === 0) {
        const p = pick([2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43]);
        const comps = shuffle([1, 4, 9, 14, 15, 18, 21, 25, 27, 33, 35, 39, 49]).slice(0, 3);
        const mc = makeMC(String(p), comps.map(String));
        return {
          mode: 'mc',
          prompt: `Which of the following numbers is a <strong>prime number</strong>?`,
          ...mc,
          hint: 'A prime number has exactly two distinct factors: 1 and itself (1 is not prime).',
          solution: `<strong>${p}</strong> is only divisible by 1 and ${p}.`
        };
      } else if (type === 1) {
        const n = pick([24, 28, 30, 32, 36, 40, 42, 45, 48, 56, 60]);
        const factors = [], nonFactors = [];
        for (let i = 2; i <= n / 2; i++) {
          if (n % i === 0) factors.push(i);
          else if (i <= 18) nonFactors.push(i);
        }
        const ans = pick(factors);
        const dist = shuffle(nonFactors).slice(0, 3);
        const mc = makeMC(String(ans), dist.map(String));
        return {
          mode: 'mc',
          prompt: `Which of these numbers is a <strong>factor of ${n}</strong>?`,
          ...mc,
          hint: `A factor divides into ${n} with no remainder.`,
          solution: `${n} ÷ ${ans} = ${n / ans}, so <strong>${ans}</strong> is a factor of ${n}.`
        };
      } else {
        const n = pick([24, 30, 36, 40, 42, 48, 60]);
        const factors = [], nonFactors = [];
        for (let i = 2; i <= 15; i++) {
          if (n % i === 0) factors.push(i);
          else nonFactors.push(i);
        }
        const ans = pick(nonFactors);
        const dist = shuffle(factors).slice(0, 3);
        const mc = makeMC(String(ans), dist.map(String));
        return {
          mode: 'mc',
          prompt: `Which of these numbers is <strong>NOT a factor of ${n}</strong>?`,
          ...mc,
          hint: `Test which number does not divide evenly into ${n}.`,
          solution: `${n} is not divisible by <strong>${ans}</strong>, while the other options all divide evenly into ${n}.`
        };
      }
    }
  },
  {
    id: 'num-g2-round', domain: 'Number', gradeNum: 2, gradeLabel: 'Grade 1–2', tier: 'foundation',
    title: 'Rounding to Decimal Places',
    syllabus: 'Round decimals accurately to 1, 2, or 3 decimal places.',
    generate() {
      const dp = pick([1, 2, 3]);
      const whole = randInt(2, 45);
      const d1 = randInt(0, 9), d2 = randInt(0, 9), d3 = randInt(0, 9), d4 = randInt(1, 9);
      const raw = `${whole}.${d1}${d2}${d3}${d4}`;
      const ans = Number(raw).toFixed(dp);
      const decDigit = [d1, d2, d3, d4][dp];
      const label = dp === 1 ? '1 decimal place' : `${dp} decimal places`;
      return {
        mode: 'free',
        exact: true,
        strictDp: dp,
        prompt: `Round <strong>${raw}</strong> to <strong>${label}</strong>.`,
        expected: [ans], displayAnswer: ans,
        formatHint: `Enter a decimal to ${dp} d.p.`,
        hint: decDigit >= 5
          ? `The next digit is ${decDigit} (≥ 5), so round up.`
          : `The next digit is ${decDigit} (< 5), so round down.`,
        solution: `${raw} rounded to ${label} is <strong>${ans}</strong>.`
      };
    }
  },
  {
    id: 'num-g2-basicpct', domain: 'Number', gradeNum: 2, gradeLabel: 'Grade 1–2', tier: 'foundation',
    title: 'Basic Percentages of Amounts',
    syllabus: 'Calculate common percentages (5%, 10%, 15%, 20%, 25%, 30%, 40%, 50%, 60%, 75%, 80%, 90%) of amounts.',
    generate() {
      const pct = pick([5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 80, 90]);
      const step = (pct % 25 === 0) ? 4 : (pct % 10 === 0 ? 10 : 20);
      const base = randInt(2, 18) * step;
      const ans = (pct * base) / 100;
      return {
        mode: 'free',
        prompt: `Calculate <strong>${pct}%</strong> of <strong>${base}</strong>.`,
        expected: [String(ans)], displayAnswer: String(ans),
        formatHint: 'Enter a whole number.',
        hint: `Find 10% (${base / 10}) or 1% (${base / 100}) first, then scale up to ${pct}%.`,
        solution: `${pct}% of ${base} = (${pct} ÷ 100) × ${base} = <strong>${ans}</strong>.`
      };
    }
  },

  // Grade 3
  {
    id: 'num-g3-neg', domain: 'Number', gradeNum: 3, gradeLabel: 'Grade 3', tier: 'foundation',
    title: 'Negative Numbers Arithmetic',
    syllabus: 'Add, subtract, multiply, and divide with negative integers, including combined signs.',
    generate() {
      const mode = pick(['addNeg', 'subNeg', 'negAddNeg', 'combo3', 'mul', 'div']);
      if (mode === 'addNeg') {
        const a = randInt(2, 12), b = randInt(2, 11);
        const ans = a - b;
        return {
          mode: 'free',
          prompt: `Calculate: <strong>${a} + (−${b})</strong>`,
          expected: [String(ans)], displayAnswer: String(ans),
          formatHint: 'Enter an integer (include − if negative).',
          hint: `${a} + (−${b}) = ${a} − ${b}.`,
          solution: `${a} + (−${b}) = ${a} − ${b} = <strong>${ans}</strong>.`
        };
      }
      if (mode === 'subNeg') {
        const a = randInt(-9, 10), b = randInt(2, 9);
        const ans = a + b;
        return {
          mode: 'free',
          prompt: `Calculate: <strong>${a} − (−${b})</strong>`,
          expected: [String(ans)], displayAnswer: String(ans),
          formatHint: 'Enter an integer (include − if negative).',
          hint: `${a} − (−${b}) = ${a} + ${b}.`,
          solution: `${a} − (−${b}) = ${a} + ${b} = <strong>${ans}</strong>.`
        };
      }
      if (mode === 'negAddNeg') {
        const a = randInt(2, 10), b = randInt(2, 10);
        const ans = -a - b;
        return {
          mode: 'free',
          prompt: `Calculate: <strong>−${a} + (−${b})</strong>`,
          expected: [String(ans)], displayAnswer: String(ans),
          formatHint: 'Enter a negative integer.',
          hint: `Start at −${a} and move ${b} steps left.`,
          solution: `−${a} + (−${b}) = −${a} − ${b} = <strong>${ans}</strong>.`
        };
      }
      if (mode === 'combo3') {
        const a = randInt(2, 9), b = randInt(5, 13), c = randInt(2, 8);
        const ans = a - b - c;
        return {
          mode: 'free',
          prompt: `Calculate: <strong>${a} − ${b} + (−${c})</strong>`,
          expected: [String(ans)], displayAnswer: String(ans),
          formatHint: 'Enter an integer (include − if negative).',
          hint: `First ${a} − ${b} = ${a - b}, then subtract ${c}.`,
          solution: `${a} − ${b} − ${c} = ${a - b} − ${c} = <strong>${ans}</strong>.`
        };
      }
      if (mode === 'mul') {
        const a = -randInt(2, 9), b = pick([-1, 1]) * randInt(2, 8);
        const ans = a * b;
        return {
          mode: 'free',
          prompt: `Calculate: <strong>(${a}) × (${b})</strong>`,
          expected: [String(ans)], displayAnswer: String(ans),
          formatHint: 'Enter an integer (include − if negative).',
          hint: `Multiply ${Math.abs(a)} × ${Math.abs(b)} and apply the sign rule.`,
          solution: `(${a}) × (${b}) = <strong>${ans}</strong>.`
        };
      }
      const b = -randInt(2, 8), ans = pick([-1, 1]) * randInt(2, 9);
      const a = b * ans;
      return {
        mode: 'free',
        prompt: `Calculate: <strong>(${a}) ÷ (${b})</strong>`,
        expected: [String(ans)], displayAnswer: String(ans),
        formatHint: 'Enter an integer (include − if negative).',
        hint: `Divide ${Math.abs(a)} by ${Math.abs(b)} and apply the sign rule.`,
        solution: `(${a}) ÷ (${b}) = <strong>${ans}</strong>.`
      };
    }
  },
  {
    id: 'num-g3-ratio', domain: 'Number', gradeNum: 3, gradeLabel: 'Grade 3', tier: 'foundation',
    title: 'Sharing in a Ratio',
    syllabus: 'Divide a given quantity into two or three parts in a given ratio.',
    generate() {
      const isThree = Math.random() < 0.55;
      if (isThree) {
        const parts = pick([[1, 2, 3], [2, 3, 5], [1, 3, 4], [2, 3, 4], [2, 5, 3], [3, 4, 5], [1, 2, 5]]);
        const sum = parts[0] + parts[1] + parts[2];
        const partVal = randInt(4, 15);
        const total = sum * partVal;
        const idx = pick([0, 1, 2]);
        const names = ['first', 'second', 'third'];
        const ans = parts[idx] * partVal;
        return {
          mode: 'free',
          prompt: `Share <strong>£${total}</strong> in the ratio <strong>${parts.join(' : ')}</strong>. What is the <strong>${names[idx]}</strong> share?`,
          expected: [String(ans)], displayAnswer: `£${ans}`,
          formatHint: 'Enter a whole number (units in £).',
          hint: `Total parts = ${parts.join(' + ')} = ${sum}. Divide £${total} by ${sum}, then multiply by ${parts[idx]}.`,
          solution: `1 part = £${total} ÷ ${sum} = £${partVal}. ${names[idx][0].toUpperCase() + names[idx].slice(1)} share = ${parts[idx]} × £${partVal} = <strong>£${ans}</strong>.`
        };
      }
      const r1 = randInt(2, 6), r2 = randInt(2, 6);
      const part = randInt(4, 14);
      const total = (r1 + r2) * part;
      const askSecond = Math.random() < 0.5;
      const chosen = askSecond ? r2 : r1;
      const ans = chosen * part;
      return {
        mode: 'free',
        prompt: `Share <strong>£${total}</strong> in the ratio <strong>${r1} : ${r2}</strong>. What is the <strong>${askSecond ? 'second' : 'first'}</strong> share?`,
        expected: [String(ans)], displayAnswer: `£${ans}`,
        formatHint: 'Enter a whole number (units in £).',
        hint: `Total parts = ${r1} + ${r2} = ${r1 + r2}. Divide £${total} by ${r1 + r2}, then multiply by ${chosen}.`,
        solution: `1 part = £${total} ÷ ${r1 + r2} = £${part}. Share = ${chosen} × £${part} = <strong>£${ans}</strong>.`
      };
    }
  },
  {
    id: 'num-g3-frac', domain: 'Number', gradeNum: 3, gradeLabel: 'Grade 3', tier: 'foundation',
    title: 'Fraction Addition & Subtraction',
    syllabus: 'Add and subtract fractions with different denominators and write answers in simplest form.',
    generate() {
      const isSub = Math.random() < 0.5;
      const d1 = pick([3, 4, 5, 6, 8]);
      let d2 = pick([2, 3, 4, 5, 6]);
      while (d2 === d1) d2 = pick([2, 3, 4, 5, 6]);
      let n1 = randInt(1, d1 - 1), n2 = randInt(1, d2 - 1);
      let f1 = n1 / d1, f2 = n2 / d2;
      if (isSub && f1 <= f2) {
        if (f1 === f2) {
          n1 = d1 - 1; n2 = 1;
          if (n1 / d1 <= n2 / d2) { [n1, d1, n2, d2] = [5, 6, 1, 4]; }
        } else {
          [n1, d1, n2, d2] = [n2, d2, n1, d1];
        }
      }
      const common = lcm(d1, d2);
      const aNum = n1 * (common / d1);
      const bNum = n2 * (common / d2);
      const num = isSub ? (aNum - bNum) : (aNum + bNum);
      const g = gcd(num, common);
      const simpNum = num / g, simpDen = common / g;
      const simp = simpDen === 1 ? String(simpNum) : `${simpNum}/${simpDen}`;
      const op = isSub ? '−' : '+';
      return {
        mode: 'free',
        strictFraction: simpDen !== 1,
        prompt: `Calculate <strong>${n1}/${d1} ${op} ${n2}/${d2}</strong>. Give your answer as a simplified fraction.`,
        expected: [simp, String(roundTo(num / common, 4))], displayAnswer: simp,
        formatHint: 'Enter a simplified fraction (e.g. 5/12).',
        hint: `Use common denominator ${common}, then ${isSub ? 'subtract' : 'add'} the numerators.`,
        solution: `${aNum}/${common} ${op} ${bNum}/${common} = ${num}/${common} = <strong>${simp}</strong>.`
      };
    }
  },
  {
    id: 'num-g3-est', domain: 'Number', gradeNum: 3, gradeLabel: 'Grade 3', tier: 'foundation',
    title: 'Estimation (Rounding to 1 s.f.)',
    syllabus: 'Estimate multiplication, division, and addition/subtraction by rounding each number to 1 significant figure (rounding both up and down).',
    generate() {
      const mode = pick(['mul', 'div', 'addsub']);
      const makeNear1SF = (tens, roundUp) => {
        if (roundUp) return (tens - 1) * 10 + randInt(6, 9);
        return tens * 10 + randInt(1, 4);
      };

      if (mode === 'mul') {
        const t1 = randInt(2, 9), t2 = randInt(2, 9);
        const up1 = Math.random() < 0.5, up2 = Math.random() < 0.5;
        const a = makeNear1SF(t1, up1);
        const b = makeNear1SF(t2, up2);
        const r1 = t1 * 10, r2 = t2 * 10;
        const ans = r1 * r2;
        return {
          mode: 'free',
          prompt: `Estimate <strong>${a} × ${b}</strong> by rounding each number to <strong>1 significant figure</strong>.`,
          expected: [String(ans)], displayAnswer: String(ans),
          formatHint: 'Enter a whole number.',
          hint: `${a} rounds to ${r1} and ${b} rounds to ${r2}.`,
          solution: `${r1} × ${r2} = <strong>${ans}</strong>.`
        };
      } else if (mode === 'div') {
        const dTens = pick([2, 3, 4, 5, 6, 8]);
        const q = randInt(2, 9);
        const nHundreds = dTens * q;
        const rDen = dTens * 10;
        const rNum = nHundreds * 10;
        const upD = Math.random() < 0.5;
        const den = makeNear1SF(dTens, upD);
        const numOffset = pick([-4, -3, -2, -1, 1, 2, 3, 4]) * (rNum >= 100 ? 10 : 1);
        const num = rNum + (Math.abs(numOffset) < rNum * 0.4 ? numOffset : 12);
        const rNumActual = Number(num.toPrecision(1));
        const ans = roundTo(rNumActual / rDen, 1);
        if (!Number.isInteger(ans)) {
          return {
            mode: 'free',
            prompt: `Estimate <strong>${rNum + pick([-18, -12, 14, 19])} ÷ ${den}</strong> by rounding each number to <strong>1 significant figure</strong>.`,
            expected: [String(q)], displayAnswer: String(q),
            formatHint: 'Enter a whole number.',
            hint: `Round to 1 s.f.: ${rNum} ÷ ${rDen}.`,
            solution: `${rNum} ÷ ${rDen} = <strong>${q}</strong>.`
          };
        }
        return {
          mode: 'free',
          prompt: `Estimate <strong>${num} ÷ ${den}</strong> by rounding each number to <strong>1 significant figure</strong>.`,
          expected: [String(ans)], displayAnswer: String(ans),
          formatHint: 'Enter a whole number.',
          hint: `${num} rounds to ${rNumActual} and ${den} rounds to ${rDen}.`,
          solution: `${rNumActual} ÷ ${rDen} = <strong>${ans}</strong>.`
        };
      } else {
        const h1 = randInt(3, 9), h2 = randInt(2, 7);
        const isSub = Math.random() < 0.5 && h1 > h2;
        const a = (Math.random() < 0.5 ? h1 * 100 + randInt(11, 44) : (h1 - 1) * 100 + randInt(56, 94));
        const b = (Math.random() < 0.5 ? h2 * 100 + randInt(11, 44) : (h2 - 1) * 100 + randInt(56, 94));
        const r1 = h1 * 100, r2 = h2 * 100;
        const ans = isSub ? r1 - r2 : r1 + r2;
        return {
          mode: 'free',
          prompt: `Estimate <strong>${a} ${isSub ? '−' : '+'} ${b}</strong> by rounding each number to <strong>1 significant figure</strong>.`,
          expected: [String(ans)], displayAnswer: String(ans),
          formatHint: 'Enter a whole number.',
          hint: `${a} rounds to ${r1} and ${b} rounds to ${r2}.`,
          solution: `${r1} ${isSub ? '−' : '+'} ${r2} = <strong>${ans}</strong>.`
        };
      }
    }
  },

  // Grade 4
  {
    id: 'num-g4-hcf', domain: 'Number', gradeNum: 4, gradeLabel: 'Grade 4', tier: 'foundation',
    title: 'Highest Common Factor (HCF)',
    syllabus: 'Find the highest common factor of two integers.',
    generate() {
      const k = pick([2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 15, 16, 18]);
      const coprimes = [[2, 3], [2, 5], [2, 7], [3, 4], [3, 5], [3, 7], [4, 5], [4, 7], [5, 6], [5, 7], [5, 8], [3, 8]];
      const [p, q] = pick(coprimes);
      const swap = Math.random() < 0.5;
      const a = swap ? k * q : k * p;
      const b = swap ? k * p : k * q;
      return {
        mode: 'free',
        prompt: `Find the <strong>Highest Common Factor (HCF)</strong> of <strong>${a}</strong> and <strong>${b}</strong>.`,
        expected: [String(k)], displayAnswer: String(k),
        formatHint: 'Enter a whole number.',
        hint: `List the factors or prime factors of ${a} and ${b} and take the highest factor shared by both.`,
        solution: `${a} = ${k} × ${a / k} and ${b} = ${k} × ${b / k}. Since ${a / k} and ${b / k} share no common factor > 1, HCF = <strong>${k}</strong>.`
      };
    }
  },
  {
    id: 'num-g4-lcm', domain: 'Number', gradeNum: 4, gradeLabel: 'Grade 4', tier: 'foundation',
    title: 'Lowest Common Multiple (LCM)',
    syllabus: 'Find the lowest common multiple of two integers.',
    generate() {
      const k = pick([1, 2, 3, 4, 5, 6]);
      const coprimes = [[2, 3], [2, 5], [2, 7], [3, 4], [3, 5], [3, 7], [4, 5], [5, 6], [5, 7], [3, 8], [4, 9]];
      const [p, q] = pick(coprimes);
      const swap = Math.random() < 0.5;
      const a = swap ? k * q : k * p;
      const b = swap ? k * p : k * q;
      const ans = k * p * q;
      return {
        mode: 'free',
        prompt: `Find the <strong>Lowest Common Multiple (LCM)</strong> of <strong>${a}</strong> and <strong>${b}</strong>.`,
        expected: [String(ans)], displayAnswer: String(ans),
        formatHint: 'Enter a whole number.',
        hint: `List multiples of ${Math.max(a, b)} until you find one divisible by ${Math.min(a, b)} (or use (${a} × ${b}) ÷ HCF).`,
        solution: `HCF(${a}, ${b}) = ${k}, so LCM = (${a} × ${b}) ÷ ${k} = <strong>${ans}</strong>.`
      };
    }
  },
  {
    id: 'num-g4-pctinc', domain: 'Number', gradeNum: 4, gradeLabel: 'Grade 4', tier: 'foundation',
    title: 'Percentage Increase & Decrease',
    syllabus: 'Increase or decrease an amount by a given percentage using multipliers.',
    generate() {
      const orig = randInt(4, 15) * 20;
      const pct = pick([15, 20, 25, 30]);
      const isInc = Math.random() < 0.55;
      const mult = isInc ? (1 + pct / 100) : (1 - pct / 100);
      const ans = roundTo(orig * mult, 2);
      return {
        mode: 'free',
        prompt: `${isInc ? 'Increase' : 'Decrease'} <strong>£${orig}</strong> by <strong>${pct}%</strong>.`,
        expected: [String(ans)], displayAnswer: `£${ans}`,
        formatHint: 'Enter a number (units in £, up to 2 d.p.).',
        hint: `Multiply ${orig} by ${mult.toFixed(2)}.`,
        solution: `${orig} × ${mult.toFixed(2)} = <strong>£${ans}</strong>.`
      };
    }
  },
  {
    id: 'num-g4-idx', domain: 'Number', gradeNum: 4, gradeLabel: 'Grade 4', tier: 'foundation',
    title: 'Index Laws (Positive & Double Powers)',
    syllabus: 'Simplify expressions using multiplication, division, and power-of-a-power index laws including coefficients.',
    generate() {
      const type = randInt(0, 3);
      if (type === 0) {
        const a = pick([2, 3, 4, 5]);
        const m = randInt(2, 5), n = pick([2, 3]);
        const coeff = Math.pow(a, n), pow = m * n;
        const ans = `${coeff}x^${pow}`;
        const mc = makeMC(ans, [
          `${a * n}x^${pow}`,
          `${coeff}x^${m + n}`,
          `${a}x^${pow}`
        ]);
        return {
          mode: 'mc',
          prompt: `Simplify <strong>(${a}x<sup>${m}</sup>)<sup>${n}</sup></strong>.`,
          ...mc,
          hint: `Raise both the coefficient (${a}<sup>${n}</sup>) and the power of x (multiply ${m} × ${n}).`,
          solution: `${a}<sup>${n}</sup> × x<sup>${m}×${n}</sup> = <strong>${coeff}x<sup>${pow}</sup></strong>.`
        };
      }
      if (type === 1) {
        const base = pick([2, 3, 5, 7]);
        const m = randInt(2, 5), n = randInt(2, 4);
        const ans = m * n;
        return {
          mode: 'free',
          prompt: `Simplify <strong>(${base}<sup>${m}</sup>)<sup>${n}</sup></strong> as ${base}<sup>k</sup>. What is <strong>k</strong>?`,
          expected: [String(ans)], displayAnswer: String(ans),
          formatHint: 'Enter a whole number.',
          hint: 'For a power of a power, multiply the indices.',
          solution: `${m} × ${n} = <strong>${ans}</strong>.`
        };
      }
      const base = pick([2, 3, 5, 7]);
      const p1 = randInt(4, 9), p2 = randInt(2, 5);
      const isDiv = type === 2;
      const ans = isDiv ? p1 - p2 : p1 + p2;
      return {
        mode: 'free',
        prompt: `Simplify <strong>${base}<sup>${p1}</sup> ${isDiv ? '÷' : '×'} ${base}<sup>${p2}</sup></strong> as ${base}<sup>n</sup>. What is <strong>n</strong>?`,
        expected: [String(ans)], displayAnswer: String(ans),
        formatHint: 'Enter a whole number.',
        hint: isDiv ? 'When dividing with the same base, subtract the powers.' : 'When multiplying with the same base, add the powers.',
        solution: `${p1} ${isDiv ? '−' : '+'} ${p2} = <strong>${ans}</strong>.`
      };
    }
  },

  // Grade 5
  {
    id: 'num-g5-std', domain: 'Number', gradeNum: 5, gradeLabel: 'Grade 5', tier: 'foundation',
    title: 'Standard Form Calculations',
    syllabus: 'Add, subtract, multiply, and divide numbers in standard form A × 10ⁿ, adjusting indices when needed.',
    generate() {
      const op = pick(['mul', 'div', 'add', 'sub']);
      if (op === 'mul') {
        const pairs = [[3, 4], [4, 5], [5, 6], [4, 3], [6, 2], [7, 2], [2.5, 6], [2, 3]];
        const [a, b] = pick(pairs);
        const p1 = randInt(2, 6), p2 = randInt(2, 5);
        let coeff = roundTo(a * b, 2), pow = p1 + p2;
        let adjusted = false;
        if (coeff >= 10) { coeff = roundTo(coeff / 10, 2); pow += 1; adjusted = true; }
        const ans = `${coeff} × 10^${pow}`;
        const mc = makeMC(ans, [
          `${roundTo(a * b, 2)} × 10^${p1 + p2}`,
          `${coeff} × 10^${pow - 1}`,
          `${coeff} × 10^${p1 * p2}`
        ]);
        return {
          mode: 'mc',
          prompt: `Calculate <strong>(${a} × 10<sup>${p1}</sup>) × (${b} × 10<sup>${p2}</sup>)</strong> in standard form.`,
          ...mc,
          hint: adjusted
            ? `Multiply ${a} × ${b} = ${roundTo(a * b, 2)}, add powers, then adjust so 1 ≤ A < 10.`
            : 'Multiply the front numbers and add the powers of 10.',
          solution: `${roundTo(a * b, 2)} × 10<sup>${p1 + p2}</sup> = <strong>${ans}</strong>.`
        };
      }
      if (op === 'div') {
        const pairs = [[2, 4], [3, 6], [1.5, 3], [2, 5], [8, 2], [9, 3], [6, 1.5]];
        const [a, b] = pick(pairs);
        const p1 = randInt(5, 9), p2 = randInt(2, 4);
        let coeff = roundTo(a / b, 2), pow = p1 - p2;
        let adjusted = false;
        if (coeff < 1) { coeff = roundTo(coeff * 10, 2); pow -= 1; adjusted = true; }
        const ans = `${coeff} × 10^${pow}`;
        const mc = makeMC(ans, [
          `${roundTo(a / b, 2)} × 10^${p1 - p2}`,
          `${coeff} × 10^${pow + 1}`,
          `${coeff} × 10^${p1 + p2}`
        ]);
        return {
          mode: 'mc',
          prompt: `Calculate <strong>(${a} × 10<sup>${p1}</sup>) ÷ (${b} × 10<sup>${p2}</sup>)</strong> in standard form.`,
          ...mc,
          hint: adjusted
            ? `Divide ${a} ÷ ${b} = ${roundTo(a / b, 2)}, subtract powers, then adjust so 1 ≤ A < 10.`
            : 'Divide the front numbers and subtract the powers of 10.',
          solution: `${roundTo(a / b, 2)} × 10<sup>${p1 - p2}</sup> = <strong>${ans}</strong>.`
        };
      }
      if (op === 'add') {
        const p = randInt(3, 6);
        const samePow = Math.random() < 0.5;
        if (samePow) {
          const a = randInt(5, 8), b = randInt(5, 9);
          const sum = a + b;
          const ans = `${roundTo(sum / 10, 1)} × 10^${p + 1}`;
          const mc = makeMC(ans, [
            `${sum} × 10^${p}`,
            `${roundTo(sum / 10, 1)} × 10^${p}`,
            `${roundTo(sum / 10, 1)} × 10^${p * 2}`
          ]);
          return {
            mode: 'mc',
            prompt: `Calculate <strong>(${a} × 10<sup>${p}</sup>) + (${b} × 10<sup>${p}</sup>)</strong> in standard form.`,
            ...mc,
            hint: `Add ${a} + ${b} = ${sum}, then rewrite ${sum} × 10^${p} in standard form.`,
            solution: `${sum} × 10<sup>${p}</sup> = <strong>${ans}</strong>.`
          };
        }
        const a = randInt(2, 7), b = randInt(2, 8);
        const coeff = roundTo(a + b / 10, 1);
        const ans = `${coeff} × 10^${p + 1}`;
        const mc = makeMC(ans, [
          `${a + b} × 10^${p + 1}`,
          `${coeff} × 10^${p}`,
          `${roundTo(b + a / 10, 1)} × 10^${p + 1}`
        ]);
        return {
          mode: 'mc',
          prompt: `Calculate <strong>(${a} × 10<sup>${p + 1}</sup>) + (${b} × 10<sup>${p}</sup>)</strong> in standard form.`,
          ...mc,
          hint: `Convert ${b} × 10^${p} to 0.${b} × 10^${p + 1}, then add.`,
          solution: `(${a} + 0.${b}) × 10<sup>${p + 1}</sup> = <strong>${ans}</strong>.`
        };
      }
      const p = randInt(3, 6);
      const a = randInt(3, 8), b = randInt(2, 8);
      const coeff = roundTo(a - b / 10, 1);
      const ans = `${coeff} × 10^${p + 1}`;
      const mc = makeMC(ans, [
        `${Math.abs(a - b)} × 10^${p + 1}`,
        `${coeff} × 10^${p}`,
        `${roundTo(a + b / 10, 1)} × 10^${p + 1}`
      ]);
      return {
        mode: 'mc',
        prompt: `Calculate <strong>(${a} × 10<sup>${p + 1}</sup>) − (${b} × 10<sup>${p}</sup>)</strong> in standard form.`,
        ...mc,
        hint: `Rewrite ${b} × 10^${p} as 0.${b} × 10^${p + 1}, then subtract.`,
        solution: `(${a} − 0.${b}) × 10<sup>${p + 1}</sup> = <strong>${ans}</strong>.`
      };
    }
  },
  {
    id: 'num-g5-comp', domain: 'Number', gradeNum: 5, gradeLabel: 'Grade 5', tier: 'foundation',
    title: 'Compound Interest & Depreciation',
    syllabus: 'Calculate compound interest and compound depreciation over multiple years using multipliers.',
    generate() {
      const isDepreciation = Math.random() < 0.35;
      const principal = pick([400, 500, 600, 750, 800, 1000, 1200, 1500, 2000, 2500, 3000, 4000, 5000, 8000, 12000]);
      const rate = isDepreciation
        ? pick([5, 8, 10, 12, 15, 20])
        : pick([2, 2.5, 3, 3.5, 4, 5, 6, 8, 10]);
      const years = randInt(2, 5);
      const mult = isDepreciation ? (1 - rate / 100) : (1 + rate / 100);
      const ans = roundTo(principal * Math.pow(mult, years), 2);
      const prompt = isDepreciation
        ? `A car worth <strong>£${principal}</strong> depreciates by <strong>${rate}%</strong> per year. Find its value after <strong>${years} years</strong> to the nearest penny.`
        : `<strong>£${principal}</strong> is invested at <strong>${rate}%</strong> compound interest per year. Find the total value after <strong>${years} years</strong> to the nearest penny.`;
      return {
        mode: 'free',
        prompt,
        expected: [String(ans), ans.toFixed(2)], displayAnswer: `£${ans.toFixed(2)}`, tol: 0.02,
        formatHint: 'Enter an amount in £ to 2 d.p.',
        hint: `Multiplier = ${roundTo(mult, 4)}. Calculate ${principal} × ${roundTo(mult, 4)}^${years}.`,
        solution: `${principal} × (${roundTo(mult, 4)})<sup>${years}</sup> = <strong>£${ans.toFixed(2)}</strong>.`
      };
    }
  },
  {
    id: 'num-g5-revpct', domain: 'Number', gradeNum: 5, gradeLabel: 'Grade 5', tier: 'foundation',
    title: 'Reverse Percentages (Increase & Decrease)',
    syllabus: 'Find an original amount before a percentage increase or percentage decrease.',
    generate() {
      const isIncrease = Math.random() < 0.5;
      const pct = isIncrease
        ? pick([10, 15, 20, 25, 30, 40, 50, 60])
        : pick([10, 15, 20, 25, 30, 35, 40]);
      const orig = randInt(4, 30) * 10;
      const mult = isIncrease ? (1 + pct / 100) : (1 - pct / 100);
      const finalPrice = roundTo(orig * mult, 2);
      const prompt = isIncrease
        ? `After a <strong>${pct}% increase</strong>, the price of an item is <strong>£${finalPrice}</strong>. Find the <strong>original price</strong>.`
        : `In a sale, all prices are reduced by <strong>${pct}%</strong>. A jacket now costs <strong>£${finalPrice}</strong>. Find its <strong>original price</strong>.`;
      return {
        mode: 'free',
        prompt,
        expected: [String(orig)], displayAnswer: `£${orig}`,
        formatHint: 'Enter the original price in £.',
        hint: `£${finalPrice} represents ${isIncrease ? 100 + pct : 100 - pct}% (multiplier ${roundTo(mult, 2)}). Divide £${finalPrice} by ${roundTo(mult, 2)}.`,
        solution: `£${finalPrice} ÷ ${roundTo(mult, 2)} = <strong>£${orig}</strong>.`
      };
    }
  },
  {
    id: 'num-g5-ub', domain: 'Number', gradeNum: 5, gradeLabel: 'Grade 5', tier: 'foundation',
    title: 'Upper & Lower Bounds (Single Values)',
    syllabus: 'Find upper and lower bounds of measurements rounded to the nearest whole unit, 10, 5, or 1 decimal place.',
    generate() {
      const mode = pick(['nearest1', 'nearest10', 'dp1']);
      if (mode === 'nearest1') {
        const len = randInt(6, 25);
        const askUpper = Math.random() < 0.5;
        const ans = askUpper ? len + 0.5 : len - 0.5;
        return {
          mode: 'free',
          prompt: `A length measures <strong>${len} cm</strong> to the nearest cm. State its <strong>${askUpper ? 'upper' : 'lower'} bound</strong> in cm.`,
          expected: [String(ans)], displayAnswer: `${ans} cm`,
          formatHint: 'Enter a number in cm.',
          hint: askUpper ? `${len} + 0.5.` : `${len} − 0.5.`,
          solution: `${len} ${askUpper ? '+' : '−'} 0.5 = <strong>${ans} cm</strong>.`
        };
      } else if (mode === 'nearest10') {
        const val = randInt(3, 15) * 10;
        const askUpper = Math.random() < 0.5;
        const ans = askUpper ? val + 5 : val - 5;
        return {
          mode: 'free',
          prompt: `A crowd is <strong>${val}</strong> to the nearest 10. State its <strong>${askUpper ? 'upper' : 'lower'} bound</strong>.`,
          expected: [String(ans)], displayAnswer: String(ans),
          formatHint: 'Enter a number.',
          hint: askUpper ? `${val} + 5.` : `${val} − 5.`,
          solution: `${val} ${askUpper ? '+' : '−'} 5 = <strong>${ans}</strong>.`
        };
      } else {
        const base = roundTo(randInt(24, 88) / 10, 1);
        const askUpper = Math.random() < 0.5;
        const ans = roundTo(askUpper ? base + 0.05 : base - 0.05, 2);
        return {
          mode: 'free',
          prompt: `A mass is <strong>${base.toFixed(1)} kg</strong> to 1 decimal place. State its <strong>${askUpper ? 'upper' : 'lower'} bound</strong> in kg.`,
          expected: [String(ans)], displayAnswer: `${ans} kg`,
          formatHint: 'Enter a number in kg.',
          hint: askUpper ? `${base.toFixed(1)} + 0.05.` : `${base.toFixed(1)} − 0.05.`,
          solution: `${base.toFixed(1)} ${askUpper ? '+' : '−'} 0.05 = <strong>${ans} kg</strong>.`
        };
      }
    }
  },
  {
    id: 'num-g5-expdecay', domain: 'Number', gradeNum: 5, gradeLabel: 'Grade 5', tier: 'foundation',
    title: 'Exponential Decay',
    syllabus: 'Model repeated percentage decrease over varied time intervals and contexts.',
    generate() {
      const contexts = [
        { item: 'A radioactive sample', unit: 'g', timeUnit: 'hours' },
        { item: 'A tank of water', unit: 'litres', timeUnit: 'hours' },
        { item: 'A colony of bacteria', unit: 'cells', timeUnit: 'days' },
        { item: 'A hot drink’s excess temperature', unit: '°C', timeUnit: 'minutes' }
      ];
      const ctx = pick(contexts);
      const start = pick([200, 250, 400, 500, 600, 800, 1000, 1200, 1500, 2000]);
      const rate = pick([5, 10, 12, 15, 20, 25, 30]);
      const t = randInt(2, 5);
      const mult = roundTo(1 - rate / 100, 2);
      const ans = roundTo(start * Math.pow(mult, t), 1);
      return {
        mode: 'free',
        prompt: `${ctx.item} starts at <strong>${start} ${ctx.unit}</strong> and decreases by <strong>${rate}%</strong> every ${ctx.timeUnit.slice(0, -1)}. Find the amount remaining after <strong>${t} ${ctx.timeUnit}</strong> (to 1 d.p. if needed).`,
        expected: [String(ans), ans.toFixed(1)], displayAnswer: `${ans} ${ctx.unit}`, tol: 0.15,
        formatHint: `Enter a number in ${ctx.unit} (to 1 d.p. if needed).`,
        hint: `Multiplier = ${mult}. Calculate ${start} × ${mult}^${t}.`,
        solution: `${start} × (${mult})<sup>${t}</sup> = <strong>${ans} ${ctx.unit}</strong>.`
      };
    }
  },

  // Grade 6 (Higher)
  {
    id: 'num-g6-negidx', domain: 'Number', gradeNum: 6, gradeLabel: 'Grade 6', tier: 'higher',
    title: 'Negative & Fractional Indices',
    syllabus: 'Evaluate negative integer indices, negative powers of fractions, and negative fractional indices.',
    generate() {
      const mode = pick(['negInt', 'negFracBase', 'negUnitFrac', 'negNonUnitFrac']);
      if (mode === 'negInt') {
        const base = randInt(2, 9);
        const exp = base <= 4 ? randInt(1, 3) : randInt(1, 2);
        const den = Math.pow(base, exp);
        const ans = `1/${den}`;
        return {
          mode: 'free',
          strictFraction: true,
          prompt: `Evaluate <strong>${base}<sup>−${exp}</sup></strong> as a fraction.`,
          expected: [ans, String(roundTo(1 / den, 4))], displayAnswer: ans,
          formatHint: 'Enter a fraction (e.g. 1/9).',
          hint: `a^(−n) = 1 / a^n, so ${base}^(−${exp}) = 1 / ${base}^${exp}.`,
          solution: `1 / ${base}<sup>${exp}</sup> = <strong>${ans}</strong>.`
        };
      } else if (mode === 'negFracBase') {
        const num = randInt(2, 5);
        let den = randInt(2, 6);
        while (gcd(num, den) !== 1) den = randInt(2, 7);
        const exp = pick([1, 2]);
        const rNum = Math.pow(den, exp), rDen = Math.pow(num, exp);
        const ans = `${rNum}/${rDen}`;
        const mc = makeMC(ans, [`${rDen}/${rNum}`, `-${rNum}/${rDen}`, `${den * exp}/${num * exp}`]);
        return {
          mode: 'mc',
          prompt: `Evaluate <strong>(${num}/${den})<sup>−${exp}</sup></strong>.`,
          ...mc,
          hint: `A negative power flips the fraction: (${num}/${den})^(−${exp}) = (${den}/${num})^${exp}.`,
          solution: `(${den}/${num})<sup>${exp}</sup> = <strong>${ans}</strong>.`
        };
      } else if (mode === 'negUnitFrac') {
        const item = pick([
          [4, '-1/2', '1/2'], [9, '-1/2', '1/3'], [16, '-1/2', '1/4'], [25, '-1/2', '1/5'],
          [36, '-1/2', '1/6'], [49, '-1/2', '1/7'], [64, '-1/2', '1/8'], [81, '-1/2', '1/9'],
          [8, '-1/3', '1/2'], [27, '-1/3', '1/3'], [64, '-1/3', '1/4'], [125, '-1/3', '1/5'],
          [16, '-1/4', '1/2'], [81, '-1/4', '1/3']
        ]);
        return {
          mode: 'free',
          strictFraction: true,
          prompt: `Evaluate <strong>${item[0]}<sup>${item[1]}</sup></strong> as a fraction.`,
          expected: [item[2]], displayAnswer: item[2],
          formatHint: 'Enter a fraction (e.g. 1/3).',
          hint: `Take the root first, then take the reciprocal (1 ÷ root).`,
          solution: `${item[0]}<sup>${item[1]}</sup> = <strong>${item[2]}</strong>.`
        };
      } else {
        const item = pick([
          [8, '-2/3', '1/4'], [27, '-2/3', '1/9'], [64, '-2/3', '1/16'], [125, '-2/3', '1/25'],
          [4, '-3/2', '1/8'], [9, '-3/2', '1/27'], [16, '-3/2', '1/64'], [16, '-3/4', '1/8'], [81, '-3/4', '1/27']
        ]);
        return {
          mode: 'free',
          strictFraction: true,
          prompt: `Evaluate <strong>${item[0]}<sup>${item[1]}</sup></strong> as a fraction.`,
          expected: [item[2]], displayAnswer: item[2],
          formatHint: 'Enter a fraction (e.g. 1/9).',
          hint: `Evaluate the positive fractional power first, then take its reciprocal.`,
          solution: `${item[0]}<sup>${item[1]}</sup> = <strong>${item[2]}</strong>.`
        };
      }
    }
  },
  {
    id: 'num-g6-fracidx', domain: 'Number', gradeNum: 6, gradeLabel: 'Grade 6', tier: 'higher',
    title: 'Unit Fractional Indices (a^(1/n))',
    syllabus: 'Evaluate square roots, cube roots, 4th roots, and 5th roots written as unit fractional indices.',
    generate() {
      const mode = pick(['sq', 'cube', 'high']);
      if (mode === 'sq') {
        const root = randInt(2, 15);
        const base = root * root;
        return {
          mode: 'free',
          prompt: `Evaluate <strong>${base}<sup>1/2</sup></strong>.`,
          expected: [String(root)], displayAnswer: String(root),
          formatHint: 'Enter a whole number.',
          hint: `a^(1/2) means √a.`,
          solution: `√${base} = <strong>${root}</strong>.`
        };
      } else if (mode === 'cube') {
        const root = randInt(2, 10);
        const base = root * root * root;
        return {
          mode: 'free',
          prompt: `Evaluate <strong>${base}<sup>1/3</sup></strong>.`,
          expected: [String(root)], displayAnswer: String(root),
          formatHint: 'Enter a whole number.',
          hint: `a^(1/3) means ∛a (the cube root of ${base}).`,
          solution: `∛${base} = <strong>${root}</strong>.`
        };
      } else {
        const item = pick([
          [16, '1/4', 2], [81, '1/4', 3], [256, '1/4', 4], [625, '1/4', 5],
          [32, '1/5', 2], [243, '1/5', 3], [64, '1/6', 2]
        ]);
        return {
          mode: 'free',
          prompt: `Evaluate <strong>${item[0]}<sup>${item[1]}</sup></strong>.`,
          expected: [String(item[2])], displayAnswer: String(item[2]),
          formatHint: 'Enter a whole number.',
          hint: `Find the number that raises to the power ${item[1].split('/')[1]} to give ${item[0]}.`,
          solution: `${item[2]}<sup>${item[1].split('/')[1]}</sup> = ${item[0]}, so ${item[0]}<sup>${item[1]}</sup> = <strong>${item[2]}</strong>.`
        };
      }
    }
  },
  {
    id: 'num-g6-recdec', domain: 'Number', gradeNum: 6, gradeLabel: 'Grade 6', tier: 'higher',
    title: 'Recurring Decimals to Fractions',
    syllabus: 'Convert pure and mixed recurring decimals into simplified fractions algebraically.',
    generate() {
      const mode = pick(['single', 'double', 'mixed1', 'mixed2']);
      const simp = (n, d) => { const g = gcd(n, d); return [n / g, d / g]; };

      if (mode === 'single') {
        const d = pick([1, 2, 3, 4, 5, 6, 7, 8]);
        const [n, den] = simp(d, 9);
        const ans = `${n}/${den}`;
        return {
          mode: 'free',
          strictFraction: true,
          prompt: `Convert the recurring decimal <strong>0.${d}${d}${d}${d}...</strong> (0.${d}̇) into a <strong>simplified fraction</strong>.`,
          expected: [ans], displayAnswer: ans,
          formatHint: 'Enter a simplified fraction (e.g. 2/3).',
          hint: `Let x = 0.${d}${d}${d}... Then 10x − x = ${d}, so 9x = ${d}.`,
          solution: `9x = ${d} ⇒ x = ${d}/9 = <strong>${ans}</strong>.`
        };
      } else if (mode === 'double') {
        const d1 = randInt(1, 8);
        let d2 = randInt(1, 9);
        while (d2 === d1) d2 = randInt(1, 9);
        const val = d1 * 10 + d2;
        const [n, den] = simp(val, 99);
        const ans = `${n}/${den}`;
        return {
          mode: 'free',
          strictFraction: true,
          prompt: `Convert <strong>0.${val}${val}${val}...</strong> (0.${d1}̇${d2}̇) into a <strong>simplified fraction</strong>.`,
          expected: [ans], displayAnswer: ans,
          formatHint: 'Enter a simplified fraction (e.g. 4/33).',
          hint: `Let x = 0.${val}${val}... Then 100x − x = ${val}, so 99x = ${val}.`,
          solution: `99x = ${val} ⇒ x = ${val}/99 = <strong>${ans}</strong>.`
        };
      } else if (mode === 'mixed1') {
        const a = randInt(1, 8);
        let b = randInt(1, 8);
        while (b === a) b = randInt(1, 8);
        const rawNum = (a * 10 + b) - a;
        const [n, den] = simp(rawNum, 90);
        const ans = `${n}/${den}`;
        return {
          mode: 'free',
          strictFraction: true,
          prompt: `Convert <strong>0.${a}${b}${b}${b}...</strong> (0.${a}${b}̇) into a <strong>simplified fraction</strong>.`,
          expected: [ans], displayAnswer: ans,
          formatHint: 'Enter a simplified fraction (e.g. 7/45).',
          hint: `10x = ${a}.${b}${b}${b}... and 100x = ${a}${b}.${b}${b}${b}... Subtract to get 90x = ${rawNum}.`,
          solution: `90x = ${rawNum} ⇒ x = ${rawNum}/90 = <strong>${ans}</strong>.`
        };
      } else {
        const a = randInt(1, 7);
        const b = randInt(1, 8);
        let c = randInt(1, 9);
        while (c === b) c = randInt(1, 9);
        const rawNum = (a * 100 + b * 10 + c) - a;
        const [n, den] = simp(rawNum, 990);
        const ans = `${n}/${den}`;
        return {
          mode: 'free',
          strictFraction: true,
          prompt: `Convert <strong>0.${a}${b}${c}${b}${c}${b}${c}...</strong> (0.${a}${b}̇${c}̇) into a <strong>simplified fraction</strong>.`,
          expected: [ans], displayAnswer: ans,
          formatHint: 'Enter a simplified fraction.',
          hint: `10x = ${a}.${b}${c}${b}${c}... and 1000x = ${a}${b}${c}.${b}${c}... Subtract to get 990x = ${rawNum}.`,
          solution: `990x = ${rawNum} ⇒ x = ${rawNum}/990 = <strong>${ans}</strong>.`
        };
      }
    }
  },
  {
    id: 'num-g6-dirprop', domain: 'Number', gradeNum: 6, gradeLabel: 'Grade 6', tier: 'higher',
    title: 'Direct Proportion (Linear, Squared, Cubed, Root)',
    syllabus: 'Solve direct proportion problems y ∝ x, y ∝ x², y ∝ x³, and y ∝ √x.',
    generate() {
      const mode = pick(['linear', 'squared', 'cubed', 'sqrt']);
      if (mode === 'linear') {
        const k = randInt(3, 12), x1 = randInt(2, 8);
        let x2 = randInt(3, 12);
        while (x2 === x1) x2 = randInt(3, 12);
        const y1 = k * x1, ans = k * x2;
        return {
          mode: 'free',
          prompt: `<strong>y</strong> is directly proportional to <strong>x</strong>. When x = ${x1}, y = ${y1}. Find y when <strong>x = ${x2}</strong>.`,
          expected: [String(ans)], displayAnswer: String(ans),
          formatHint: 'Enter a number.',
          hint: `k = ${y1} ÷ ${x1} = ${k}. Then y = ${k} × ${x2}.`,
          solution: `y = ${k}x ⇒ y = ${k}(${x2}) = <strong>${ans}</strong>.`
        };
      } else if (mode === 'squared') {
        const k = randInt(2, 7), x1 = randInt(2, 5);
        let x2 = randInt(2, 8);
        while (x2 === x1) x2 = randInt(2, 8);
        const y1 = k * x1 * x1, ans = k * x2 * x2;
        return {
          mode: 'free',
          prompt: `<strong>y</strong> is directly proportional to <strong>x<sup>2</sup></strong>. When x = ${x1}, y = ${y1}. Find y when <strong>x = ${x2}</strong>.`,
          expected: [String(ans)], displayAnswer: String(ans),
          formatHint: 'Enter a number.',
          hint: `k = ${y1} ÷ ${x1 * x1} = ${k}. Then y = ${k} × ${x2}².`,
          solution: `y = ${k}x² ⇒ y = ${k}(${x2}²) = <strong>${ans}</strong>.`
        };
      } else if (mode === 'cubed') {
        const k = pick([0.5, 1, 2, 3, 4, 5]);
        const x1 = pick([2, 3, 4]);
        let x2 = pick([2, 3, 4, 5]);
        while (x2 === x1) x2 = pick([2, 3, 4, 5]);
        const y1 = k * x1 * x1 * x1, ans = k * x2 * x2 * x2;
        return {
          mode: 'free',
          prompt: `<strong>y</strong> is directly proportional to <strong>x<sup>3</sup></strong>. When x = ${x1}, y = ${y1}. Find y when <strong>x = ${x2}</strong>.`,
          expected: [String(ans)], displayAnswer: String(ans),
          formatHint: 'Enter a number.',
          hint: `k = ${y1} ÷ ${x1 * x1 * x1} = ${k}. Then y = ${k} × ${x2}³.`,
          solution: `y = ${k}x³ ⇒ y = ${k}(${x2 * x2 * x2}) = <strong>${ans}</strong>.`
        };
      } else {
        const k = randInt(2, 9);
        const s1 = pick([2, 3, 4, 5]), s2 = pick([2, 3, 4, 5, 6, 7]);
        const r2 = s2 === s1 ? s1 + 2 : s2;
        const x1 = s1 * s1, x2 = r2 * r2;
        const y1 = k * s1, ans = k * r2;
        return {
          mode: 'free',
          prompt: `<strong>y</strong> is directly proportional to <strong>√x</strong>. When x = ${x1}, y = ${y1}. Find y when <strong>x = ${x2}</strong>.`,
          expected: [String(ans)], displayAnswer: String(ans),
          formatHint: 'Enter a number.',
          hint: `k = ${y1} ÷ √${x1} = ${k}. Then y = ${k} × √${x2}.`,
          solution: `y = ${k}√x ⇒ y = ${k} × ${r2} = <strong>${ans}</strong>.`
        };
      }
    }
  },
  {
    id: 'num-g6-invprop', domain: 'Number', gradeNum: 6, gradeLabel: 'Grade 6', tier: 'higher',
    title: 'Inverse Proportion (Linear, Squared, Root)',
    syllabus: 'Solve inverse proportion problems y ∝ 1/x, y ∝ 1/x², and y ∝ 1/√x with clean values.',
    generate() {
      const mode = pick(['linear', 'squared', 'sqrt']);
      if (mode === 'linear') {
        const k = pick([24, 36, 48, 60, 72, 96, 120]);
        const divs = [2, 3, 4, 6, 8, 12].filter(d => k % d === 0);
        const x1 = pick(divs);
        let x2 = pick(divs);
        while (x2 === x1) x2 = pick(divs);
        const y1 = k / x1, ans = k / x2;
        return {
          mode: 'free',
          prompt: `<strong>y</strong> is inversely proportional to <strong>x</strong>. When x = ${x1}, y = ${y1}. Find y when <strong>x = ${x2}</strong>.`,
          expected: [String(ans)], displayAnswer: String(ans),
          formatHint: 'Enter a number.',
          hint: `k = ${x1} × ${y1} = ${k}. Then y = ${k} ÷ ${x2}.`,
          solution: `y = ${k}/x ⇒ y = ${k} ÷ ${x2} = <strong>${ans}</strong>.`
        };
      } else if (mode === 'squared') {
        const item = pick([
          { k: 36, x1: 2, x2: 3 }, { k: 36, x1: 3, x2: 2 },
          { k: 72, x1: 2, x2: 3 }, { k: 72, x1: 3, x2: 6 },
          { k: 100, x1: 2, x2: 5 }, { k: 100, x1: 5, x2: 2 },
          { k: 144, x1: 2, x2: 4 }, { k: 144, x1: 3, x2: 4 }, { k: 144, x1: 4, x2: 6 },
          { k: 225, x1: 3, x2: 5 }, { k: 400, x1: 4, x2: 5 }, { k: 400, x1: 5, x2: 2 }
        ]);
        const y1 = item.k / (item.x1 * item.x1);
        const ans = item.k / (item.x2 * item.x2);
        return {
          mode: 'free',
          prompt: `<strong>y</strong> is inversely proportional to <strong>x<sup>2</sup></strong>. When x = ${item.x1}, y = ${y1}. Find y when <strong>x = ${item.x2}</strong>.`,
          expected: [String(ans)], displayAnswer: String(ans),
          formatHint: 'Enter a number.',
          hint: `k = ${y1} × ${item.x1}² = ${item.k}. Then y = ${item.k} ÷ ${item.x2}².`,
          solution: `y = ${item.k}/x² ⇒ y = ${item.k} ÷ ${item.x2 * item.x2} = <strong>${ans}</strong>.`
        };
      } else {
        const k = pick([12, 18, 24, 30, 36, 48, 60]);
        const roots = [2, 3, 4, 5, 6].filter(r => k % r === 0);
        const s1 = pick(roots);
        let s2 = pick(roots);
        while (s2 === s1) s2 = pick(roots);
        const x1 = s1 * s1, x2 = s2 * s2;
        const y1 = k / s1, ans = k / s2;
        return {
          mode: 'free',
          prompt: `<strong>y</strong> is inversely proportional to <strong>√x</strong>. When x = ${x1}, y = ${y1}. Find y when <strong>x = ${x2}</strong>.`,
          expected: [String(ans)], displayAnswer: String(ans),
          formatHint: 'Enter a number.',
          hint: `k = ${y1} × √${x1} = ${k}. Then y = ${k} ÷ √${x2}.`,
          solution: `y = ${k}/√x ⇒ y = ${k} ÷ ${s2} = <strong>${ans}</strong>.`
        };
      }
    }
  },

  // Grade 7 (Higher)
  {
    id: 'num-g7-surdsimp', domain: 'Number', gradeNum: 7, gradeLabel: 'Grade 7', tier: 'higher',
    title: 'Simplifying Surds',
    syllabus: 'Simplify √n into the form a√b by extracting the largest square factor.',
    generate() {
      const k = randInt(2, 9);
      const r = pick([2, 3, 5, 6, 7, 10]);
      const n = k * k * r;
      const ans = `${k}√${r}`;
      const mc = makeMC(ans, [
        `${k * k}√${r}`,
        `${r}√${k}`,
        `${k + 1}√${r}`
      ]);
      return {
        mode: 'mc',
        prompt: `Simplify <strong>√${n}</strong> fully.`,
        ...mc,
        hint: `Find the largest square factor of ${n}: ${n} = ${k * k} × ${r}.`,
        solution: `√${n} = √(${k * k} × ${r}) = √${k * k} × √${r} = <strong>${ans}</strong>.`
      };
    }
  },
  {
    id: 'num-g7-surdexp', domain: 'Number', gradeNum: 7, gradeLabel: 'Grade 7', tier: 'higher',
    title: 'Expanding Surd Brackets (Varied)',
    syllabus: 'Expand single brackets, squared surd brackets, difference of two squares, and double surd brackets.',
    generate() {
      const mode = pick(['single', 'sqPlus', 'sqMinus', 'dots', 'double']);
      if (mode === 'single') {
        const a = randInt(2, 5), b = pick([2, 3, 5, 7]), c = randInt(2, 7);
        const ans = `${a * b} + ${a * c}√${b}`;
        const mc = makeMC(ans, [`${a + b} + ${a * c}√${b}`, `${a * b} + ${a + c}√${b}`, `${a * b} - ${a * c}√${b}`]);
        return {
          mode: 'mc',
          prompt: `Expand and simplify: <strong>√${b}(${a}√${b} + ${a * c})</strong>`,
          ...mc,
          hint: `√${b} × √${b} = ${b}, so √${b} × ${a}√${b} = ${a * b}.`,
          solution: `${a * b} + ${a * c}√${b} = <strong>${ans}</strong>.`
        };
      } else if (mode === 'sqPlus') {
        const k = randInt(1, 6), r = pick([2, 3, 5, 7]);
        const constPart = k * k + r;
        const midCoeff = 2 * k;
        const ans = `${constPart} + ${midCoeff}√${r}`;
        const mc = makeMC(ans, [`${k * k - r} + ${midCoeff}√${r}`, `${constPart} + ${k}√${r}`, `${constPart} - ${midCoeff}√${r}`]);
        return {
          mode: 'mc',
          prompt: `Expand and simplify: <strong>(${k} + √${r})<sup>2</sup></strong>`,
          ...mc,
          hint: `(${k} + √${r})(${k} + √${r}) = ${k * k} + ${midCoeff}√${r} + ${r}.`,
          solution: `${k * k} + ${midCoeff}√${r} + ${r} = <strong>${ans}</strong>.`
        };
      } else if (mode === 'sqMinus') {
        const k = randInt(2, 6), r = pick([2, 3, 5, 7]);
        const constPart = k * k + r;
        const midCoeff = 2 * k;
        const ans = `${constPart} - ${midCoeff}√${r}`;
        const mc = makeMC(ans, [`${k * k - r} - ${midCoeff}√${r}`, `${constPart} + ${midCoeff}√${r}`, `${constPart} - ${k}√${r}`]);
        return {
          mode: 'mc',
          prompt: `Expand and simplify: <strong>(${k} − √${r})<sup>2</sup></strong>`,
          ...mc,
          hint: `Square ${k} (${k * k}), subtract twice the product (−${midCoeff}√${r}), and add (−√${r})² = +${r}.`,
          solution: `${k * k} − ${midCoeff}√${r} + ${r} = <strong>${ans}</strong>.`
        };
      } else if (mode === 'dots') {
        const a = randInt(2, 7), r = pick([2, 3, 5, 7, 11]);
        const ans = String(a * a - r);
        const mc = makeMC(ans, [String(a * a + r), `${a * a - r} + ${2 * a}√${r}`, String(a - r)]);
        return {
          mode: 'mc',
          prompt: `Expand and simplify: <strong>(${a} − √${r})(${a} + √${r})</strong>`,
          ...mc,
          hint: `The middle surd terms cancel: (${a})² − (√${r})² = ${a * a} − ${r}.`,
          solution: `${a * a} − ${r} = <strong>${ans}</strong>.`
        };
      } else {
        const r = pick([2, 3, 5, 7]);
        const m = randInt(2, 6), n = randInt(2, 6);
        const cSum = m * n + r;
        const sSum = m + n;
        const ans = `${cSum} + ${sSum}√${r}`;
        const mc = makeMC(ans, [`${m * n} + ${sSum}√${r}`, `${cSum} + ${m * n}√${r}`, `${cSum} - ${sSum}√${r}`]);
        return {
          mode: 'mc',
          prompt: `Expand and simplify: <strong>(${m} + √${r})(${n} + √${r})</strong>`,
          ...mc,
          hint: `Multiply each term: ${m}×${n} = ${m * n}, ${m}√${r} + ${n}√${r} = ${sSum}√${r}, and (√${r})² = ${r}.`,
          solution: `${m * n} + ${r} + ${sSum}√${r} = <strong>${ans}</strong>.`
        };
      }
    }
  },
  {
    id: 'num-g7-fracpow', domain: 'Number', gradeNum: 7, gradeLabel: 'Grade 7', tier: 'higher',
    title: 'Fractional Powers a^(m/n)',
    syllabus: 'Evaluate numbers raised to non-unit fractional indices across square, cube, 4th, 5th, and 6th roots.',
    generate() {
      const pool = [
        [4, 3, 2, 8], [4, 5, 2, 32], [9, 3, 2, 27], [16, 3, 2, 64], [25, 3, 2, 125],
        [36, 3, 2, 216], [49, 3, 2, 343], [100, 3, 2, 1000],
        [8, 2, 3, 4], [8, 4, 3, 16], [8, 5, 3, 32], [27, 2, 3, 9], [27, 4, 3, 81],
        [64, 2, 3, 16], [125, 2, 3, 25], [216, 2, 3, 36], [1000, 2, 3, 100],
        [16, 3, 4, 8], [81, 3, 4, 27], [256, 3, 4, 64], [625, 3, 4, 125],
        [32, 2, 5, 4], [32, 3, 5, 8], [32, 4, 5, 16], [243, 2, 5, 9], [64, 5, 6, 32]
      ];
      const [base, m, n, ans] = pick(pool);
      const rootVal = Math.round(Math.pow(base, 1 / n));
      return {
        mode: 'free',
        prompt: `Evaluate <strong>${base}<sup>${m}/${n}</sup></strong>.`,
        expected: [String(ans)], displayAnswer: String(ans),
        formatHint: 'Enter a whole number.',
        hint: `Take the ${n === 2 ? 'square' : n === 3 ? 'cube' : n + 'th'} root of ${base} (${rootVal}), then raise to the power ${m}.`,
        solution: `(${base}<sup>1/${n}</sup>)<sup>${m}</sup> = ${rootVal}<sup>${m}</sup> = <strong>${ans}</strong>.`
      };
    }
  },
  {
    id: 'num-g7-ubcalc', domain: 'Number', gradeNum: 7, gradeLabel: 'Grade 7', tier: 'higher',
    title: 'Upper & Lower Bound Calculations',
    syllabus: 'Calculate upper and lower bounds for sums, differences, products, and quotients of rounded measurements.',
    generate() {
      const mode = pick(['diff', 'sum', 'prod', 'quot']);
      if (mode === 'diff') {
        const a = randInt(40, 65), b = randInt(15, 28);
        const ans = (a + 0.5) - (b - 0.5);
        return {
          mode: 'free',
          prompt: `<strong>a = ${a}</strong> and <strong>b = ${b}</strong>, both rounded to the nearest whole number. Find the <strong>upper bound</strong> of <strong>a − b</strong>.`,
          expected: [String(ans)], displayAnswer: String(ans),
          formatHint: 'Enter a number.',
          hint: `UB(a) = ${a + 0.5} and LB(b) = ${b - 0.5}. Subtract them.`,
          solution: `${a + 0.5} − ${b - 0.5} = <strong>${ans}</strong>.`
        };
      } else if (mode === 'sum') {
        const a = randInt(20, 45), b = randInt(15, 35);
        const ans = (a - 0.5) + (b - 0.5);
        return {
          mode: 'free',
          prompt: `<strong>x = ${a}</strong> and <strong>y = ${b}</strong>, both rounded to the nearest whole number. Find the <strong>lower bound</strong> of <strong>x + y</strong>.`,
          expected: [String(ans)], displayAnswer: String(ans),
          formatHint: 'Enter a number.',
          hint: `LB(x) = ${a - 0.5} and LB(y) = ${b - 0.5}. Add them.`,
          solution: `${a - 0.5} + ${b - 0.5} = <strong>${ans}</strong>.`
        };
      } else if (mode === 'prod') {
        const w = randInt(8, 15), h = randInt(5, 10);
        const askUpper = Math.random() < 0.5;
        const ans = roundTo(askUpper ? (w + 0.5) * (h + 0.5) : (w - 0.5) * (h - 0.5), 2);
        return {
          mode: 'free',
          prompt: `A rectangle has length <strong>${w} cm</strong> and width <strong>${h} cm</strong>, each to the nearest cm. Find the <strong>${askUpper ? 'upper' : 'lower'} bound</strong> of its area.`,
          expected: [String(ans)], displayAnswer: `${ans} cm²`,
          formatHint: 'Enter a number in cm² (up to 2 d.p.).',
          hint: askUpper ? `${w + 0.5} × ${h + 0.5}.` : `${w - 0.5} × ${h - 0.5}.`,
          solution: `${askUpper ? (w + 0.5) + ' × ' + (h + 0.5) : (w - 0.5) + ' × ' + (h - 0.5)} = <strong>${ans} cm²</strong>.`
        };
      } else {
        const d = pick([80, 100, 120]), t = pick([10, 20, 25]);
        const askUpper = Math.random() < 0.5;
        const ans = roundTo(askUpper ? (d + 0.5) / (t - 0.5) : (d - 0.5) / (t + 0.5), 2);
        return {
          mode: 'free',
          prompt: `Speed = Distance ÷ Time. Distance = <strong>${d} m</strong> (nearest m) and Time = <strong>${t} s</strong> (nearest s). Find the <strong>${askUpper ? 'upper' : 'lower'} bound</strong> for speed to 2 d.p.`,
          expected: [String(ans)], displayAnswer: `${ans} m/s`, tol: 0.02,
          formatHint: 'Enter a number in m/s to 2 d.p.',
          hint: askUpper ? `${d + 0.5} ÷ ${t - 0.5}.` : `${d - 0.5} ÷ ${t + 0.5}.`,
          solution: `${askUpper ? (d + 0.5) + ' ÷ ' + (t - 0.5) : (d - 0.5) + ' ÷ ' + (t + 0.5)} = <strong>${ans} m/s</strong>.`
        };
      }
    }
  },

  // Grade 8 (Higher)
  {
    id: 'num-g8-rat', domain: 'Number', gradeNum: 8, gradeLabel: 'Grade 8', tier: 'higher',
    title: 'Rationalising Single Surd Denominators',
    syllabus: 'Rationalise fractions of the form a / √b and a / (c√b), simplifying fully.',
    generate() {
      const mode = pick(['exactCancel', 'fractionSimp']);
      const k = pick([2, 3, 5, 7, 11]);
      if (mode === 'exactCancel') {
        const mult = randInt(2, 7);
        const num = k * mult;
        const ans = `${mult}√${k}`;
        const mc = makeMC(ans, [`${num}√${k}`, `√${k}/${mult}`, `${mult}√${k + 1}`]);
        return {
          mode: 'mc',
          prompt: `Rationalise the denominator and simplify: <strong>${num} / √${k}</strong>`,
          ...mc,
          hint: `Multiply numerator and denominator by √${k}, then divide ${num} by ${k}.`,
          solution: `(${num}√${k}) / ${k} = <strong>${ans}</strong>.`
        };
      } else {
        let num = randInt(2, 12);
        while (num % k === 0) num = randInt(2, 12);
        const g = gcd(num, k);
        const sNum = num / g, sDen = k / g;
        const ans = `${sNum === 1 ? '' : sNum}√${k}/${sDen}`;
        const mc = makeMC(ans, [
          `${num}√${k}`,
          `${sDen}√${k}/${sNum}`,
          `${sNum}√${sDen}/${k}`
        ]);
        return {
          mode: 'mc',
          prompt: `Rationalise the denominator and simplify: <strong>${num} / √${k}</strong>`,
          ...mc,
          hint: `Multiply top and bottom by √${k} to get (${num}√${k}) / ${k}.`,
          solution: `(${num}√${k}) / ${k} = <strong>${ans}</strong>.`
        };
      }
    }
  },
  {
    id: 'num-g8-boundprod', domain: 'Number', gradeNum: 8, gradeLabel: 'Grade 8', tier: 'higher',
    title: 'Bounds of Products (Varied Precision & Contexts)',
    syllabus: 'Find upper and lower bounds of products with varied rounding accuracies (nearest integer, 1 d.p., nearest 10).',
    generate() {
      const ctx = pick([
        { name: 'area of a rectangle', q1: 'length', q2: 'width', u1: 'cm', u2: 'cm', uOut: 'cm²', prec: 0.5, precTxt: 'nearest cm' },
        { name: 'distance travelled (Distance = Speed × Time)', q1: 'speed', q2: 'time', u1: 'm/s', u2: 's', uOut: 'm', prec: 0.5, precTxt: 'nearest whole unit' },
        { name: 'area of a rectangular garden', q1: 'length', q2: 'width', u1: 'm', u2: 'm', uOut: 'm²', prec: 0.05, precTxt: '1 decimal place' }
      ]);
      const askUpper = Math.random() < 0.5;
      const a = ctx.prec === 0.05 ? roundTo(randInt(42, 148) / 10, 1) : randInt(7, 24);
      const b = ctx.prec === 0.05 ? roundTo(randInt(31, 98) / 10, 1) : randInt(5, 18);
      const aBound = roundTo(askUpper ? a + ctx.prec : a - ctx.prec, 3);
      const bBound = roundTo(askUpper ? b + ctx.prec : b - ctx.prec, 3);
      const ans = roundTo(aBound * bBound, 2);
      return {
        mode: 'free',
        prompt: `Find the <strong>${askUpper ? 'upper' : 'lower'} bound</strong> of the ${ctx.name} given ${ctx.q1} = <strong>${a} ${ctx.u1}</strong> and ${ctx.q2} = <strong>${b} ${ctx.u2}</strong> (both rounded to the ${ctx.precTxt}). Give your answer to <strong>2 d.p.</strong> if needed.`,
        expected: [String(ans), ans.toFixed(2)], displayAnswer: `${ans} ${ctx.uOut}`, tol: 0.02,
        formatHint: `Enter a number in ${ctx.uOut} (up to 2 d.p.).`,
        hint: `Use ${aBound} × ${bBound}.`,
        solution: `${aBound} × ${bBound} = <strong>${ans} ${ctx.uOut}</strong>.`
      };
    }
  },
  {
    id: 'num-g8-bounddiv', domain: 'Number', gradeNum: 8, gradeLabel: 'Grade 8', tier: 'higher',
    title: 'Bounds of Quotients (Speed, Density, Pressure)',
    syllabus: 'Calculate upper and lower bounds of quotients using UB/LB and LB/UB across varied contexts and rounding accuracies.',
    generate() {
      const ctx = pick([
        { formula: 'Speed = Distance ÷ Time', nName: 'Distance', dName: 'Time', nU: 'm', dU: 's', outU: 'm/s', nVals: [60, 80, 100, 120, 150, 200, 250], dVals: [8, 10, 12, 15, 20, 25], precN: 0.5, precD: 0.5, pTxtN: 'nearest m', pTxtD: 'nearest s' },
        { formula: 'Density = Mass ÷ Volume', nName: 'Mass', dName: 'Volume', nU: 'g', dU: 'cm³', outU: 'g/cm³', nVals: [120, 180, 240, 300, 450, 500], dVals: [20, 25, 40, 50, 60, 80], precN: 5, precD: 0.5, pTxtN: 'nearest 10 g', pTxtD: 'nearest cm³' },
        { formula: 'Pressure = Force ÷ Area', nName: 'Force', dName: 'Area', nU: 'N', dU: 'm²', outU: 'N/m²', nVals: [100, 150, 200, 320, 400], dVals: [4, 5, 8, 10, 16], precN: 5, precD: 0.5, pTxtN: 'nearest 10 N', pTxtD: 'nearest m²' }
      ]);
      const askUpper = Math.random() < 0.5;
      const nVal = pick(ctx.nVals), dVal = pick(ctx.dVals);
      const nBound = askUpper ? nVal + ctx.precN : nVal - ctx.precN;
      const dBound = askUpper ? dVal - ctx.precD : dVal + ctx.precD;
      const ans = roundTo(nBound / dBound, 2);
      return {
        mode: 'free',
        prompt: `${ctx.formula}. Given ${ctx.nName} = <strong>${nVal} ${ctx.nU}</strong> (${ctx.pTxtN}) and ${ctx.dName} = <strong>${dVal} ${ctx.dU}</strong> (${ctx.pTxtD}), find the <strong>${askUpper ? 'upper' : 'lower'} bound</strong> to <strong>2 d.p.</strong>`,
        expected: [String(ans), ans.toFixed(2)], displayAnswer: `${ans} ${ctx.outU}`, tol: 0.02,
        formatHint: `Enter a number in ${ctx.outU} to 2 d.p.`,
        hint: `${askUpper ? 'UB ÷ LB' : 'LB ÷ UB'} = ${nBound} ÷ ${dBound}.`,
        solution: `${nBound} ÷ ${dBound} = <strong>${ans} ${ctx.outU}</strong>.`
      };
    }
  },

  // Grade 9 (Higher)
  {
    id: 'num-g9-conj', domain: 'Number', gradeNum: 9, gradeLabel: 'Grade 9', tier: 'higher',
    title: 'Rationalising Conjugate Surds',
    syllabus: 'Rationalise denominators of the form a ± √b using conjugates and simplify fully.',
    generate() {
      const b = pick([2, 3, 5, 6, 7]);
      const minA = Math.ceil(Math.sqrt(b + 2));
      const a = randInt(minA, minA + 3);
      const diff = a * a - b;
      const isMinus = Math.random() < 0.5;
      const mult = pick([1, 2, 3]);
      const num = diff * mult;
      const conjSign = isMinus ? '+' : '-';
      const origSign = isMinus ? '−' : '+';
      const ans = mult === 1 ? `${a} ${conjSign} √${b}` : `${mult * a} ${conjSign} ${mult}√${b}`;
      const oppSign = isMinus ? '-' : '+';
      const mc = makeMC(ans, [
        mult === 1 ? `${a} ${oppSign} √${b}` : `${mult * a} ${oppSign} ${mult}√${b}`,
        `(${a} ${conjSign} √${b})/${diff}`,
        `${a * mult} ${conjSign} √${b}`
      ]);
      return {
        mode: 'mc',
        prompt: `Rationalise and simplify: <strong>${num} / (${a} ${origSign} √${b})</strong>`,
        ...mc,
        hint: `Multiply top and bottom by (${a} ${conjSign} √${b}). The denominator becomes ${a}² − ${b} = ${diff}.`,
        solution: `${num}(${a} ${conjSign} √${b}) / ${diff} = ${mult === 1 ? '' : mult + '('}${a} ${conjSign} √${b}${mult === 1 ? '' : ')'} = <strong>${ans}</strong>.`
      };
    }
  },
  {
    id: 'num-g9-surddiff', domain: 'Number', gradeNum: 9, gradeLabel: 'Grade 9', tier: 'higher',
    title: 'Adding & Subtracting Surds',
    syllabus: 'Simplify surds to like terms before adding or subtracting (2- and 3-term expressions).',
    generate() {
      const r = pick([2, 3, 5, 6, 7]);
      const isAdd = Math.random() < 0.5;
      const p = randInt(3, 8);
      const q = randInt(2, isAdd ? 6 : p - 1);
      const n1 = p * p * r, n2 = q * q * r;
      const resCoeff = isAdd ? p + q : p - q;
      const ans = resCoeff === 1 ? `√${r}` : `${resCoeff}√${r}`;
      const wrong1 = `√${isAdd ? n1 + n2 : n1 - n2}`;
      const wrong2 = `${isAdd ? Math.abs(p - q) || p + q + 1 : p + q}√${r}`;
      const wrong3 = `${resCoeff + 2}√${r}`;
      const mc = makeMC(ans, [wrong1, wrong2, wrong3]);
      return {
        mode: 'mc',
        prompt: `Simplify <strong>√${n1} ${isAdd ? '+' : '−'} √${n2}</strong>.`,
        ...mc,
        hint: `√${n1} = ${p}√${r} and √${n2} = ${q}√${r}.`,
        solution: `${p}√${r} ${isAdd ? '+' : '−'} ${q}√${r} = <strong>${ans}</strong>.`
      };
    }
  },
  {
    id: 'num-g9-expeq', domain: 'Number', gradeNum: 9, gradeLabel: 'Grade 9', tier: 'higher',
    title: 'Exponential Equations (Matching Bases)',
    syllabus: 'Solve exponential equations across varied bases, negative powers, and linear exponents.',
    generate() {
      const mode = pick(['basic', 'linearExp', 'reciprocal']);
      const basePairs = [
        [2, 4, 2], [2, 8, 3], [2, 16, 4], [2, 32, 5],
        [3, 9, 2], [3, 27, 3], [3, 81, 4],
        [5, 25, 2], [5, 125, 3], [4, 16, 2], [4, 64, 3]
      ];
      const [b, big, p] = pick(basePairs);
      const k = randInt(2, 5);

      if (mode === 'basic') {
        const ans = p * k;
        return {
          mode: 'free',
          prompt: `Solve for x: <strong>${b}<sup>x</sup> = ${big}<sup>${k}</sup></strong>`,
          expected: [String(ans)], displayAnswer: String(ans),
          formatHint: 'Enter a whole number.',
          hint: `${big} = ${b}^${p}, so ${big}^${k} = (${b}^${p})^${k} = ${b}^${ans}.`,
          solution: `${b}<sup>x</sup> = ${b}<sup>${ans}</sup> ⇒ x = <strong>${ans}</strong>.`
        };
      } else if (mode === 'linearExp') {
        const c = randInt(1, 5);
        const ans = p * k - c;
        return {
          mode: 'free',
          prompt: `Solve for x: <strong>${b}<sup>x + ${c}</sup> = ${big}<sup>${k}</sup></strong>`,
          expected: [String(ans)], displayAnswer: String(ans),
          formatHint: 'Enter an integer.',
          hint: `Rewrite RHS as ${b}^${p * k}, then solve x + ${c} = ${p * k}.`,
          solution: `x + ${c} = ${p * k} ⇒ x = <strong>${ans}</strong>.`
        };
      } else {
        const ans = -p * k;
        return {
          mode: 'free',
          prompt: `Solve for x: <strong>${b}<sup>x</sup> = 1 / ${big}<sup>${k}</sup></strong>`,
          expected: [String(ans)], displayAnswer: String(ans),
          formatHint: 'Enter a negative integer.',
          hint: `1 / ${big}^${k} = ${big}^(−${k}) = (${b}^${p})^(−${k}).`,
          solution: `${b}<sup>x</sup> = ${b}<sup>${ans}</sup> ⇒ x = <strong>${ans}</strong>.`
        };
      }
    }
  },

  // =======================================================================
  // 2. ALGEBRA (MAGIC) — 25 INDIVIDUAL LEARNING OBJECTIVES
  // =======================================================================
  // Grade 1–2
  {
    id: 'alg-g2-like', domain: 'Algebra', gradeNum: 2, gradeLabel: 'Grade 1–2', tier: 'foundation',
    title: 'Collecting Like Terms',
    syllabus: 'Simplify algebraic expressions by combining positive and negative like terms.',
    generate() {
      const a = randInt(3, 9);
      let c = pick([-6, -5, -4, -3, -2, 2, 3, 4, 5]);
      while (a + c === 0 || a - c === 0) c = pick([-6, -5, -4, -3, -2, 2, 3, 4, 5]);
      const b = pick([-7, -5, -4, -3, -2, 2, 3, 4, 5, 7]);
      let d = pick([-6, -4, -3, -2, 2, 3, 4, 6]);
      while (b + d === 0 || b - d === 0) d = pick([-6, -4, -3, -2, 2, 3, 4, 6]);

      const fmtTerm = (coef, v, isFirst) => {
        const absC = Math.abs(coef);
        const body = absC === 1 ? v : `${absC}${v}`;
        if (isFirst) return coef < 0 ? `-${body}` : body;
        return coef < 0 ? `- ${body}` : `+ ${body}`;
      };

      const expr = `${fmtTerm(a, 'x', true)} ${fmtTerm(b, 'y', false)} ${fmtTerm(c, 'x', false)} ${fmtTerm(d, 'y', false)}`;
      const rx = a + c, ry = b + d;
      const ans = `${fmtTerm(rx, 'x', true)} ${fmtTerm(ry, 'y', false)}`;
      const dist1 = `${fmtTerm(a - c, 'x', true)} ${fmtTerm(ry, 'y', false)}`;
      const dist2 = `${fmtTerm(rx, 'x', true)} ${fmtTerm(b - d, 'y', false)}`;
      const dist3 = `${fmtTerm(rx + ry === 0 ? rx + 2 : rx + ry, 'xy', true)}`;
      const mc = makeMC(ans, [dist1, dist2, dist3]);

      return {
        mode: 'mc',
        prompt: `Simplify by collecting like terms: <strong>${expr}</strong>`,
        ...mc,
        hint: 'Collect x terms together and y terms together, keeping the + or − sign in front of each term.',
        solution: `x terms: ${a}x ${fmtSign(c)}x = ${rx}x. y terms: ${b}y ${fmtSign(d)}y = ${ry}y. Simplified: <strong>${ans}</strong>.`
      };
    }
  },
  {
    id: 'alg-g2-sub', domain: 'Algebra', gradeNum: 2, gradeLabel: 'Grade 1–2', tier: 'foundation',
    title: 'Substitution into Expressions',
    syllabus: 'Substitute positive and negative integers into one- and two-variable expressions.',
    generate() {
      const type = randInt(0, 1);
      if (type === 0) {
        const a = randInt(2, 6);
        const b = pick([-9, -7, -5, -3, 4, 6, 8, 10]);
        const x = randInt(-6, -1);
        const ans = a * x + b;
        return {
          mode: 'free',
          prompt: `Find the value of <strong>${a}x ${fmtSign(b)}</strong> when <strong>x = ${x}</strong>.`,
          expected: [String(ans)], displayAnswer: String(ans),
          formatHint: 'Enter an integer (include − if negative).',
          hint: `Calculate ${a} × (${x}) = ${a * x}, then ${b >= 0 ? 'add ' + b : 'subtract ' + Math.abs(b)}.`,
          solution: `${a}(${x}) ${fmtSign(b)} = ${a * x} ${fmtSign(b)} = <strong>${ans}</strong>.`
        };
      } else {
        const a = randInt(2, 5), b = pick([-4, -3, -2, 2, 3, 4]);
        const x = pick([-4, -3, -2, 2, 3, 4, 5]);
        const y = pick([-5, -3, -2, 2, 3, 4]);
        const ans = a * x + b * y;
        const bStr = b > 0 ? `+ ${b}y` : `− ${Math.abs(b)}y`;
        return {
          mode: 'free',
          prompt: `Find the value of <strong>${a}x ${bStr}</strong> when <strong>x = ${x}</strong> and <strong>y = ${y}</strong>.`,
          expected: [String(ans)], displayAnswer: String(ans),
          formatHint: 'Enter an integer (include − if negative).',
          hint: `${a}(${x}) = ${a * x} and ${b}(${y}) = ${b * y}.`,
          solution: `${a}(${x}) ${fmtSign(b * y)} = ${a * x} ${fmtSign(b * y)} = <strong>${ans}</strong>.`
        };
      }
    }
  },
  {
    id: 'alg-g2-onestep', domain: 'Algebra', gradeNum: 2, gradeLabel: 'Grade 1–2', tier: 'foundation',
    title: 'One-Step Linear Equations',
    syllabus: 'Solve one-step equations involving addition, subtraction, multiplication, and division.',
    generate() {
      const op = randInt(0, 3);
      if (op === 0) {
        const x = randInt(2, 18), a = randInt(3, 15);
        const b = x + a;
        return {
          mode: 'free',
          prompt: `Solve for x: <strong>x + ${a} = ${b}</strong>`,
          expected: [String(x)], displayAnswer: String(x),
          formatHint: 'Enter the value of x.',
          hint: `${b} − ${a}.`,
          solution: `x = ${b} − ${a} = <strong>${x}</strong>.`
        };
      } else if (op === 1) {
        const a = randInt(3, 14), b = randInt(2, 16);
        const x = a + b;
        return {
          mode: 'free',
          prompt: `Solve for x: <strong>x − ${a} = ${b}</strong>`,
          expected: [String(x)], displayAnswer: String(x),
          formatHint: 'Enter the value of x.',
          hint: `${b} + ${a}.`,
          solution: `x = ${b} + ${a} = <strong>${x}</strong>.`
        };
      } else if (op === 2) {
        const k = randInt(2, 9), x = randInt(2, 12);
        return {
          mode: 'free',
          prompt: `Solve for x: <strong>${k}x = ${k * x}</strong>`,
          expected: [String(x)], displayAnswer: String(x),
          formatHint: 'Enter the value of x.',
          hint: `${k * x} ÷ ${k}.`,
          solution: `x = ${k * x} ÷ ${k} = <strong>${x}</strong>.`
        };
      } else {
        const k = randInt(2, 8), b = randInt(2, 10);
        const x = k * b;
        return {
          mode: 'free',
          prompt: `Solve for x: <strong>x ÷ ${k} = ${b}</strong>`,
          expected: [String(x)], displayAnswer: String(x),
          formatHint: 'Enter the value of x.',
          hint: `${b} × ${k}.`,
          solution: `x = ${b} × ${k} = <strong>${x}</strong>.`
        };
      }
    }
  },

  // Grade 3
  {
    id: 'alg-g3-expand', domain: 'Algebra', gradeNum: 3, gradeLabel: 'Grade 3', tier: 'foundation',
    title: 'Expanding Single Brackets',
    syllabus: 'Expand single brackets with constants or variables outside, including indices.',
    generate() {
      const type = pick(['const', 'varOnly', 'coeffVar', 'cubic']);
      const sign = pick(['+', '−']);
      const sOp = sign === '+' ? '+' : '-';
      const oppOp = sign === '+' ? '-' : '+';

      if (type === 'varOnly') {
        const a = randInt(2, 6), b = randInt(2, 9);
        const ans = `${a}x² ${sOp} ${b}x`;
        const mc = makeMC(ans, [`${a}x ${sOp} ${b}x`, `${a}x² ${sOp} ${b}`, `${a}x² ${oppOp} ${b}x`]);
        return {
          mode: 'mc',
          prompt: `Expand: <strong>x(${a}x ${sign} ${b})</strong>`,
          ...mc,
          hint: `Multiply each term by x. Remember x × x = x².`,
          solution: `x × ${a}x ${sign} x × ${b} = <strong>${ans}</strong>.`
        };
      }
      if (type === 'coeffVar') {
        const k = randInt(2, 5), a = randInt(2, 5), b = randInt(2, 7);
        const ans = `${k * a}x² ${sOp} ${k * b}x`;
        const mc = makeMC(ans, [`${k * a}x ${sOp} ${k * b}x`, `${k * a}x² ${sOp} ${b}x`, `${k + a}x² ${sOp} ${k * b}x`]);
        return {
          mode: 'mc',
          prompt: `Expand: <strong>${k}x(${a}x ${sign} ${b})</strong>`,
          ...mc,
          hint: `Multiply coefficients and add indices: ${k}x × ${a}x = ${k * a}x².`,
          solution: `${k}x × ${a}x ${sign} ${k}x × ${b} = <strong>${ans}</strong>.`
        };
      }
      if (type === 'cubic') {
        const k = randInt(2, 4), a = randInt(2, 5), b = randInt(1, 6);
        const ans = `${k * a}x³ ${sOp} ${k * b}x`;
        const mc = makeMC(ans, [`${k * a}x² ${sOp} ${k * b}x`, `${k * a}x³ ${sOp} ${b}x`, `${k + a}x³ ${sOp} ${k * b}x`]);
        return {
          mode: 'mc',
          prompt: `Expand: <strong>${k}x(${a}x<sup>2</sup> ${sign} ${b})</strong>`,
          ...mc,
          hint: `Remember x × x² = x³.`,
          solution: `${k}x × ${a}x² ${sign} ${k}x × ${b} = <strong>${ans}</strong>.`
        };
      }
      const k = randInt(2, 6), a = k === 2 ? pick([3, 4, 5]) : randInt(2, 5), b = randInt(1, 7);
      const ans = `${k * a}x ${sOp} ${k * b}`;
      const mc = makeMC(ans, [`${k * a}x ${sOp} ${b}`, `${k + a}x ${sOp} ${k * b}`, `${k * a}x ${oppOp} ${k * b}`]);
      return {
        mode: 'mc',
        prompt: `Expand: <strong>${k}(${a}x ${sign} ${b})</strong>`,
        ...mc,
        hint: `Multiply both terms inside the bracket by ${k}.`,
        solution: `${k} × ${a}x ${sign} ${k} × ${b} = <strong>${ans}</strong>.`
      };
    }
  },
  {
    id: 'alg-g3-solve', domain: 'Algebra', gradeNum: 3, gradeLabel: 'Grade 3', tier: 'foundation',
    title: 'Two-Step Linear Equations',
    syllabus: 'Solve varied two-step linear equations including fractions, brackets, and negative x terms.',
    generate() {
      const type = pick(['ax+b', 'ax-b', 'divAdd', 'fracNum', 'bracket', 'subAx']);
      if (type === 'ax+b') {
        const a = randInt(2, 6), x = randInt(2, 9), b = randInt(3, 12);
        const rhs = a * x + b;
        return {
          mode: 'free',
          prompt: `Solve for x: <strong>${a}x + ${b} = ${rhs}</strong>`,
          expected: [String(x)], displayAnswer: String(x),
          formatHint: 'Enter the value of x.',
          hint: `Subtract ${b} from both sides, then divide by ${a}.`,
          solution: `${a}x = ${rhs - b} ⇒ x = <strong>${x}</strong>.`
        };
      }
      if (type === 'ax-b') {
        const a = randInt(2, 6), x = randInt(2, 9), b = randInt(3, 12);
        const rhs = a * x - b;
        return {
          mode: 'free',
          prompt: `Solve for x: <strong>${a}x − ${b} = ${rhs}</strong>`,
          expected: [String(x)], displayAnswer: String(x),
          formatHint: 'Enter the value of x.',
          hint: `Add ${b} to both sides, then divide by ${a}.`,
          solution: `${a}x = ${rhs + b} ⇒ x = <strong>${x}</strong>.`
        };
      }
      if (type === 'divAdd') {
        const a = randInt(2, 5), q = randInt(2, 8), b = randInt(2, 9);
        const x = a * q;
        const isSub = Math.random() < 0.5;
        const rhs = isSub ? (q - b) : (q + b);
        return {
          mode: 'free',
          prompt: `Solve for x: <strong>x/${a} ${isSub ? '−' : '+'} ${b} = ${rhs}</strong>`,
          expected: [String(x)], displayAnswer: String(x),
          formatHint: 'Enter the value of x.',
          hint: `${isSub ? 'Add' : 'Subtract'} ${b} ${isSub ? 'to' : 'from'} both sides to get x/${a} = ${q}, then multiply by ${a}.`,
          solution: `x/${a} = ${q} ⇒ x = ${q} × ${a} = <strong>${x}</strong>.`
        };
      }
      if (type === 'fracNum') {
        const a = randInt(2, 5), rhs = randInt(3, 9), b = randInt(2, 8);
        const isSub = Math.random() < 0.5;
        const x = isSub ? (a * rhs + b) : (a * rhs - b);
        return {
          mode: 'free',
          prompt: `Solve for x: <strong>(x ${isSub ? '−' : '+'} ${b}) / ${a} = ${rhs}</strong>`,
          expected: [String(x)], displayAnswer: String(x),
          formatHint: 'Enter the value of x.',
          hint: `Multiply both sides by ${a} to get x ${isSub ? '−' : '+'} ${b} = ${a * rhs}.`,
          solution: `x ${isSub ? '−' : '+'} ${b} = ${a * rhs} ⇒ x = <strong>${x}</strong>.`
        };
      }
      if (type === 'bracket') {
        const a = randInt(2, 6), x = randInt(2, 9), b = randInt(2, 7);
        const isSub = Math.random() < 0.5 && x > b;
        const rhs = isSub ? a * (x - b) : a * (x + b);
        return {
          mode: 'free',
          prompt: `Solve for x: <strong>${a}(x ${isSub ? '−' : '+'} ${b}) = ${rhs}</strong>`,
          expected: [String(x)], displayAnswer: String(x),
          formatHint: 'Enter the value of x.',
          hint: `Divide by ${a}: x ${isSub ? '−' : '+'} ${b} = ${rhs / a}.`,
          solution: `x ${isSub ? '−' : '+'} ${b} = ${rhs / a} ⇒ x = <strong>${x}</strong>.`
        };
      }
      const a = randInt(2, 5), x = randInt(2, 7), b = randInt(2, 12);
      const c = b + a * x;
      return {
        mode: 'free',
        prompt: `Solve for x: <strong>${c} − ${a}x = ${b}</strong>`,
        expected: [String(x)], displayAnswer: String(x),
        formatHint: 'Enter the value of x.',
        hint: `Subtract ${b} from ${c}: ${a}x = ${c - b}.`,
        solution: `${a}x = ${c} − ${b} = ${c - b} ⇒ x = <strong>${x}</strong>.`
      };
    }
  },
  {
    id: 'alg-g3-nth', domain: 'Algebra', gradeNum: 3, gradeLabel: 'Grade 3', tier: 'foundation',
    title: 'nth Term of Linear Sequences',
    syllabus: 'Generate the nth term rule for increasing and decreasing arithmetic sequences.',
    generate() {
      const decreasing = Math.random() < 0.5;
      if (decreasing) {
        const d = randInt(2, 6);
        const first = randInt(16, 32);
        const c = first + d;
        const seq = [1, 2, 3, 4].map(n => c - d * n).join(', ');
        const ans = `${c} - ${d}n`;
        const mc = makeMC(ans, [`${first} - ${d}n`, `${d}n + ${c}`, `${c} + ${d}n`]);
        return {
          mode: 'mc',
          prompt: `Find the <strong>nth term</strong> of the decreasing sequence: <strong>${seq}, ...</strong>`,
          ...mc,
          hint: `Common difference is −${d}. Find the 0th term by adding ${d} to ${first}.`,
          solution: `Difference = −${d}, 0th term = ${first} + ${d} = ${c}, so nth term = <strong>${ans}</strong>.`
        };
      }
      const d = randInt(3, 7);
      const c = pick([-4, -3, -2, -1, 1, 2, 3, 4, 5, 6]);
      const seq = [1, 2, 3, 4].map(n => d * n + c).join(', ');
      const ans = c > 0 ? `${d}n + ${c}` : `${d}n - ${Math.abs(c)}`;
      const opp = c > 0 ? `${d}n - ${c}` : `${d}n + ${Math.abs(c)}`;
      const mc = makeMC(ans, [opp, `${d}n + ${d + c}`, `${d + 1}n ${c > 0 ? '+' : '-'} ${Math.abs(c)}`]);
      return {
        mode: 'mc',
        prompt: `Find the <strong>nth term</strong> of the linear sequence: <strong>${seq}, ...</strong>`,
        ...mc,
        hint: `Common difference is +${d}, so it starts with ${d}n. Subtract ${d} from the 1st term to get the 0th term.`,
        solution: `Difference = +${d}, 0th term = ${c}, so nth term = <strong>${ans}</strong>.`
      };
    }
  },

  // Grade 4
  {
    id: 'alg-g4-ineq', domain: 'Algebra', gradeNum: 4, gradeLabel: 'Grade 4', tier: 'foundation',
    title: 'Solving Linear Inequalities',
    syllabus: 'Solve linear inequalities including subtraction and reversing the sign when dividing by a negative.',
    generate() {
      const type = randInt(0, 2);
      if (type === 0) {
        const a = randInt(2, 6), xVal = randInt(-3, 6);
        const b = randInt(5, 18);
        const c = b - a * xVal;
        const ops = [
          { sym: '<', flipped: '>' },
          { sym: '>', flipped: '<' },
          { sym: '≤', flipped: '≥' },
          { sym: '≥', flipped: '≤' }
        ];
        const op = pick(ops);
        const ans = `x ${op.flipped} ${xVal}`;
        const mc = makeMC(ans, [
          `x ${op.sym} ${xVal}`,
          `x ${op.flipped} ${-xVal}`,
          `x ${op.sym} ${xVal + 1}`
        ]);
        return {
          mode: 'mc',
          prompt: `Solve the inequality: <strong>${b} − ${a}x ${op.sym} ${c}</strong>`,
          ...mc,
          hint: `Subtract ${b} from both sides, then divide by −${a} and flip the inequality sign.`,
          solution: `−${a}x ${op.sym} ${c - b} ⇒ dividing by −${a} flips the sign: <strong>${ans}</strong>.`
        };
      }
      if (type === 1) {
        const a = randInt(2, 7), xVal = randInt(2, 9), b = randInt(3, 12);
        const c = a * xVal - b;
        const sym = pick(['<', '>', '≤', '≥']);
        const ans = `x ${sym} ${xVal}`;
        const mc = makeMC(ans, [
          `x ${sym} ${xVal - 1}`,
          `x ${sym === '<' ? '>' : '<'} ${xVal}`,
          `x ${sym} ${Math.round((c - b) / a)}`
        ]);
        return {
          mode: 'mc',
          prompt: `Solve the inequality: <strong>${a}x − ${b} ${sym} ${c}</strong>`,
          ...mc,
          hint: `Add ${b} to both sides, then divide by ${a}.`,
          solution: `${a}x ${sym} ${c + b} ⇒ <strong>${ans}</strong>.`
        };
      }
      const a = randInt(2, 6), xVal = randInt(-4, 7), b = randInt(4, 15);
      const c = a * xVal + b;
      const sym = pick(['<', '>', '≤', '≥']);
      const ans = `x ${sym} ${xVal}`;
      const mc = makeMC(ans, [
        `x ${sym} ${xVal + 2}`,
        `x ${sym === '<' ? '>' : '<'} ${xVal}`,
        `x ${sym} ${-xVal}`
      ]);
      return {
        mode: 'mc',
        prompt: `Solve the inequality: <strong>${a}x + ${b} ${sym} ${c}</strong>`,
        ...mc,
        hint: `Subtract ${b} from both sides, then divide by ${a}.`,
        solution: `${a}x ${sym} ${c - b} ⇒ <strong>${ans}</strong>.`
      };
    }
  },
  {
    id: 'alg-g4-subject', domain: 'Algebra', gradeNum: 4, gradeLabel: 'Grade 4', tier: 'foundation',
    title: 'Changing the Subject of a Formula',
    syllabus: 'Rearrange formulas involving fractions, brackets, squares, roots, and negative terms.',
    generate() {
      const type = randInt(0, 5);
      if (type === 0) {
        const a = randInt(2, 11), b = randInt(2, 8);
        const isSub = Math.random() < 0.5;
        const ans = isSub ? `x = ${b}y + ${a}` : `x = ${b}y − ${a}`;
        const mc = makeMC(ans, [isSub ? `x = ${b}y − ${a}` : `x = ${b}y + ${a}`, `x = (y ${isSub ? '+' : '−'} ${a}) / ${b}`, `x = ${b}(y ${isSub ? '+' : '−'} ${a})`]);
        return {
          mode: 'mc',
          prompt: `Make <strong>x</strong> the subject of <strong>y = (x ${isSub ? '−' : '+'} ${a}) / ${b}</strong>.`,
          ...mc,
          hint: `Multiply both sides by ${b} first, then ${isSub ? 'add' : 'subtract'} ${a}.`,
          solution: `${b}y = x ${isSub ? '−' : '+'} ${a} ⇒ <strong>${ans}</strong>.`
        };
      }
      if (type === 1) {
        const c = randInt(2, 11), k = pick([1, 2, 3]);
        const isPlus = Math.random() < 0.5;
        const lhs = pick(['A', 'P', 'W', 'V']);
        const coef = pick(['b', 'm', 'n', 'k']);
        const xExpr = k === 1 ? 'x' : `${k}x`;
        const ans = k === 1
          ? `x = ${lhs}/${coef} ${isPlus ? '−' : '+'} ${c}`
          : `x = (${lhs}/${coef} ${isPlus ? '−' : '+'} ${c}) / ${k}`;
        const mc = makeMC(ans, [
          k === 1 ? `x = ${lhs}/${coef} ${isPlus ? '+' : '−'} ${c}` : `x = (${lhs}/${coef} ${isPlus ? '+' : '−'} ${c}) / ${k}`,
          `x = (${lhs} ${isPlus ? '−' : '+'} ${c})/${coef}`,
          `x = ${lhs}${coef} ${isPlus ? '−' : '+'} ${c}`
        ]);
        return {
          mode: 'mc',
          prompt: `Make <strong>x</strong> the subject of <strong>${lhs} = ${coef}(${xExpr} ${isPlus ? '+' : '−'} ${c})</strong>.`,
          ...mc,
          hint: `Divide both sides by ${coef} first, then isolate x.`,
          solution: `${lhs}/${coef} = ${xExpr} ${isPlus ? '+' : '−'} ${c} ⇒ <strong>${ans}</strong>.`
        };
      }
      if (type === 2) {
        const a = randInt(2, 7), b = randInt(2, 11);
        const isSub = Math.random() < 0.5;
        const ans = `x = √((y ${isSub ? '+' : '−'} ${b}) / ${a})`;
        const mc = makeMC(ans, [
          `x = √(y / ${a}) ${isSub ? '+' : '−'} ${b}`,
          `x = (y ${isSub ? '+' : '−'} ${b}) / ${a}`,
          `x = √((y ${isSub ? '−' : '+'} ${b}) / ${a})`
        ]);
        return {
          mode: 'mc',
          prompt: `Make <strong>x</strong> the subject of <strong>y = ${a}x<sup>2</sup> ${isSub ? '−' : '+'} ${b}</strong> (x > 0).`,
          ...mc,
          hint: `${isSub ? 'Add' : 'Subtract'} ${b}, divide by ${a}, then take the square root.`,
          solution: `${a}x² = y ${isSub ? '+' : '−'} ${b} ⇒ <strong>${ans}</strong>.`
        };
      }
      if (type === 3) {
        const a = randInt(4, 15), b = randInt(2, 7);
        const ans = `x = (${a} − y) / ${b}`;
        const mc = makeMC(ans, [`x = (y − ${a}) / ${b}`, `x = (y + ${a}) / ${b}`, `x = ${a} − y/${b}`]);
        return {
          mode: 'mc',
          prompt: `Make <strong>x</strong> the subject of <strong>y = ${a} − ${b}x</strong>.`,
          ...mc,
          hint: `Add ${b}x to both sides, subtract y, then divide by ${b}.`,
          solution: `${b}x = ${a} − y ⇒ <strong>${ans}</strong>.`
        };
      }
      if (type === 4) {
        const a = randInt(2, 8), b = randInt(2, 9);
        const isSub = Math.random() < 0.5;
        const ans = `x = (T / ${a})² ${isSub ? '+' : '−'} ${b}`;
        const mc = makeMC(ans, [
          `x = (T / ${a})² ${isSub ? '−' : '+'} ${b}`,
          `x = T² / ${a} ${isSub ? '+' : '−'} ${b}`,
          `x = (T ${isSub ? '+' : '−'} ${b})² / ${a}`
        ]);
        return {
          mode: 'mc',
          prompt: `Make <strong>x</strong> the subject of <strong>T = ${a}√(x ${isSub ? '−' : '+'} ${b})</strong>.`,
          ...mc,
          hint: `Divide by ${a}, square both sides, then ${isSub ? 'add' : 'subtract'} ${b}.`,
          solution: `(T/${a})² = x ${isSub ? '−' : '+'} ${b} ⇒ <strong>${ans}</strong>.`
        };
      }
      const a = randInt(2, 7), b = randInt(2, 9);
      const ans = `x = (y² − ${b}) / ${a}`;
      const mc = makeMC(ans, [`x = (y² + ${b}) / ${a}`, `x = (y − ${b})² / ${a}`, `x = √(y − ${b}) / ${a}`]);
      return {
        mode: 'mc',
        prompt: `Make <strong>x</strong> the subject of <strong>y = √(${a}x + ${b})</strong>.`,
        ...mc,
        hint: `Square both sides first, then subtract ${b} and divide by ${a}.`,
        solution: `y² = ${a}x + ${b} ⇒ <strong>${ans}</strong>.`
      };
    }
  },
  {
    id: 'alg-g4-grad', domain: 'Algebra', gradeNum: 4, gradeLabel: 'Grade 4', tier: 'foundation',
    title: 'Straight Lines (y = mx + c)',
    syllabus: 'Find the y-intercept and find the equation of a straight line from two coordinates or a gradient and point.',
    generate() {
      const type = randInt(0, 2);
      if (type === 0) {
        const m = pick([-3, -2, -1, 2, 3, 4]);
        const c = randInt(-6, 8);
        const x1 = randInt(-2, 2);
        const x2 = x1 + randInt(2, 4);
        const y1 = m * x1 + c, y2 = m * x2 + c;
        const mStr = m === 1 ? 'x' : m === -1 ? '−x' : `${m}x`;
        const cStr = c === 0 ? '' : (c > 0 ? ` + ${c}` : ` − ${Math.abs(c)}`);
        const ans = `y = ${mStr}${cStr}`;
        const mc = makeMC(ans, [
          `y = ${mStr}${c >= 0 ? ` − ${c || 2}` : ` + ${Math.abs(c)}`}`,
          `y = ${-m}x${cStr}`,
          `y = ${m}x + ${y1}`
        ]);
        return {
          mode: 'mc',
          prompt: `Find the equation of the straight line passing through <strong>(${x1}, ${y1})</strong> and <strong>(${x2}, ${y2})</strong>.`,
          ...mc,
          hint: `First find m = (y₂ − y₁) / (x₂ − x₁), then substitute a point into y = mx + c to find c.`,
          solution: `m = (${y2} − ${y1}) / (${x2} − ${x1}) = ${m}. Using (${x1}, ${y1}): ${y1} = ${m}(${x1}) + c ⇒ c = ${c}. Equation: <strong>${ans}</strong>.`
        };
      }
      if (type === 1) {
        const m = pick([-3, -2, 2, 3, 4]);
        const c = randInt(-7, 9);
        const x1 = randInt(1, 5), y1 = m * x1 + c;
        return {
          mode: 'free',
          prompt: `A straight line has gradient <strong>${m}</strong> and passes through <strong>(${x1}, ${y1})</strong>. Find its <strong>y-intercept</strong>.`,
          expected: [String(c), `(0,${c})`], displayAnswer: `${c} (or (0, ${c}))`,
          formatHint: 'Enter an integer.',
          hint: `Substitute x = ${x1}, y = ${y1}, m = ${m} into y = mx + c.`,
          solution: `${y1} = ${m}(${x1}) + c ⇒ c = ${y1} − ${m * x1} = <strong>${c}</strong>.`
        };
      }
      const a = pick([2, 3, 4]), c = randInt(-5, 7), b = randInt(2, 6);
      const d = a * c;
      return {
        mode: 'free',
        prompt: `Find the <strong>y-intercept</strong> of the line <strong>${a}y + ${b}x = ${d}</strong>.`,
        expected: [String(c), `(0,${c})`], displayAnswer: String(c),
        formatHint: 'Enter an integer.',
        hint: `At the y-intercept, x = 0, so ${a}y = ${d}.`,
        solution: `${a}y = ${d} ⇒ y = <strong>${c}</strong>.`
      };
    }
  },

  // Grade 5
  {
    id: 'alg-g5-quad', domain: 'Algebra', gradeNum: 5, gradeLabel: 'Grade 5', tier: 'foundation',
    title: 'Factorising Quadratics (x² + bx + c)',
    syllabus: 'Factorise monic quadratic expressions including positive, negative, and mixed-sign factors.',
    generate() {
      const type = pick(['bothNeg', 'mixed', 'bothPos']);
      let p = randInt(2, 8), q = randInt(2, 8);
      while (p === q) q = randInt(2, 8);
      if (type === 'mixed') {
        q = -q;
      } else if (type === 'bothNeg') {
        p = -p; q = -q;
      }
      const b = p + q, c = p * q;
      const bStr = b === 0 ? '' : (b > 0 ? ` + ${b === 1 ? '' : b}x` : ` − ${Math.abs(b) === 1 ? '' : Math.abs(b)}x`);
      const cStr = c > 0 ? ` + ${c}` : ` − ${Math.abs(c)}`;
      const fmtF = (n) => (n >= 0 ? `(x + ${n})` : `(x − ${Math.abs(n)})`);
      const ans = `${fmtF(p)}${fmtF(q)}`;
      const mc = makeMC(ans, [
        `${fmtF(-p)}${fmtF(-q)}`,
        `${fmtF(p)}${fmtF(-q)}`,
        `${fmtF(-p)}${fmtF(q)}`
      ]);
      return {
        mode: 'mc',
        prompt: `Factorise <strong>x<sup>2</sup>${bStr}${cStr}</strong>.`,
        ...mc,
        hint: `Find two numbers that multiply to ${c} and add to ${b}.`,
        solution: `${p} × (${q}) = ${c} and ${p} + (${q}) = ${b}, giving <strong>${ans}</strong>.`
      };
    }
  },
  {
    id: 'alg-g5-dots', domain: 'Algebra', gradeNum: 5, gradeLabel: 'Grade 5', tier: 'foundation',
    title: 'Difference of Two Squares',
    syllabus: 'Factorise expressions of the form a²x² − b² including non-unit x² coefficients.',
    generate() {
      const a = pick([2, 3, 4, 5, 6, 7]);
      let b = pick([1, 2, 3, 4, 5, 7, 8, 9]);
      while (gcd(a, b) !== 1) b = pick([1, 2, 3, 4, 5, 7, 8, 9]);
      const ans = `(${a}x − ${b})(${a}x + ${b})`;
      const mc = makeMC(ans, [
        `(${a}x − ${b})²`,
        `(${a * a}x − ${b})(${a * a}x + ${b})`,
        `(${a}x − ${b * b})(${a}x + ${b * b})`
      ]);
      return {
        mode: 'mc',
        prompt: `Factorise <strong>${a * a}x<sup>2</sup> − ${b * b}</strong>.`,
        ...mc,
        hint: `Use a² − b² = (a − b)(a + b) with a = ${a}x and b = ${b}.`,
        solution: `(${a}x)<sup>2</sup> − ${b}<sup>2</sup> = <strong>${ans}</strong>.`
      };
    }
  },
  {
    id: 'alg-g5-simul', domain: 'Algebra', gradeNum: 5, gradeLabel: 'Grade 5', tier: 'foundation',
    title: 'Linear Simultaneous Equations',
    syllabus: 'Solve pairs of linear simultaneous equations with coefficients on both x and y.',
    generate() {
      const x = randInt(1, 6), y = randInt(-3, 5);
      const a1 = randInt(2, 5), b1 = randInt(2, 5);
      let a2 = randInt(2, 5), b2 = randInt(2, 5);
      while (a1 * b2 === a2 * b1) a2 = randInt(2, 6);
      const subSecond = Math.random() < 0.5;
      const c1 = a1 * x + b1 * y;
      const c2 = subSecond ? (a2 * x - b2 * y) : (a2 * x + b2 * y);
      const askX = Math.random() < 0.5;
      const ans = askX ? x : y;
      const target = askX ? 'x' : 'y';

      return {
        mode: 'free',
        prompt: `Solve the simultaneous equations to find <strong>${target}</strong>:<br/><strong>${a1}x + ${b1}y = ${c1}</strong><br/><strong>${a2}x ${subSecond ? '−' : '+'} ${b2}y = ${c2}</strong>`,
        expected: [String(ans)], displayAnswer: `${target} = ${ans}`,
        formatHint: `Enter the value of ${target}.`,
        hint: `Multiply one or both equations to match the coefficients of ${askX ? 'y' : 'x'}, then eliminate.`,
        solution: `Solving gives x = ${x} and y = ${y}, so <strong>${target} = ${ans}</strong>.`
      };
    }
  },

  // Grade 6 (Higher)
  {
    id: 'alg-g6-perp', domain: 'Algebra', gradeNum: 6, gradeLabel: 'Grade 6', tier: 'higher',
    title: 'Perpendicular Line Equation Through a Point',
    syllabus: 'Find the equation y = mx + c of a line perpendicular to a given line passing through a point (x, y).',
    generate() {
      const useIntM1 = Math.random() < 0.65;
      if (useIntM1) {
        const m1 = pick([-5, -4, -3, -2, 2, 3, 4, 5]);
        const c1 = pick([-4, -3, -2, -1, 1, 2, 3, 4, 5]);
        const absM = Math.abs(m1);
        const mult = pick([-2, -1, 1, 2]);
        const px = absM * mult;
        let c2 = randInt(-5, 9);
        while (c2 === c1) c2 = randInt(-5, 9);
        const py = (-1 / m1) * px + c2;
        const m2Str = m1 > 0 ? `-1/${absM}` : `1/${absM}`;
        const fmtC = (val) => val === 0 ? '' : (val > 0 ? ` + ${val}` : ` - ${Math.abs(val)}`);
        const ans = `y = ${m2Str}x${fmtC(c2)}`;
        const mc = makeMC(ans, [
          `y = ${m2Str}x${fmtC(c1)}`,
          `y = ${m1}x${fmtC(py - m1 * px)}`,
          `y = ${-m1}x${fmtC(c2)}`
        ]);
        return {
          mode: 'mc',
          visual: svgLinearGraph(m1, c1),
          prompt: `Find the equation of the line <strong>perpendicular</strong> to <strong>y = ${m1}x ${fmtSign(c1)}</strong> that passes through <strong>(${px}, ${py})</strong>.`,
          ...mc,
          hint: `Perpendicular gradient is ${m2Str}. Substitute (${px}, ${py}) into y = ${m2Str}x + c.`,
          solution: `Gradient = ${m2Str}; ${py} = (${m2Str})(${px}) + c ⇒ c = ${c2}, giving <strong>${ans}</strong>.`
        };
      } else {
        const k = pick([2, 3, 4]);
        const negOrig = Math.random() < 0.5;
        const m1Str = negOrig ? `-1/${k}` : `1/${k}`;
        const m2 = negOrig ? k : -k;
        const c1 = randInt(-3, 5);
        const px = randInt(-3, 4);
        const c2 = randInt(-6, 8);
        const py = m2 * px + c2;
        const fmtC = (val) => val === 0 ? '' : (val > 0 ? ` + ${val}` : ` - ${Math.abs(val)}`);
        const ans = `y = ${m2}x${fmtC(c2)}`;
        const mc = makeMC(ans, [
          `y = ${-m2}x${fmtC(c2)}`,
          `y = ${m2}x${fmtC(c2 + 2)}`,
          `y = ${m1Str}x${fmtC(c2)}`
        ]);
        return {
          mode: 'mc',
          visual: svgLinearGraph(negOrig ? -1 / k : 1 / k, c1),
          prompt: `Find the equation of the line <strong>perpendicular</strong> to <strong>y = ${m1Str}x ${fmtSign(c1)}</strong> that passes through <strong>(${px}, ${py})</strong>.`,
          ...mc,
          hint: `The negative reciprocal of ${m1Str} is ${m2}. Substitute (${px}, ${py}) into y = ${m2}x + c.`,
          solution: `Gradient = ${m2}; ${py} = ${m2}(${px}) + c ⇒ c = ${c2}, giving <strong>${ans}</strong>.`
        };
      }
    }
  },
  {
    id: 'alg-g6-par', domain: 'Algebra', gradeNum: 6, gradeLabel: 'Grade 6', tier: 'higher',
    title: 'Parallel Line Equations',
    syllabus: 'Find the equation of a line parallel to a given line through a point.',
    generate() {
      const m = randInt(2, 6), x = randInt(1, 4), y = randInt(5, 14);
      const c = y - m * x;
      const ans = `y = ${m}x ${fmtSign(c)}`;
      const mc = makeMC(ans, [`y = ${m}x ${fmtSign(y + m * x)}`, `y = ${-m}x ${fmtSign(c)}`, `y = ${m + 1}x ${fmtSign(c)}`]);
      return {
        mode: 'mc',
        prompt: `Find the equation of the line parallel to <strong>y = ${m}x + 1</strong> passing through <strong>(${x}, ${y})</strong>.`,
        ...mc,
        hint: `Parallel lines have gradient m = ${m}. Substitute (${x}, ${y}) to find c.`,
        solution: `${y} = ${m}(${x}) + c ⇒ c = ${c}, giving <strong>${ans}</strong>.`
      };
    }
  },
  {
    id: 'alg-g6-quadroot', domain: 'Algebra', gradeNum: 6, gradeLabel: 'Grade 6', tier: 'higher',
    title: 'Solving Quadratics by Factorising',
    syllabus: 'Solve quadratic equations x² + bx + c = 0 (positive and negative roots) by factorising.',
    generate() {
      let r1 = randInt(-6, 7), r2 = randInt(-6, 8);
      while (r1 === 0 || r2 === 0 || r1 === r2) {
        r1 = randInt(-6, 7);
        r2 = randInt(-6, 8);
      }
      const b = -(r1 + r2), c = r1 * r2;
      const askLarger = Math.random() < 0.5;
      const ans = String(askLarger ? Math.max(r1, r2) : Math.min(r1, r2));
      const bStr = b === 0 ? '' : (b > 0 ? ` + ${b === 1 ? '' : b}x` : ` − ${Math.abs(b) === 1 ? '' : Math.abs(b)}x`);
      const cStr = c > 0 ? ` + ${c}` : ` − ${Math.abs(c)}`;
      return {
        mode: 'free',
        prompt: `Solve <strong>x<sup>2</sup>${bStr}${cStr} = 0</strong>. Enter the <strong>${askLarger ? 'larger' : 'smaller'}</strong> value of x.`,
        expected: [ans], displayAnswer: ans,
        formatHint: 'Enter an integer (include − if negative).',
        hint: `Factorise into (x ${fmtSign(-r1)})(x ${fmtSign(-r2)}) = 0.`,
        solution: `Roots are x = ${r1} and x = ${r2}; the ${askLarger ? 'larger' : 'smaller'} root is <strong>${ans}</strong>.`
      };
    }
  },
  {
    id: 'alg-g6-rearrange', domain: 'Algebra', gradeNum: 6, gradeLabel: 'Grade 6', tier: 'higher',
    title: 'Rearranging Formulas (Subject Appears Twice)',
    syllabus: 'Make a variable the subject when it appears twice by expanding, collecting terms, and factorising.',
    generate() {
      const mode = pick(['linear', 'bracket', 'fracSimple', 'fracBoth']);
      const vSets = [
        { s: 'x', o: 'y', a: 'a', b: 'b', c: 'c', d: 'd' },
        { s: 't', o: 'w', a: 'p', b: 'q', c: 'm', d: 'n' },
        { s: 'r', o: 'k', a: 'a', b: 'b', c: 'f', d: 'g' }
      ];
      const v = pick(vSets);
      const n1 = randInt(2, 7), n2 = randInt(2, 7);

      if (mode === 'linear') {
        const ans = `${v.s} = (${v.o} - ${n1}) / (${v.a} + ${v.b})`;
        const mc = makeMC(ans, [
          `${v.s} = (${v.o} + ${n1}) / (${v.a} + ${v.b})`,
          `${v.s} = (${v.o} - ${n1}) / (${v.a} - ${v.b})`,
          `${v.s} = ${v.o} / (${v.a} + ${v.b} + ${n1})`
        ]);
        return {
          mode: 'mc',
          prompt: `Make <strong>${v.s}</strong> the subject of <strong>${v.o} = ${v.a}${v.s} + ${n1} + ${v.b}${v.s}</strong>.`,
          ...mc,
          hint: `Subtract ${n1}, factorise ${v.s}(${v.a} + ${v.b}), then divide.`,
          solution: `${v.o} − ${n1} = ${v.s}(${v.a} + ${v.b}) ⇒ <strong>${ans}</strong>.`
        };
      } else if (mode === 'bracket') {
        const ans = `${v.s} = (${n2} - ${n1}${v.a}) / (${v.a} - ${v.b})`;
        const mc = makeMC(ans, [
          `${v.s} = (${n2} + ${n1}${v.a}) / (${v.a} - ${v.b})`,
          `${v.s} = (${n2} - ${n1}${v.a}) / (${v.a} + ${v.b})`,
          `${v.s} = (${n1}${v.a} - ${n2}) / (${v.a} - ${v.b})`
        ]);
        return {
          mode: 'mc',
          prompt: `Make <strong>${v.s}</strong> the subject of <strong>${v.a}(${v.s} + ${n1}) = ${v.b}${v.s} + ${n2}</strong>.`,
          ...mc,
          hint: `Expand the bracket, move ${v.s} terms to the left, factorise, and divide.`,
          solution: `${v.s}(${v.a} − ${v.b}) = ${n2} − ${n1}${v.a} ⇒ <strong>${ans}</strong>.`
        };
      } else if (mode === 'fracSimple') {
        const ans = `${v.s} = ${n1}${v.o} / (${v.a} - ${v.o})`;
        const mc = makeMC(ans, [
          `${v.s} = ${n1}${v.o} / (${v.a} + ${v.o})`,
          `${v.s} = ${n1}${v.o} / (${v.o} - ${v.a})`,
          `${v.s} = (${v.a} - ${v.o}) / ${n1}${v.o}`
        ]);
        return {
          mode: 'mc',
          prompt: `Make <strong>${v.s}</strong> the subject of <strong>${v.o} = ${v.a}${v.s} / (${v.s} + ${n1})</strong>.`,
          ...mc,
          hint: `Multiply both sides by (${v.s} + ${n1}), expand, collect ${v.s} terms, and factorise.`,
          solution: `${v.o}${v.s} + ${n1}${v.o} = ${v.a}${v.s} ⇒ ${n1}${v.o} = ${v.s}(${v.a} − ${v.o}) ⇒ <strong>${ans}</strong>.`
        };
      } else {
        const ans = `${v.s} = (${n1} + ${n2}${v.o}) / (${v.o} - ${v.a})`;
        const mc = makeMC(ans, [
          `${v.s} = (${n1} - ${n2}${v.o}) / (${v.o} - ${v.a})`,
          `${v.s} = (${n1} + ${n2}${v.o}) / (${v.o} + ${v.a})`,
          `${v.s} = (${n1} + ${n2}${v.o}) / (${v.a} - ${v.o})`
        ]);
        return {
          mode: 'mc',
          prompt: `Make <strong>${v.s}</strong> the subject of <strong>${v.o} = (${v.a}${v.s} + ${n1}) / (${v.s} − ${n2})</strong>.`,
          ...mc,
          hint: `Multiply by (${v.s} − ${n2}), expand ${v.o}${v.s} − ${n2}${v.o} = ${v.a}${v.s} + ${n1}, and collect ${v.s} terms.`,
          solution: `${v.s}(${v.o} − ${v.a}) = ${n1} + ${n2}${v.o} ⇒ <strong>${ans}</strong>.`
        };
      }
    }
  },

  // Grade 7 (Higher)
  {
    id: 'alg-g7-compfunc', domain: 'Algebra', gradeNum: 7, gradeLabel: 'Grade 7', tier: 'higher',
    title: 'Composite Functions fg(x) & Algebraic Forms',
    syllabus: 'Evaluate numerical composites fg(a), gf(a), and find algebraic expressions for fg(x).',
    generate() {
      const mode = pick(['fgNum', 'gfNum', 'fgAlg']);
      if (mode === 'fgNum') {
        const a = randInt(2, 5), b = randInt(1, 7), val = randInt(2, 5);
        const ans = a * (val * val) + b;
        return {
          mode: 'free',
          prompt: `Given <strong>f(x) = ${a}x + ${b}</strong> and <strong>g(x) = x<sup>2</sup></strong>, evaluate <strong>fg(${val})</strong>.`,
          expected: [String(ans)], displayAnswer: String(ans),
          formatHint: 'Enter a whole number.',
          hint: `g(${val}) = ${val * val}. Now substitute ${val * val} into f(x).`,
          solution: `g(${val}) = ${val * val} ⇒ f(${val * val}) = ${a}(${val * val}) + ${b} = <strong>${ans}</strong>.`
        };
      } else if (mode === 'gfNum') {
        const a = randInt(2, 4), b = randInt(1, 5), val = randInt(2, 4);
        const inner = a * val + b;
        const ans = inner * inner;
        return {
          mode: 'free',
          prompt: `Given <strong>f(x) = ${a}x + ${b}</strong> and <strong>g(x) = x<sup>2</sup></strong>, evaluate <strong>gf(${val})</strong>.`,
          expected: [String(ans)], displayAnswer: String(ans),
          formatHint: 'Enter a whole number.',
          hint: `f(${val}) = ${a}(${val}) + ${b} = ${inner}. Now square ${inner}.`,
          solution: `f(${val}) = ${inner} ⇒ g(${inner}) = ${inner}² = <strong>${ans}</strong>.`
        };
      } else {
        const a = randInt(2, 5), b = randInt(1, 6), c = randInt(2, 5);
        const k = a * c + b;
        const ans = `${a}x + ${k}`;
        const mc = makeMC(ans, [`${a}x + ${b + c}`, `${a * c}x + ${b}`, `${a}x + ${a + b + c}`]);
        return {
          mode: 'mc',
          prompt: `Given <strong>f(x) = ${a}x + ${b}</strong> and <strong>g(x) = x + ${c}</strong>, find and simplify <strong>fg(x)</strong>.`,
          ...mc,
          hint: `fg(x) = f(x + ${c}) = ${a}(x + ${c}) + ${b} = ${a}x + ${a * c} + ${b}.`,
          solution: `${a}(x + ${c}) + ${b} = <strong>${ans}</strong>.`
        };
      }
    }
  },
  {
    id: 'alg-g7-invfunc', domain: 'Algebra', gradeNum: 7, gradeLabel: 'Grade 7', tier: 'higher',
    title: 'Inverse Functions f⁻¹(x) (Values & Formula)',
    syllabus: 'Evaluate inverse function values f⁻¹(k) and find algebraic expressions for f⁻¹(x).',
    generate() {
      const mode = pick(['val', 'formula']);
      if (mode === 'val') {
        const a = randInt(2, 5), b = randInt(1, 8), xAns = randInt(2, 8);
        const outVal = a * xAns + b;
        return {
          mode: 'free',
          prompt: `Given <strong>f(x) = ${a}x + ${b}</strong>, find <strong>f<sup>−1</sup>(${outVal})</strong>.`,
          expected: [String(xAns)], displayAnswer: String(xAns),
          formatHint: 'Enter a whole number.',
          hint: `Subtract ${b} from ${outVal}, then divide by ${a}.`,
          solution: `f<sup>−1</sup>(${outVal}) = (${outVal} − ${b}) ÷ ${a} = <strong>${xAns}</strong>.`
        };
      } else {
        const a = randInt(2, 6), b = randInt(1, 9);
        const ans = `(x - ${b}) / ${a}`;
        const mc = makeMC(ans, [`(x + ${b}) / ${a}`, `${a}x - ${b}`, `x / ${a} - ${b}`]);
        return {
          mode: 'mc',
          prompt: `Given <strong>f(x) = ${a}x + ${b}</strong>, find the inverse function <strong>f<sup>−1</sup>(x)</strong>.`,
          ...mc,
          hint: `Set y = ${a}x + ${b}, subtract ${b}, divide by ${a}, then swap y back to x.`,
          solution: `f<sup>−1</sup>(x) = <strong>${ans}</strong>.`
        };
      }
    }
  },
  {
    id: 'alg-g7-compsq', domain: 'Algebra', gradeNum: 7, gradeLabel: 'Grade 7', tier: 'higher',
    title: 'Completing the Square & Turning Points',
    syllabus: 'Identify turning points from completed square form (both signs) and complete the square on x² + bx + c.',
    generate() {
      const mode = pick(['turningPt', 'complete']);
      if (mode === 'turningPt') {
        const h = pick([-7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7]);
        let k = pick([-8, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 8]);
        while (Math.abs(k) === Math.abs(h)) k = pick([-8, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 8]);
        const inBrack = h > 0 ? `x − ${h}` : `x + ${Math.abs(h)}`;
        const kStr = k > 0 ? `+ ${k}` : `− ${Math.abs(k)}`;
        const ans = `(${h}, ${k})`;
        const mc = makeMC(ans, [`(${-h}, ${k})`, `(${h}, ${-k})`, `(${k}, ${h})`]);
        return {
          mode: 'mc',
          visual: svgParabola('Turning Point = (h, k)'),
          prompt: `State the coordinates of the turning point of <strong>y = (${inBrack})<sup>2</sup> ${kStr}</strong>.`,
          ...mc,
          hint: `The bracket equals 0 when x = ${h}, giving y = ${k}.`,
          solution: `Turning point is <strong>${ans}</strong>.`
        };
      } else {
        const p = pick([-6, -5, -4, -3, -2, 2, 3, 4, 5, 6]);
        const b = 2 * p;
        const q = pick([-9, -7, -5, -3, -2, 2, 3, 5, 7, 9]);
        const c = p * p + q;
        const pStr = p > 0 ? `x + ${p}` : `x − ${Math.abs(p)}`;
        const qStr = q > 0 ? `+ ${q}` : `− ${Math.abs(q)}`;
        const ans = `(${pStr})² ${qStr}`;
        const mc = makeMC(ans, [
          `(${pStr})² ${q > 0 ? '−' : '+'} ${Math.abs(q)}`,
          `(${p > 0 ? 'x − ' + p : 'x + ' + Math.abs(p)})² ${qStr}`,
          `(${pStr})² + ${c}`
        ]);
        return {
          mode: 'mc',
          prompt: `Write <strong>x<sup>2</sup> ${fmtSign(b)}x ${fmtSign(c)}</strong> in completed square form.`,
          ...mc,
          hint: `Halve the x-coefficient (${p}), square it (${p * p}), and adjust: ${c} − ${p * p} = ${q}.`,
          solution: `(x ${fmtSign(p)})² − ${p * p} ${fmtSign(c)} = <strong>${ans}</strong>.`
        };
      }
    }
  },

  // Grade 8 (Higher)
  {
    id: 'alg-g8-deriv', domain: 'Algebra', gradeNum: 8, gradeLabel: 'Grade 8', tier: 'higher',
    title: 'Differentiation (dy/dx Gradients & Stationary Points)',
    syllabus: 'Differentiate polynomials, negative and fractional powers, evaluate gradients, and find x-coordinates from gradients.',
    generate() {
      const mode = pick(['cubic', 'negPow', 'sqrtPow', 'findX', 'quadNegX', 'multiTerm']);
      if (mode === 'cubic') {
        const a = randInt(1, 4), b = randInt(2, 6), c = randInt(1, 8), x = randInt(1, 3);
        const grad = 3 * a * x * x - 2 * b * x + c;
        const aStr = a === 1 ? '' : a;
        return {
          mode: 'free',
          prompt: `For the curve <strong>y = ${aStr}x<sup>3</sup> − ${b}x<sup>2</sup> + ${c}x − 5</strong>, find <strong>dy/dx</strong> when <strong>x = ${x}</strong>.`,
          expected: [String(grad)], displayAnswer: String(grad),
          formatHint: 'Enter an integer.',
          hint: `dy/dx = ${3 * a}x² − ${2 * b}x + ${c}. Substitute x = ${x}.`,
          solution: `dy/dx = ${3 * a}(${x})² − ${2 * b}(${x}) + ${c} = <strong>${grad}</strong>.`
        };
      } else if (mode === 'negPow') {
        const x = pick([1, 2, 3]);
        const mult = randInt(1, 6);
        const k = mult * x * x;
        const m = randInt(2, 8);
        const grad = -mult + m;
        return {
          mode: 'free',
          prompt: `A curve has equation <strong>y = ${k}/x + ${m}x</strong>. Find the gradient <strong>dy/dx</strong> at <strong>x = ${x}</strong>.`,
          expected: [String(grad)], displayAnswer: String(grad),
          formatHint: 'Enter a number (include − if negative).',
          hint: `dy/dx = −${k}x⁻² + ${m} = −${k}/x² + ${m}.`,
          solution: `dy/dx = −${k}/${x * x} + ${m} = −${mult} + ${m} = <strong>${grad}</strong>.`
        };
      } else if (mode === 'sqrtPow') {
        const rootX = pick([1, 2, 3, 4, 5]);
        const x = rootX * rootX;
        const k = 2 * rootX * randInt(1, 4);
        const m = pick([0, 2, 3, 4, 5]);
        const grad = (0.5 * k) / rootX + m;
        const extra = m === 0 ? '+ 3' : `+ ${m}x`;
        return {
          mode: 'free',
          prompt: `Given <strong>y = ${k}√x ${extra}</strong>, find <strong>dy/dx</strong> when <strong>x = ${x}</strong>.`,
          expected: [String(grad)], displayAnswer: String(grad),
          formatHint: 'Enter a number.',
          hint: `dy/dx = ${k / 2}/√x${m === 0 ? '' : ' + ' + m}.`,
          solution: `dy/dx = ${k / 2} ÷ ${rootX}${m === 0 ? '' : ' + ' + m} = <strong>${grad}</strong>.`
        };
      } else if (mode === 'findX') {
        const a = randInt(2, 5), xAns = randInt(2, 7), b = randInt(1, 9);
        const targetGrad = 2 * a * xAns + b;
        return {
          mode: 'free',
          prompt: `The curve <strong>y = ${a}x<sup>2</sup> + ${b}x − 1</strong> has gradient <strong>${targetGrad}</strong> at point P. Find the <strong>x-coordinate</strong> of P.`,
          expected: [String(xAns)], displayAnswer: String(xAns),
          formatHint: 'Enter the value of x.',
          hint: `dy/dx = ${2 * a}x + ${b} = ${targetGrad}.`,
          solution: `${2 * a}x + ${b} = ${targetGrad} ⇒ ${2 * a}x = ${targetGrad - b} ⇒ x = <strong>${xAns}</strong>.`
        };
      } else if (mode === 'quadNegX') {
        const a = randInt(2, 5), b = randInt(3, 9), x = -randInt(1, 4);
        const grad = 2 * a * x + b;
        return {
          mode: 'free',
          prompt: `Find the gradient of <strong>y = ${a}x<sup>2</sup> + ${b}x + 2</strong> at <strong>x = ${x}</strong>.`,
          expected: [String(grad)], displayAnswer: String(grad),
          formatHint: 'Enter an integer (include − if negative).',
          hint: `dy/dx = ${2 * a}x + ${b}.`,
          solution: `dy/dx = ${2 * a}(${x}) + ${b} = <strong>${grad}</strong>.`
        };
      } else {
        const a = randInt(2, 6), b = randInt(2, 9);
        const ans = `${3 * a}x² - ${b}`;
        const mc = makeMC(ans, [`${3 * a}x² + ${b}`, `${a}x² - ${b}`, `${3 * a}x³ - ${b}x`]);
        return {
          mode: 'mc',
          prompt: `Find the derivative <strong>dy/dx</strong> of <strong>y = ${a}x<sup>3</sup> − ${b}x + 9</strong>.`,
          ...mc,
          hint: `Multiply each power by its coefficient and reduce the power by 1; constants differentiate to 0.`,
          solution: `dy/dx = 3(${a})x² − ${b} = <strong>${ans}</strong>.`
        };
      }
    }
  },
  {
    id: 'alg-g8-statpt', domain: 'Algebra', gradeNum: 8, gradeLabel: 'Grade 8', tier: 'higher',
    title: 'Stationary Points (dy/dx = 0)',
    syllabus: 'Find x- or y-coordinates of stationary points on positive and negative quadratics by solving dy/dx = 0.',
    generate() {
      const a = pick([-3, -2, -1, 1, 2, 3, 4]);
      const xStat = pick([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7]);
      const b = -2 * a * xStat;
      const c = randInt(-9, 12);
      const aStr = a === 1 ? '' : (a === -1 ? '−' : a);
      const askY = Math.random() < 0.35;
      const yStat = a * xStat * xStat + b * xStat + c;
      const target = askY ? 'y-coordinate' : 'x-coordinate';
      const ans = askY ? yStat : xStat;
      return {
        mode: 'free',
        visual: svgParabola('Stationary Point: dy/dx = 0'),
        prompt: `Find the <strong>${target}</strong> of the stationary point on <strong>y = ${aStr}x<sup>2</sup> ${fmtSign(b)}x ${fmtSign(c)}</strong>.`,
        expected: [String(ans)], displayAnswer: String(ans),
        formatHint: `Enter the ${target} (include − if negative).`,
        hint: `Set dy/dx = ${2 * a}x ${fmtSign(b)} = 0 to find x = ${xStat}${askY ? ', then substitute back into y' : ''}.`,
        solution: `${2 * a}x ${fmtSign(b)} = 0 ⇒ x = ${xStat}${askY ? ` ⇒ y = ${yStat}` : ''}, so ${target} = <strong>${ans}</strong>.`
      };
    }
  },
  {
    id: 'alg-g8-quadineq', domain: 'Algebra', gradeNum: 8, gradeLabel: 'Grade 8', tier: 'higher',
    title: 'Quadratic Inequalities (ax² + bx + c)',
    syllabus: 'Solve quadratic inequalities in the form ax² + bx + c ≤ 0 or ≥ 0.',
    generate() {
      const useLeadCoeff = Math.random() < 0.45;
      const isLess = Math.random() < 0.5;
      const op = isLess ? '≤' : '≥';

      if (!useLeadCoeff) {
        let r1 = randInt(-5, 2), r2 = randInt(r1 + 2, 6);
        if (r1 === 0) r1 = -2;
        if (r2 === 0) r2 = 3;
        const b = -(r1 + r2), c = r1 * r2;
        const bStr = b === 0 ? '' : (b > 0 ? ` + ${b === 1 ? '' : b}x` : ` − ${Math.abs(b) === 1 ? '' : Math.abs(b)}x`);
        const cStr = c > 0 ? ` + ${c}` : ` − ${Math.abs(c)}`;
        const ans = isLess ? `${r1} ≤ x ≤ ${r2}` : `x ≤ ${r1} or x ≥ ${r2}`;
        const wrong1 = isLess ? `x ≤ ${r1} or x ≥ ${r2}` : `${r1} ≤ x ≤ ${r2}`;
        const wrong2 = isLess ? `${-r2} ≤ x ≤ ${-r1}` : `x ≤ ${-r2} or x ≥ ${-r1}`;
        const wrong3 = `x ${op} ${r2}`;
        const mc = makeMC(ans, [wrong1, wrong2, wrong3]);
        return {
          mode: 'mc',
          prompt: `Solve the quadratic inequality: <strong>x<sup>2</sup>${bStr}${cStr} ${op} 0</strong>`,
          ...mc,
          hint: `Find the roots (x = ${r1} and x = ${r2}) and sketch the U-shaped parabola.`,
          solution: `Critical values are x = ${r1} and x = ${r2}, giving <strong>${ans}</strong>.`
        };
      } else {
        const p = pick([1, 3, 5, 7]);
        let q = randInt(1, 6);
        while (p / 2 === q) q = randInt(1, 6);
        const b = -(2 * q + p), c = p * q;
        const lo = Math.min(p / 2, q);
        const hi = Math.max(p / 2, q);
        const ans = isLess ? `${lo} ≤ x ≤ ${hi}` : `x ≤ ${lo} or x ≥ ${hi}`;
        const wrong1 = isLess ? `x ≤ ${lo} or x ≥ ${hi}` : `${lo} ≤ x ≤ ${hi}`;
        const wrong2 = isLess ? `${Math.min(p, q)} ≤ x ≤ ${Math.max(p, q)}` : `x ≤ ${Math.min(p, q)} or x ≥ ${Math.max(p, q)}`;
        const wrong3 = isLess ? `-${hi} ≤ x ≤ -${lo}` : `x ≤ -${hi} or x ≥ -${lo}`;
        const mc = makeMC(ans, [wrong1, wrong2, wrong3]);
        return {
          mode: 'mc',
          prompt: `Solve the quadratic inequality: <strong>2x<sup>2</sup> − ${Math.abs(b)}x + ${c} ${op} 0</strong>`,
          ...mc,
          hint: `Factorise as (2x − ${p})(x − ${q}) = 0 to get roots x = ${lo} and x = ${hi}.`,
          solution: `Roots are x = ${lo} and x = ${hi}, giving <strong>${ans}</strong>.`
        };
      }
    }
  },

  // Grade 9 (Higher)
  {
    id: 'alg-g9-arithsum', domain: 'Algebra', gradeNum: 9, gradeLabel: 'Grade 9', tier: 'higher',
    title: 'Sum of an Arithmetic Series (Sₙ)',
    syllabus: 'Calculate the sum of the first n terms of an arithmetic series.',
    generate() {
      const a = randInt(2, 6), d = randInt(2, 5), n = pick([8, 10, 12]);
      const sum = (n / 2) * (2 * a + (n - 1) * d);
      return {
        mode: 'free',
        prompt: `An arithmetic series has first term <strong>a = ${a}</strong> and common difference <strong>d = ${d}</strong>. Find the sum of the first <strong>${n} terms</strong>.`,
        expected: [String(sum)], displayAnswer: String(sum),
        formatHint: 'Enter a whole number.',
        hint: `S_${n} = ${n / 2} × [${2 * a} + ${n - 1} × ${d}].`,
        solution: `S<sub>${n}</sub> = ${n / 2}(${2 * a} + ${(n - 1) * d}) = <strong>${sum}</strong>.`
      };
    }
  },
  {
    id: 'alg-g9-kinvel', domain: 'Algebra', gradeNum: 9, gradeLabel: 'Grade 9', tier: 'higher',
    title: 'Kinematics Calculus (v = ds/dt)',
    syllabus: 'Differentiate displacement with respect to time to find velocity.',
    generate() {
      const a = randInt(2, 4), b = randInt(3, 8), t = randInt(2, 5);
      const v = 2 * a * t + b;
      return {
        mode: 'free',
        prompt: `Displacement is <strong>s = ${a}t<sup>2</sup> + ${b}t</strong>. Velocity is <strong>v = ds/dt</strong>. Find velocity at <strong>t = ${t}</strong>.`,
        expected: [String(v)], displayAnswer: String(v),
        formatHint: 'Enter a number.',
        hint: `v = ${2 * a}t + ${b}.`,
        solution: `v = ${2 * a}(${t}) + ${b} = <strong>${v}</strong>.`
      };
    }
  },
  {
    id: 'alg-g9-nthtermap', domain: 'Algebra', gradeNum: 9, gradeLabel: 'Grade 9', tier: 'higher',
    title: 'Arithmetic Progression nth Term (uₙ)',
    syllabus: 'Use uₙ = a + (n − 1)d to find large terms of an arithmetic progression.',
    generate() {
      const isDecreasing = Math.random() < 0.35;
      if (!isDecreasing) {
        const a = randInt(4, 19), d = pick([3, 4, 5, 6, 7, 8]), n = randInt(28, 65);
        const term = a + (n - 1) * d;
        return {
          mode: 'free',
          prompt: `An arithmetic progression starts <strong>${a}, ${a + d}, ${a + 2 * d}, ...</strong> Find the <strong>${n}th term</strong>.`,
          expected: [String(term)], displayAnswer: String(term),
          formatHint: 'Enter a whole number.',
          hint: `a = ${a}, d = ${d}, n = ${n}. Calculate ${a} + ${n - 1} × ${d}.`,
          solution: `u<sub>${n}</sub> = ${a} + (${n} − 1) × ${d} = ${a} + ${(n - 1) * d} = <strong>${term}</strong>.`
        };
      } else {
        const a = randInt(120, 220), d = -pick([3, 4, 5, 6]), n = randInt(25, 45);
        const term = a + (n - 1) * d;
        return {
          mode: 'free',
          prompt: `An arithmetic progression starts <strong>${a}, ${a + d}, ${a + 2 * d}, ...</strong> Find the <strong>${n}th term</strong>.`,
          expected: [String(term)], displayAnswer: String(term),
          formatHint: 'Enter a number (include − if negative).',
          hint: `a = ${a}, d = ${d}, n = ${n}. Calculate ${a} + (${n - 1}) × (${d}).`,
          solution: `u<sub>${n}</sub> = ${a} + (${n - 1})(${d}) = ${a} − ${(n - 1) * Math.abs(d)} = <strong>${term}</strong>.`
        };
      }
    }
  },

  // =======================================================================
  // 3. SHAPE (AGILITY) — 25 INDIVIDUAL LEARNING OBJECTIVES
  // =======================================================================
  // Grade 1–2
  {
    id: 'shp-g2-triarea', domain: 'Shape', gradeNum: 2, gradeLabel: 'Grade 1–2', tier: 'foundation',
    title: 'Area of Triangles',
    syllabus: 'Calculate the area of a triangle using Area = ½ × base × height.',
    generate() {
      const b = randInt(4, 12) * 2, h = randInt(3, 10);
      const area = (b * h) / 2;
      return {
        mode: 'free',
        visual: svgRightTriangle(`${b} cm`, `${h} cm`, ''),
        prompt: `Find the <strong>area</strong> of a triangle with base <strong>${b} cm</strong> and height <strong>${h} cm</strong>.`,
        expected: [String(area)], displayAnswer: `${area} cm²`,
        formatHint: 'Enter a number in cm².',
        hint: `Calculate 0.5 × ${b} × ${h}.`,
        solution: `½ × ${b} × ${h} = <strong>${area} cm²</strong>.`
      };
    }
  },
  {
    id: 'shp-g2-straight', domain: 'Shape', gradeNum: 2, gradeLabel: 'Grade 1–2', tier: 'foundation',
    title: 'Angles on a Straight Line',
    syllabus: 'Use the fact that angles on a straight line sum to 180°.',
    generate() {
      const a = randInt(38, 142);
      const ans = 180 - a;
      return {
        mode: 'free',
        prompt: `Two angles lie on a straight line. One angle is <strong>${a}°</strong>. Find the other angle.`,
        expected: [String(ans)], displayAnswer: `${ans}°`,
        formatHint: 'Enter a number in degrees.',
        hint: `180 − ${a}.`,
        solution: `180° − ${a}° = <strong>${ans}°</strong>.`
      };
    }
  },
  {
    id: 'shp-g2-triang', domain: 'Shape', gradeNum: 2, gradeLabel: 'Grade 1–2', tier: 'foundation',
    title: 'Angles in a Triangle (Scalene & Isosceles)',
    syllabus: 'Use the angle sum of a triangle (180°) and properties of isosceles triangles.',
    generate() {
      const type = randInt(0, 2);
      if (type === 0) {
        const a = randInt(35, 80), b = randInt(35, 70);
        const ans = 180 - a - b;
        const visual = `<svg viewBox="0 0 260 150" class="w-full max-w-xs">
          <polygon points="32,130 228,130 108,22" fill="#0f766e" fill-opacity="0.3" stroke="#2dd4bf" stroke-width="2.4"/>
          <text x="60" y="122" fill="#f8fafc" font-size="12" font-weight="700">${a}°</text>
          <text x="172" y="122" fill="#f8fafc" font-size="12" font-weight="700">${b}°</text>
          <text x="103" y="54" fill="#fbbf24" font-size="13" font-weight="800">x°</text>
        </svg>`;
        return {
          mode: 'free',
          visual,
          prompt: `Find the missing angle <strong>x</strong> in the triangle shown.`,
          expected: [String(ans)], displayAnswer: `${ans}°`,
          formatHint: 'Enter a number in degrees.',
          hint: `Calculate 180 − (${a} + ${b}).`,
          solution: `180° − ${a + b}° = <strong>${ans}°</strong>.`
        };
      } else if (type === 1) {
        const apex = randInt(20, 60) * 2;
        const ans = (180 - apex) / 2;
        const visual = `<svg viewBox="0 0 260 155" class="w-full max-w-xs">
          <polygon points="48,135 212,135 130,20" fill="#4f46e5" fill-opacity="0.28" stroke="#818cf8" stroke-width="2.4"/>
          <line x1="81" y1="73" x2="95" y2="83" stroke="#fbbf24" stroke-width="2.4"/>
          <line x1="179" y1="73" x2="165" y2="83" stroke="#fbbf24" stroke-width="2.4"/>
          <text x="130" y="52" fill="#f8fafc" font-size="12" font-weight="700" text-anchor="middle">${apex}°</text>
          <text x="72" y="127" fill="#fbbf24" font-size="13" font-weight="800">x°</text>
        </svg>`;
        return {
          mode: 'free',
          visual,
          prompt: `The diagram shows an <strong>isosceles triangle</strong>. Find the base angle <strong>x</strong>.`,
          expected: [String(ans)], displayAnswer: `${ans}°`,
          formatHint: 'Enter a number in degrees.',
          hint: `Subtract ${apex}° from 180°, then divide by 2.`,
          solution: `(180° − ${apex}°) ÷ 2 = ${180 - apex}° ÷ 2 = <strong>${ans}°</strong>.`
        };
      } else {
        const base = randInt(35, 78);
        const ans = 180 - 2 * base;
        const visual = `<svg viewBox="0 0 260 155" class="w-full max-w-xs">
          <polygon points="48,135 212,135 130,20" fill="#4f46e5" fill-opacity="0.28" stroke="#818cf8" stroke-width="2.4"/>
          <line x1="81" y1="73" x2="95" y2="83" stroke="#fbbf24" stroke-width="2.4"/>
          <line x1="179" y1="73" x2="165" y2="83" stroke="#fbbf24" stroke-width="2.4"/>
          <text x="130" y="52" fill="#fbbf24" font-size="13" font-weight="800" text-anchor="middle">x°</text>
          <text x="68" y="127" fill="#f8fafc" font-size="12" font-weight="700">${base}°</text>
        </svg>`;
        return {
          mode: 'free',
          visual,
          prompt: `The diagram shows an <strong>isosceles triangle</strong>. Find the top angle <strong>x</strong>.`,
          expected: [String(ans)], displayAnswer: `${ans}°`,
          formatHint: 'Enter a number in degrees.',
          hint: `Both base angles are ${base}°. Subtract 2 × ${base}° from 180°.`,
          solution: `180° − (2 × ${base}°) = 180° − ${2 * base}° = <strong>${ans}°</strong>.`
        };
      }
    }
  },

  // Grade 3
  {
    id: 'shp-g3-parallel', domain: 'Shape', gradeNum: 3, gradeLabel: 'Grade 3', tier: 'foundation',
    title: 'Angles in Parallel Lines',
    syllabus: 'Find missing angles using alternate, corresponding, co-interior, and multi-step parallel line rules.',
    generate() {
      const acute = randInt(42, 78);
      const obtuse = 180 - acute;
      const variant = pick([
        { name: 'alternate (acute)', deg: acute, gPos: 'top-BL', xPos: 'bot-TR', ans: acute,
          hint: 'Look for the Z-angle: alternate angles between parallel lines are equal.',
          sol: `Alternate angles are equal, so x = <strong>${acute}°</strong>.` },
        { name: 'alternate (obtuse)', deg: obtuse, gPos: 'top-BR', xPos: 'bot-TL', ans: obtuse,
          hint: 'Alternate (Z) interior angles are equal.',
          sol: `Alternate angles are equal, so x = <strong>${obtuse}°</strong>.` },
        { name: 'corresponding (acute)', deg: acute, gPos: 'top-TR', xPos: 'bot-TR', ans: acute,
          hint: 'Look for the F-angle: corresponding angles are equal.',
          sol: `Corresponding angles are equal, so x = <strong>${acute}°</strong>.` },
        { name: 'corresponding (obtuse)', deg: obtuse, gPos: 'top-BR', xPos: 'bot-BR', ans: obtuse,
          hint: 'Corresponding (F) angles in matching positions are equal.',
          sol: `Corresponding angles are equal, so x = <strong>${obtuse}°</strong>.` },
        { name: 'co-interior (allied)', deg: acute, gPos: 'top-BL', xPos: 'bot-TL', ans: obtuse,
          hint: 'Look for the C-angle: co-interior (allied) angles add up to 180°.',
          sol: `Co-interior angles sum to 180°, so x = 180° − ${acute}° = <strong>${obtuse}°</strong>.` },
        { name: 'co-interior (obtuse given)', deg: obtuse, gPos: 'top-BR', xPos: 'bot-TR', ans: acute,
          hint: 'Co-interior (allied) angles between parallel lines sum to 180°.',
          sol: `Co-interior angles sum to 180°, so x = 180° − ${obtuse}° = <strong>${acute}°</strong>.` },
        { name: 'corresponding + straight line', deg: acute, gPos: 'top-TR', xPos: 'bot-TL', ans: obtuse,
          hint: 'Use corresponding angles first, then angles on a straight line sum to 180°.',
          sol: `Corresponding angle = ${acute}°. On a straight line: x = 180° − ${acute}° = <strong>${obtuse}°</strong>.` },
        { name: 'vertically opposite + alternate', deg: acute, gPos: 'top-TR', xPos: 'bot-BL', ans: acute,
          hint: 'Use vertically opposite angles (or corresponding + vertically opposite).',
          sol: `Corresponding angle is ${acute}° and vertically opposite angles are equal, so x = <strong>${acute}°</strong>.` }
      ]);
      return {
        mode: 'free',
        visual: svgParallelLines(variant.deg, variant.gPos, variant.xPos),
        prompt: `The diagram shows two parallel lines crossed by a transversal. Find the size of angle <strong>x</strong>.`,
        expected: [String(variant.ans)], displayAnswer: `${variant.ans}°`,
        formatHint: 'Enter a number in degrees.',
        hint: variant.hint,
        solution: variant.sol
      };
    }
  },
  {
    id: 'shp-g3-polyext', domain: 'Shape', gradeNum: 3, gradeLabel: 'Grade 3', tier: 'foundation',
    title: 'Interior & Exterior Angles of Polygons',
    syllabus: 'Calculate interior angles, exterior angles, angle sums, and number of sides of polygons.',
    generate() {
      const mode = pick(['ext', 'int', 'sumInt', 'sidesFromInt', 'irregular']);
      const n = pick([5, 6, 8, 9, 10, 12, 15, 18]);
      const ext = 360 / n;
      const intAng = 180 - ext;

      if (mode === 'ext') {
        return {
          mode: 'free',
          prompt: `Find the size of one <strong>exterior angle</strong> of a regular <strong>${n}-sided</strong> polygon.`,
          expected: [String(ext)], displayAnswer: `${ext}°`,
          formatHint: 'Enter a number in degrees.',
          hint: `Divide 360° by ${n}.`,
          solution: `360° ÷ ${n} = <strong>${ext}°</strong>.`
        };
      }
      if (mode === 'int') {
        return {
          mode: 'free',
          prompt: `Find the size of one <strong>interior angle</strong> of a regular <strong>${n}-sided</strong> polygon.`,
          expected: [String(intAng)], displayAnswer: `${intAng}°`,
          formatHint: 'Enter a number in degrees.',
          hint: `First find the exterior angle (360° ÷ ${n} = ${ext}°), then subtract from 180°.`,
          solution: `Exterior = 360° ÷ ${n} = ${ext}°. Interior = 180° − ${ext}° = <strong>${intAng}°</strong>.`
        };
      }
      if (mode === 'sumInt') {
        const sides = pick([5, 6, 7, 8, 9, 10]);
        const names = { 5: 'pentagon', 6: 'hexagon', 7: 'heptagon', 8: 'octagon', 9: 'nonagon', 10: 'decagon' };
        const total = (sides - 2) * 180;
        return {
          mode: 'free',
          prompt: `Calculate the <strong>sum of the interior angles</strong> of a <strong>${names[sides]}</strong> (${sides} sides).`,
          expected: [String(total)], displayAnswer: `${total}°`,
          formatHint: 'Enter a number in degrees.',
          hint: `(${sides} − 2) × 180° = ${sides - 2} × 180°.`,
          solution: `(${sides} − 2) × 180° = ${sides - 2} × 180° = <strong>${total}°</strong>.`
        };
      }
      if (mode === 'sidesFromInt') {
        return {
          mode: 'free',
          prompt: `Each <strong>interior angle</strong> of a regular polygon is <strong>${intAng}°</strong>. How many sides does it have?`,
          expected: [String(n)], displayAnswer: `${n} sides`,
          formatHint: 'Enter a whole number.',
          hint: `Exterior angle = 180° − ${intAng}° = ${ext}°. Then calculate 360° ÷ ${ext}°.`,
          solution: `Exterior = 180° − ${intAng}° = ${ext}°. Number of sides = 360° ÷ ${ext}° = <strong>${n}</strong>.`
        };
      }
      const a1 = randInt(85, 125), a2 = randInt(85, 125), a3 = randInt(85, 120), a4 = randInt(85, 115);
      const ans = 540 - (a1 + a2 + a3 + a4);
      return {
        mode: 'free',
        prompt: `Four interior angles of an irregular <strong>pentagon</strong> are <strong>${a1}°, ${a2}°, ${a3}°, and ${a4}°</strong>. Find the fifth interior angle.`,
        expected: [String(ans)], displayAnswer: `${ans}°`,
        formatHint: 'Enter a number in degrees.',
        hint: `Add the four angles (${a1 + a2 + a3 + a4}°) and subtract from 540°.`,
        solution: `540° − (${a1} + ${a2} + ${a3} + ${a4})° = 540° − ${a1 + a2 + a3 + a4}° = <strong>${ans}°</strong>.`
      };
    }
  },
  {
    id: 'shp-g3-circle', domain: 'Shape', gradeNum: 3, gradeLabel: 'Grade 3', tier: 'foundation',
    title: 'Area of Circles (Radius & Diameter)',
    syllabus: 'Calculate exact areas of circles in terms of π given either the radius or the diameter.',
    generate() {
      const useDiameter = Math.random() < 0.5;
      const r = randInt(3, 12);
      const d = 2 * r;
      const coeff = r * r;
      return {
        mode: 'free',
        visual: svgCircleArea(useDiameter ? d : r, useDiameter),
        prompt: useDiameter
          ? `A circle has <strong>diameter ${d} cm</strong>. Give its <strong>area</strong> in terms of <strong>π</strong> (e.g. 25pi).`
          : `A circle has <strong>radius ${r} cm</strong>. Give its <strong>area</strong> in terms of <strong>π</strong> (e.g. 25pi).`,
        expected: [`${coeff}pi`, String(roundTo(coeff * Math.PI, 2))], displayAnswer: `${coeff}π cm²`,
        formatHint: 'Give your answer in terms of π (e.g. 25pi).',
        hint: useDiameter ? `Radius = ${d} ÷ 2 = ${r} cm. Then square ${r} and multiply by π.` : `Square ${r} and multiply by π.`,
        solution: useDiameter
          ? `r = ${d} ÷ 2 = ${r} cm ⇒ Area = π × ${r}² = <strong>${coeff}π cm²</strong>.`
          : `Area = π × ${r}² = <strong>${coeff}π cm²</strong>.`
      };
    }
  },

  // Grade 4
  {
    id: 'shp-g4-pyth', domain: 'Shape', gradeNum: 4, gradeLabel: 'Grade 4', tier: 'foundation',
    title: 'Pythagoras Theorem (2D)',
    syllabus: 'Find missing hypotenuses and shorter sides in right-angled triangles using a² + b² = c².',
    generate() {
      const triples = [
        [3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17],
        [7, 24, 25], [9, 12, 15], [12, 16, 20], [10, 24, 26]
      ];
      const [a, b, c] = pick(triples);
      const findHyp = Math.random() < 0.45;
      if (findHyp) {
        return {
          mode: 'free',
          visual: svgRightTriangle(`${a} cm`, `${b} cm`, 'x'),
          prompt: `Find the length of the hypotenuse <strong>x</strong>.`,
          expected: [String(c)], displayAnswer: `${c} cm`,
          formatHint: 'Enter a number in cm.',
          hint: `Use a² + b² = c²: √(${a}² + ${b}²).`,
          solution: `x = √(${a * a} + ${b * b}) = √${c * c} = <strong>${c} cm</strong>.`
        };
      }
      const askBase = Math.random() < 0.5;
      const ans = askBase ? a : b;
      const known = askBase ? b : a;
      return {
        mode: 'free',
        visual: askBase
          ? svgRightTriangle('x', `${known} cm`, `${c} cm`)
          : svgRightTriangle(`${known} cm`, 'x', `${c} cm`),
        prompt: `Find the length of the shorter side <strong>x</strong>.`,
        expected: [String(ans)], displayAnswer: `${ans} cm`,
        formatHint: 'Enter a number in cm.',
        hint: `Use x² = c² − b²: √(${c}² − ${known}²).`,
        solution: `x = √(${c * c} − ${known * known}) = √${ans * ans} = <strong>${ans} cm</strong>.`
      };
    }
  },
  {
    id: 'shp-g4-bearing', domain: 'Shape', gradeNum: 4, gradeLabel: 'Grade 4', tier: 'foundation',
    title: 'Three-Figure Bearings',
    syllabus: 'Measure bearings clockwise from North and find the bearing of A from B given B from A.',
    generate() {
      const deg = randInt(15, 345);
      const ans = deg < 180 ? deg + 180 : deg - 180;
      const degStr = String(deg).padStart(3, '0');
      const ansStr = String(ans).padStart(3, '0');
      return {
        mode: 'free',
        visual: svgBearing(deg),
        prompt: `The bearing of <strong>B from A</strong> is <strong>${degStr}°</strong>. Work out the bearing of <strong>A from B</strong>.`,
        expected: [ansStr, String(ans)], displayAnswer: `${ansStr}°`,
        formatHint: 'Enter a 3-figure bearing (e.g. 045).',
        hint: deg < 180
          ? `Since ${degStr}° < 180°, add 180°.`
          : `Since ${degStr}° ≥ 180°, subtract 180°.`,
        solution: `${degStr}° ${deg < 180 ? '+' : '−'} 180° = <strong>${ansStr}°</strong>.`
      };
    }
  },
  {
    id: 'shp-g4-prism', domain: 'Shape', gradeNum: 4, gradeLabel: 'Grade 4', tier: 'foundation',
    title: 'Volume of Prisms',
    syllabus: 'Calculate volume using Cross-Sectional Area × Length.',
    generate() {
      const area = randInt(8, 24), len = randInt(4, 11);
      const vol = area * len;
      return {
        mode: 'free',
        prompt: `A prism has cross-sectional area <strong>${area} cm²</strong> and length <strong>${len} cm</strong>. Find its volume.`,
        expected: [String(vol)], displayAnswer: `${vol} cm³`,
        formatHint: 'Enter a number in cm³.',
        hint: `Multiply ${area} × ${len}.`,
        solution: `${area} × ${len} = <strong>${vol} cm³</strong>.`
      };
    }
  },

  // Grade 5
  {
    id: 'shp-g5-sin', domain: 'Shape', gradeNum: 5, gradeLabel: 'Grade 5', tier: 'foundation',
    title: 'SOHCAHTOA: Finding Missing Sides',
    syllabus: 'Find missing opposite, adjacent, and hypotenuse sides using sin, cos, and tan.',
    generate() {
      const deg = pick([25, 30, 35, 40, 48, 55, 62]);
      const rad = (deg * Math.PI) / 180;
      const type = randInt(0, 3);

      if (type === 0) {
        const hyp = randInt(8, 20);
        const ans = roundTo(hyp * Math.sin(rad), 1);
        return {
          mode: 'free',
          strictDp: 1,
          visual: svgRightTriangle('', 'x', `${hyp} cm`, `${deg}°`),
          prompt: `Use trigonometry to find <strong>x</strong> to <strong>1 decimal place</strong>.`,
          expected: [ans.toFixed(1), String(ans)], displayAnswer: `${ans.toFixed(1)} cm`,
          formatHint: 'Give your answer in cm to 1 d.p.',
          hint: `sin(${deg}°) = x / ${hyp} ⇒ x = ${hyp} × sin(${deg}°).`,
          solution: `x = ${hyp} × sin(${deg}°) = <strong>${ans.toFixed(1)} cm</strong>.`
        };
      }
      if (type === 1) {
        const hyp = randInt(8, 20);
        const ans = roundTo(hyp * Math.cos(rad), 1);
        return {
          mode: 'free',
          strictDp: 1,
          visual: svgRightTriangle('x', '', `${hyp} cm`, `${deg}°`),
          prompt: `Use trigonometry to find <strong>x</strong> to <strong>1 decimal place</strong>.`,
          expected: [ans.toFixed(1), String(ans)], displayAnswer: `${ans.toFixed(1)} cm`,
          formatHint: 'Give your answer in cm to 1 d.p.',
          hint: `cos(${deg}°) = x / ${hyp} ⇒ x = ${hyp} × cos(${deg}°).`,
          solution: `x = ${hyp} × cos(${deg}°) = <strong>${ans.toFixed(1)} cm</strong>.`
        };
      }
      if (type === 2) {
        const adj = randInt(6, 16);
        const ans = roundTo(adj * Math.tan(rad), 1);
        return {
          mode: 'free',
          strictDp: 1,
          visual: svgRightTriangle(`${adj} cm`, 'x', '', `${deg}°`),
          prompt: `Use trigonometry to find <strong>x</strong> to <strong>1 decimal place</strong>.`,
          expected: [ans.toFixed(1), String(ans)], displayAnswer: `${ans.toFixed(1)} cm`,
          formatHint: 'Give your answer in cm to 1 d.p.',
          hint: `tan(${deg}°) = x / ${adj} ⇒ x = ${adj} × tan(${deg}°).`,
          solution: `x = ${adj} × tan(${deg}°) = <strong>${ans.toFixed(1)} cm</strong>.`
        };
      }
      const opp = randInt(5, 14);
      const ans = roundTo(opp / Math.sin(rad), 1);
      return {
        mode: 'free',
        strictDp: 1,
        visual: svgRightTriangle('', `${opp} cm`, 'x', `${deg}°`),
        prompt: `Use trigonometry to find the hypotenuse <strong>x</strong> to <strong>1 decimal place</strong>.`,
        expected: [ans.toFixed(1), String(ans)], displayAnswer: `${ans.toFixed(1)} cm`,
        formatHint: 'Give your answer in cm to 1 d.p.',
        hint: `sin(${deg}°) = ${opp} / x ⇒ x = ${opp} ÷ sin(${deg}°).`,
        solution: `x = ${opp} ÷ sin(${deg}°) = <strong>${ans.toFixed(1)} cm</strong>.`
      };
    }
  },
  {
    id: 'shp-g5-cos', domain: 'Shape', gradeNum: 5, gradeLabel: 'Grade 5', tier: 'foundation',
    title: 'SOHCAHTOA: Finding Missing Angles',
    syllabus: 'Find missing angles in right-angled triangles using inverse sin⁻¹, cos⁻¹, and tan⁻¹.',
    generate() {
      const type = randInt(0, 2);
      if (type === 0) {
        const hyp = randInt(10, 22);
        const adj = randInt(4, hyp - 2);
        const ans = roundTo((Math.acos(adj / hyp) * 180) / Math.PI, 1);
        return {
          mode: 'free',
          strictDp: 1,
          visual: svgRightTriangle(`${adj} cm`, '', `${hyp} cm`, 'θ'),
          prompt: `Find angle <strong>θ</strong> in degrees to <strong>1 decimal place</strong>.`,
          expected: [ans.toFixed(1), String(ans)], displayAnswer: `${ans.toFixed(1)}°`,
          formatHint: 'Give your answer in degrees to 1 d.p.',
          hint: `cos(θ) = ${adj} / ${hyp} ⇒ θ = cos⁻¹(${adj}/${hyp}).`,
          solution: `θ = cos<sup>−1</sup>(${adj}/${hyp}) = <strong>${ans.toFixed(1)}°</strong>.`
        };
      }
      if (type === 1) {
        const hyp = randInt(10, 22);
        const opp = randInt(4, hyp - 2);
        const ans = roundTo((Math.asin(opp / hyp) * 180) / Math.PI, 1);
        return {
          mode: 'free',
          strictDp: 1,
          visual: svgRightTriangle('', `${opp} cm`, `${hyp} cm`, 'θ'),
          prompt: `Find angle <strong>θ</strong> in degrees to <strong>1 decimal place</strong>.`,
          expected: [ans.toFixed(1), String(ans)], displayAnswer: `${ans.toFixed(1)}°`,
          formatHint: 'Give your answer in degrees to 1 d.p.',
          hint: `sin(θ) = ${opp} / ${hyp} ⇒ θ = sin⁻¹(${opp}/${hyp}).`,
          solution: `θ = sin<sup>−1</sup>(${opp}/${hyp}) = <strong>${ans.toFixed(1)}°</strong>.`
        };
      }
      const adj = randInt(5, 16);
      const opp = randInt(5, 16);
      const ans = roundTo((Math.atan(opp / adj) * 180) / Math.PI, 1);
      return {
        mode: 'free',
        strictDp: 1,
        visual: svgRightTriangle(`${adj} cm`, `${opp} cm`, '', 'θ'),
        prompt: `Find angle <strong>θ</strong> in degrees to <strong>1 decimal place</strong>.`,
        expected: [ans.toFixed(1), String(ans)], displayAnswer: `${ans.toFixed(1)}°`,
        formatHint: 'Give your answer in degrees to 1 d.p.',
        hint: `tan(θ) = ${opp} / ${adj} ⇒ θ = tan⁻¹(${opp}/${adj}).`,
        solution: `θ = tan<sup>−1</sup>(${opp}/${adj}) = <strong>${ans.toFixed(1)}°</strong>.`
      };
    }
  },
  {
    id: 'shp-g5-simlen', domain: 'Shape', gradeNum: 5, gradeLabel: 'Grade 5', tier: 'foundation',
    title: 'Similar Shapes: Length Scale Factor',
    syllabus: 'Find missing lengths in similar shapes by finding the scale factor k first (both enlarging and reducing).',
    generate() {
      const k = pick([1.5, 2, 2.5, 3, 4]);
      const baseSmall = randInt(3, 8) * 2;
      const baseLarge = baseSmall * k;
      const sideSmall = randInt(3, 9) * 2;
      const sideLarge = sideSmall * k;
      const findLarger = Math.random() < 0.5;
      const ans = findLarger ? sideLarge : sideSmall;
      return {
        mode: 'free',
        visual: svgSimilarShapes(k, `${baseSmall} cm`, `${baseLarge} cm`),
        prompt: findLarger
          ? `Two shapes are mathematically similar. Their bases are <strong>${baseSmall} cm</strong> and <strong>${baseLarge} cm</strong>. If a side on the smaller shape is <strong>${sideSmall} cm</strong>, find the corresponding side on the larger shape.`
          : `Two shapes are mathematically similar. Their bases are <strong>${baseSmall} cm</strong> and <strong>${baseLarge} cm</strong>. If a side on the larger shape is <strong>${sideLarge} cm</strong>, find the corresponding side on the smaller shape.`,
        expected: [String(ans)], displayAnswer: `${ans} cm`,
        formatHint: 'Enter a number in cm.',
        hint: `Length scale factor k = ${baseLarge} ÷ ${baseSmall} = ${k}. ${findLarger ? 'Multiply' : 'Divide'} by ${k}.`,
        solution: `Scale factor k = ${baseLarge} ÷ ${baseSmall} = ${k}. Missing side = ${findLarger ? `${sideSmall} × ${k}` : `${sideLarge} ÷ ${k}`} = <strong>${ans} cm</strong>.`
      };
    }
  },

  // Grade 6 (Higher)
  {
    id: 'shp-g6-circ1', domain: 'Shape', gradeNum: 6, gradeLabel: 'Grade 6', tier: 'higher',
    title: 'Circle Theorem: Centre vs Circumference',
    syllabus: 'Apply the rule that the angle at the centre is twice the angle at the circumference (forward and reverse).',
    generate() {
      const askCentre = Math.random() < 0.5;
      const circum = randInt(24, 68);
      const centre = circum * 2;
      if (askCentre) {
        return {
          mode: 'free',
          visual: svgCircleTheorem('x°', `${circum}°`),
          prompt: `O is the centre of the circle. The angle at the circumference is <strong>${circum}°</strong>. Find angle <strong>x</strong> at the centre.`,
          expected: [String(centre)], displayAnswer: `${centre}°`,
          formatHint: 'Enter a number in degrees.',
          hint: `The angle at the centre is twice the angle at the circumference: 2 × ${circum}°.`,
          solution: `2 × ${circum}° = <strong>${centre}°</strong>.`
        };
      }
      return {
        mode: 'free',
        visual: svgCircleTheorem(`${centre}°`, 'x°'),
        prompt: `O is the centre of the circle. The angle at the centre is <strong>${centre}°</strong>. Find angle <strong>x</strong> at the circumference.`,
        expected: [String(circum)], displayAnswer: `${circum}°`,
        formatHint: 'Enter a number in degrees.',
        hint: `Halve the angle at the centre: ${centre} ÷ 2.`,
        solution: `${centre}° ÷ 2 = <strong>${circum}°</strong>.`
      };
    }
  },
  {
    id: 'shp-g6-cyclic', domain: 'Shape', gradeNum: 6, gradeLabel: 'Grade 6', tier: 'higher',
    title: 'Cyclic Quadrilaterals & Tangent-Radius',
    syllabus: 'Apply cyclic quadrilateral opposite angles (sum to 180°) and tangent-radius right angles (90°).',
    generate() {
      const useTangent = Math.random() < 0.45;
      if (useTangent) {
        const angleO = randInt(28, 66);
        const ans = 90 - angleO;
        return {
          mode: 'free',
          visual: svgCircleTangent(angleO),
          prompt: `A tangent meets the radius at 90°. If the angle at centre O is <strong>${angleO}°</strong>, find angle <strong>x</strong>.`,
          expected: [String(ans)], displayAnswer: `${ans}°`,
          formatHint: 'Enter a number in degrees.',
          hint: `Angles in the right-angled triangle add up to 180°: 180 − (90 + ${angleO}).`,
          solution: `180° − 90° − ${angleO}° = <strong>${ans}°</strong>.`
        };
      }
      const opp = randInt(62, 128);
      const ans = 180 - opp;
      return {
        mode: 'free',
        visual: svgCyclicQuad(opp),
        prompt: `All four vertices touch the circle (cyclic quadrilateral). Opposite angle is <strong>${opp}°</strong>. Find <strong>x</strong>.`,
        expected: [String(ans)], displayAnswer: `${ans}°`,
        formatHint: 'Enter a number in degrees.',
        hint: `Opposite angles in a cyclic quadrilateral add up to 180°: 180 − ${opp}.`,
        solution: `180° − ${opp}° = <strong>${ans}°</strong>.`
      };
    }
  },
  {
    id: 'shp-g6-sector', domain: 'Shape', gradeNum: 6, gradeLabel: 'Grade 6', tier: 'higher',
    title: 'Arc Length & Sector Area (Varied Angles)',
    syllabus: 'Calculate exact arc lengths and sector areas in terms of π for arbitrary central angles θ.',
    generate() {
      const askArc = Math.random() < 0.5;
      const combos = [
        [30, 6], [30, 12], [40, 9], [45, 4], [45, 8], [45, 12],
        [60, 3], [60, 6], [60, 9], [60, 12], [72, 5], [72, 10],
        [90, 4], [90, 6], [90, 8], [90, 10], [120, 3], [120, 6], [120, 9],
        [135, 4], [135, 8], [150, 6], [150, 12], [240, 3], [240, 6]
      ];
      const [deg, r] = pick(combos);
      const fracNum = deg / gcd(deg, 360);
      const fracDen = 360 / gcd(deg, 360);
      const coeff = askArc ? (deg / 360) * 2 * r : (deg / 360) * r * r;
      const exactNum = roundTo(coeff * Math.PI, 2);
      const measure = askArc ? 'arc length' : 'area';
      const unit = askArc ? 'cm' : 'cm²';
      const formulaHint = askArc
        ? `Arc length = (${deg}/360) × 2 × π × ${r} = (${fracNum}/${fracDen}) × ${2 * r}π.`
        : `Sector area = (${deg}/360) × π × ${r}² = (${fracNum}/${fracDen}) × ${r * r}π.`;
      return {
        mode: 'free',
        visual: svgDynamicSector(r, deg),
        prompt: `A sector has radius <strong>r = ${r} cm</strong> and angle <strong>θ = ${deg}°</strong>. Find its <strong>${measure}</strong> in terms of <strong>π</strong> (e.g. 6pi).`,
        expected: [`${coeff}pi`, String(exactNum)], displayAnswer: `${coeff}π ${unit}`,
        formatHint: 'Give your answer in terms of π (e.g. 6pi).',
        hint: formulaHint,
        solution: `(${deg}/360) × ${askArc ? `2π(${r})` : `π(${r}²)`} = <strong>${coeff}π ${unit}</strong>.`
      };
    }
  },
  {
    id: 'shp-g6-simarea', domain: 'Shape', gradeNum: 6, gradeLabel: 'Grade 6', tier: 'higher',
    title: 'Similar Shapes: Area Scale Factor (k²)',
    syllabus: 'Calculate areas of similar shapes using Area Scale Factor = k² (both enlarging and reducing).',
    generate() {
      const k = pick([2, 3, 4, 5]);
      const baseSmall = randInt(2, 6);
      const baseLarge = baseSmall * k;
      const areaSmall = randInt(4, 15);
      const areaLarge = areaSmall * k * k;
      const findLarger = Math.random() < 0.5;
      const ans = findLarger ? areaLarge : areaSmall;
      return {
        mode: 'free',
        visual: svgSimilarShapes(k, `${baseSmall} cm`, `${baseLarge} cm`),
        prompt: findLarger
          ? `Two similar shapes have bases <strong>${baseSmall} cm</strong> and <strong>${baseLarge} cm</strong>. The smaller shape has area <strong>${areaSmall} cm²</strong>. Find the area of the larger shape.`
          : `Two similar shapes have bases <strong>${baseSmall} cm</strong> and <strong>${baseLarge} cm</strong>. The larger shape has area <strong>${areaLarge} cm²</strong>. Find the area of the smaller shape.`,
        expected: [String(ans)], displayAnswer: `${ans} cm²`,
        formatHint: 'Enter a number in cm².',
        hint: `Length SF k = ${baseLarge} ÷ ${baseSmall} = ${k}, so Area SF = ${k}² = ${k * k}. ${findLarger ? 'Multiply' : 'Divide'} by ${k * k}.`,
        solution: `Area SF = ${k}² = ${k * k}. Area = ${findLarger ? `${areaSmall} × ${k * k}` : `${areaLarge} ÷ ${k * k}`} = <strong>${ans} cm²</strong>.`
      };
    }
  },

  // Grade 7 (Higher)
  {
    id: 'shp-g7-simvol', domain: 'Shape', gradeNum: 7, gradeLabel: 'Grade 7', tier: 'higher',
    title: 'Similar Solids: Volume Scale Factor (k³)',
    syllabus: 'Find volumes of similar 3D solids using Volume Scale Factor = k³ (given linear dimensions or scale factor).',
    generate() {
      const k = pick([2, 3, 4]);
      const hSmall = randInt(2, 5);
      const hLarge = hSmall * k;
      const vSmall = randInt(5, 25);
      const vLarge = vSmall * k * k * k;
      const findLarger = Math.random() < 0.55;
      const ans = findLarger ? vLarge : vSmall;
      return {
        mode: 'free',
        visual: svgSimilarShapes(k, `h = ${hSmall} cm`, `h = ${hLarge} cm`),
        prompt: findLarger
          ? `Two mathematically similar solids have heights <strong>${hSmall} cm</strong> and <strong>${hLarge} cm</strong>. The smaller solid has volume <strong>${vSmall} cm³</strong>. Find the volume of the larger solid.`
          : `Two mathematically similar solids have heights <strong>${hSmall} cm</strong> and <strong>${hLarge} cm</strong>. The larger solid has volume <strong>${vLarge} cm³</strong>. Find the volume of the smaller solid.`,
        expected: [String(ans)], displayAnswer: `${ans} cm³`,
        formatHint: 'Enter a number in cm³.',
        hint: `Length SF k = ${hLarge} ÷ ${hSmall} = ${k}, so Volume SF = ${k}³ = ${k * k * k}.`,
        solution: `Volume SF = ${k}³ = ${k * k * k}. Volume = ${findLarger ? `${vSmall} × ${k * k * k}` : `${vLarge} ÷ ${k * k * k}`} = <strong>${ans} cm³</strong>.`
      };
    }
  },
  {
    id: 'shp-g7-vec', domain: 'Shape', gradeNum: 7, gradeLabel: 'Grade 7', tier: 'higher',
    title: 'Vector Geometry (Triangle & Midpoint Paths)',
    syllabus: 'Express vectors AB, BA, and midpoints M in terms of base vectors a and b.',
    generate() {
      const mode = pick(['AB', 'BA', 'OM_mid', 'AM_mid']);
      if (mode === 'AB') {
        const mc = makeMC('b - a', ['a - b', 'a + b', '-a - b']);
        return {
          mode: 'mc',
          visual: svgVectorTriangle('OA = a', 'AB = ?', 'OB = b'),
          prompt: `In triangle OAB, <strong>OA = a</strong> and <strong>OB = b</strong>. Find the vector <strong>AB</strong>.`,
          ...mc,
          hint: 'Travel from A → O (−a) and then O → B (+b).',
          solution: `AB = AO + OB = −a + b = <strong>b − a</strong>.`
        };
      }
      if (mode === 'BA') {
        const mc = makeMC('a - b', ['b - a', 'a + b', '-a - b']);
        return {
          mode: 'mc',
          visual: svgVectorTriangle('OA = a', 'BA = ?', 'OB = b'),
          prompt: `In triangle OAB, <strong>OA = a</strong> and <strong>OB = b</strong>. Find the vector <strong>BA</strong>.`,
          ...mc,
          hint: 'Travel from B → O (−b) and then O → A (+a).',
          solution: `BA = BO + OA = −b + a = <strong>a − b</strong>.`
        };
      }
      if (mode === 'OM_mid') {
        const mc = makeMC('0.5a + 0.5b', ['a + b', '0.5b - 0.5a', '0.5a - 0.5b']);
        return {
          mode: 'mc',
          visual: svgVectorTriangle('OA = a', 'M = midpoint of AB', 'OB = b'),
          prompt: `In triangle OAB, <strong>OA = a</strong>, <strong>OB = b</strong>, and <strong>M</strong> is the midpoint of AB. Find <strong>OM</strong>.`,
          ...mc,
          hint: 'OM = OA + ½AB = a + ½(b − a).',
          solution: `OM = a + 0.5(b − a) = <strong>0.5a + 0.5b</strong>.`
        };
      }
      const mc = makeMC('0.5b - 0.5a', ['0.5a - 0.5b', '0.5a + 0.5b', 'b - a']);
      return {
        mode: 'mc',
        visual: svgVectorTriangle('OA = a', 'M = midpoint of AB', 'OB = b'),
        prompt: `In triangle OAB, <strong>OA = a</strong>, <strong>OB = b</strong>, and <strong>M</strong> is the midpoint of AB. Find <strong>AM</strong>.`,
        ...mc,
        hint: 'AM is half of AB, and AB = b − a.',
        solution: `AM = 0.5(AB) = 0.5(b − a) = <strong>0.5b − 0.5a</strong>.`
      };
    }
  },
  {
    id: 'shp-g7-triareasin', domain: 'Shape', gradeNum: 7, gradeLabel: 'Grade 7', tier: 'higher',
    title: 'Area of Any Triangle (½ab sin C)',
    syllabus: 'Calculate the area of non-right-angled triangles across acute and obtuse angles using ½ab sin C.',
    generate() {
      const a = randInt(5, 14), b = randInt(6, 15);
      const deg = pick([28, 30, 35, 42, 50, 58, 65, 75, 105, 115, 120, 130, 135, 145]);
      const area = roundTo(0.5 * a * b * Math.sin((deg * Math.PI) / 180), 1);
      return {
        mode: 'free',
        strictDp: 1,
        visual: svgCalcTriangle(`${a} cm`, `${b} cm`, deg),
        prompt: `Find the area of the triangle shown to <strong>1 decimal place</strong>.`,
        expected: [area.toFixed(1), String(area)], displayAnswer: `${area.toFixed(1)} cm²`,
        formatHint: 'Give your answer in cm² to 1 d.p.',
        hint: `Use Area = 0.5 × ${a} × ${b} × sin(${deg}°).`,
        solution: `0.5 × ${a} × ${b} × sin(${deg}°) = <strong>${area.toFixed(1)} cm²</strong>.`
      };
    }
  },

  // Grade 8 (Higher)
  {
    id: 'shp-g8-conevol', domain: 'Shape', gradeNum: 8, gradeLabel: 'Grade 8', tier: 'higher',
    title: 'Volume of Cones (Forward & Reverse)',
    syllabus: 'Calculate exact cone volume (⅓πr²h) or solve backwards for radius r or height h.',
    generate() {
      const mode = pick(['vol', 'findH', 'findR']);
      if (mode === 'vol') {
        const r = pick([3, 4, 5, 6, 7, 8, 9]);
        const h = r % 3 === 0 ? randInt(4, 12) : pick([3, 6, 9, 12, 15]);
        const coeff = (r * r * h) / 3;
        return {
          mode: 'free',
          visual: svgConeOrSphere('Cone', `r = ${r} cm, h = ${h} cm`),
          prompt: `A cone has base radius <strong>r = ${r} cm</strong> and height <strong>h = ${h} cm</strong>. Find its volume in terms of <strong>π</strong> (e.g. 12pi).`,
          expected: [`${coeff}pi`, String(roundTo(coeff * Math.PI, 2))], displayAnswer: `${coeff}π cm³`,
          formatHint: 'Give your answer in terms of π (e.g. 12pi).',
          hint: `Calculate (1/3) × ${r}² × ${h} and attach π.`,
          solution: `(1/3) × π × ${r}² × ${h} = <strong>${coeff}π cm³</strong>.`
        };
      }
      if (mode === 'findH') {
        const r = pick([2, 3, 4, 5, 6]);
        const h = randInt(4, 12);
        const volCoeff = (r * r * h) / 3;
        if (!Number.isInteger(volCoeff)) {
          const r2 = 3, h2 = randInt(4, 11), vc2 = 3 * h2;
          return {
            mode: 'free',
            visual: svgConeOrSphere('Cone', `r = ${r2} cm, V = ${vc2}π cm³`),
            prompt: `A cone has base radius <strong>r = ${r2} cm</strong> and volume <strong>${vc2}π cm³</strong>. Find its vertical height <strong>h</strong>.`,
            expected: [String(h2)], displayAnswer: `${h2} cm`,
            formatHint: 'Enter a whole number in cm.',
            hint: `Use (1/3)πr²h = ${vc2}π ⇒ (1/3)(${r2 * r2})h = ${vc2}.`,
            solution: `(1/3) × ${r2 * r2} × h = ${vc2} ⇒ 3h = ${vc2} ⇒ h = <strong>${h2} cm</strong>.`
          };
        }
        return {
          mode: 'free',
          visual: svgConeOrSphere('Cone', `r = ${r} cm, V = ${volCoeff}π cm³`),
          prompt: `A cone has base radius <strong>r = ${r} cm</strong> and volume <strong>${volCoeff}π cm³</strong>. Find its vertical height <strong>h</strong>.`,
          expected: [String(h)], displayAnswer: `${h} cm`,
          formatHint: 'Enter a whole number in cm.',
          hint: `Cancel π: (1/3) × ${r * r} × h = ${volCoeff}.`,
          solution: `h = (3 × ${volCoeff}) ÷ ${r * r} = <strong>${h} cm</strong>.`
        };
      }
      const r = pick([2, 3, 4, 5, 6]);
      const h = pick([3, 6, 9, 12]);
      const volCoeff = (r * r * h) / 3;
      return {
        mode: 'free',
        visual: svgConeOrSphere('Cone', `h = ${h} cm, V = ${volCoeff}π cm³`),
        prompt: `A cone has vertical height <strong>h = ${h} cm</strong> and volume <strong>${volCoeff}π cm³</strong>. Find its base radius <strong>r</strong>.`,
        expected: [String(r)], displayAnswer: `${r} cm`,
        formatHint: 'Enter a whole number in cm.',
        hint: `Cancel π: (1/3) × r² × ${h} = ${volCoeff}, so r² = ${r * r}.`,
        solution: `${h / 3}r² = ${volCoeff} ⇒ r² = ${r * r} ⇒ r = <strong>${r} cm</strong>.`
      };
    }
  },
  {
    id: 'shp-g8-sphere', domain: 'Shape', gradeNum: 8, gradeLabel: 'Grade 8', tier: 'higher',
    title: 'Sphere Surface Area & Volume',
    syllabus: 'Calculate exact surface area (4πr²) and volume ((4/3)πr³) of spheres and hemispheres in terms of π.',
    generate() {
      const mode = pick(['sa', 'vol', 'hemiSA']);
      if (mode === 'sa') {
        const r = randInt(2, 9);
        const coeff = 4 * r * r;
        return {
          mode: 'free',
          visual: svgSphere(r),
          prompt: `A sphere has radius <strong>r = ${r} cm</strong>. Find its <strong>surface area</strong> in terms of <strong>π</strong> (e.g. 36pi).`,
          expected: [`${coeff}pi`, String(roundTo(coeff * Math.PI, 2))], displayAnswer: `${coeff}π cm²`,
          formatHint: 'Give your answer in terms of π (e.g. 36pi).',
          hint: `Surface area = 4 × π × ${r}².`,
          solution: `4 × π × ${r}² = <strong>${coeff}π cm²</strong>.`
        };
      }
      if (mode === 'vol') {
        const r = pick([3, 6, 9]);
        const coeff = (4 * r * r * r) / 3;
        return {
          mode: 'free',
          visual: svgSphere(r),
          prompt: `A sphere has radius <strong>r = ${r} cm</strong>. Find its <strong>volume</strong> in terms of <strong>π</strong> (e.g. 36pi).`,
          expected: [`${coeff}pi`, String(roundTo(coeff * Math.PI, 2))], displayAnswer: `${coeff}π cm³`,
          formatHint: 'Give your answer in terms of π (e.g. 36pi).',
          hint: `Volume = (4/3) × π × ${r}³.`,
          solution: `(4/3) × π × ${r}³ = <strong>${coeff}π cm³</strong>.`
        };
      }
      const r = randInt(2, 8);
      const coeff = 3 * r * r;
      return {
        mode: 'free',
        visual: svgSphere(r),
        prompt: `A <strong>solid hemisphere</strong> has radius <strong>r = ${r} cm</strong>. Find its <strong>total surface area</strong> (curved surface + flat circular base) in terms of <strong>π</strong>.`,
        expected: [`${coeff}pi`, String(roundTo(coeff * Math.PI, 2))], displayAnswer: `${coeff}π cm²`,
        formatHint: 'Give your answer in terms of π (e.g. 27pi).',
        hint: `Curved area = 2πr² and flat circle base = πr², giving 3πr².`,
        solution: `2π(${r}²) + π(${r}²) = 3π(${r}²) = <strong>${coeff}π cm²</strong>.`
      };
    }
  },
  {
    id: 'shp-g8-chord', domain: 'Shape', gradeNum: 8, gradeLabel: 'Grade 8', tier: 'higher',
    title: 'Intersecting Chords Theorem',
    syllabus: 'Apply AE × EB = CE × ED for intersecting chords inside a circle.',
    generate() {
      const pairs = [
        [3, 8, 4, 6], [4, 9, 6, 6], [2, 12, 3, 8], [3, 10, 5, 6],
        [4, 10, 5, 8], [2, 9, 3, 6], [6, 8, 4, 12], [5, 12, 6, 10]
      ];
      const [a, b, c, d] = pick(pairs);
      return {
        mode: 'free',
        visual: svgIntersectingChords(a, b, c, 'x'),
        prompt: `Two chords intersect inside a circle. Segments on the first chord are <strong>${a} cm</strong> and <strong>${b} cm</strong>. Segments on the second are <strong>${c} cm</strong> and <strong>x cm</strong>. Find <strong>x</strong>.`,
        expected: [String(d)], displayAnswer: `${d} cm`,
        formatHint: 'Enter a number in cm.',
        hint: `Use AE × EB = CE × ED: ${a} × ${b} = ${c} × x.`,
        solution: `${a} × ${b} = ${c}x ⇒ ${a * b} = ${c}x ⇒ x = <strong>${d} cm</strong>.`
      };
    }
  },

  // Grade 9 (Higher)
  {
    id: 'shp-g9-3dpyth', domain: 'Shape', gradeNum: 9, gradeLabel: 'Grade 9', tier: 'higher',
    title: '3D Pythagoras Space Diagonal',
    syllabus: 'Calculate the 3D space diagonal of a cuboid using d = √(l² + w² + h²).',
    generate() {
      const quads = [
        [2, 3, 6, 7],
        [1, 4, 8, 9],
        [2, 6, 9, 11],
        [3, 4, 12, 13],
        [4, 6, 12, 14],
        [2, 10, 11, 15],
        [4, 8, 19, 21]
      ];
      const [l, w, h, d] = pick(quads);
      return {
        mode: 'free',
        visual: svgCuboid3D(l, w, h),
        prompt: `A cuboid measures <strong>${l} cm × ${w} cm × ${h} cm</strong>. Find the exact length of its internal 3D space diagonal.`,
        expected: [String(d)], displayAnswer: `${d} cm`,
        formatHint: 'Enter a whole number in cm.',
        hint: `Calculate √(${l}² + ${w}² + ${h}²).`,
        solution: `√(${l * l} + ${w * w} + ${h * h}) = √${d * d} = <strong>${d} cm</strong>.`
      };
    }
  },
  {
    id: 'shp-g9-3dtrig', domain: 'Shape', gradeNum: 9, gradeLabel: 'Grade 9', tier: 'higher',
    title: '3D Trigonometry (Angle of Elevation)',
    syllabus: 'Find the angle between a space diagonal and the base of a cuboid.',
    generate() {
      const l = 6, w = 8, h = randInt(5, 12);
      const baseDiag = 10;
      const ans = roundTo((Math.atan(h / baseDiag) * 180) / Math.PI, 1);
      return {
        mode: 'free',
        strictDp: 1,
        visual: svgCuboid3D(l, w, h),
        prompt: `A cuboid has base <strong>6 cm × 8 cm</strong> and height <strong>${h} cm</strong>. Find the angle between the space diagonal and the base to <strong>1 decimal place</strong>.`,
        expected: [ans.toFixed(1), String(ans)], displayAnswer: `${ans.toFixed(1)}°`,
        formatHint: 'Give your answer in degrees to 1 d.p.',
        hint: `Base diagonal = √(6² + 8²) = 10 cm. Use tan(θ) = ${h} / 10.`,
        solution: `tan<sup>−1</sup>(${h}/10) = <strong>${ans.toFixed(1)}°</strong>.`
      };
    }
  },

  // =======================================================================
  // 4. DATA (STEALTH) — 18 INDIVIDUAL LEARNING OBJECTIVES
  // =======================================================================
  // Grade 1–2
  {
    id: 'dat-g2-mean', domain: 'Data', gradeNum: 2, gradeLabel: 'Grade 1–2', tier: 'foundation',
    title: 'Calculating the Mean',
    syllabus: 'Calculate the arithmetic mean from a list of numbers.',
    generate() {
      const mean = randInt(5, 11);
      const a = mean - 2, b = mean - 1, c = mean + 1, d = mean + 2;
      const nums = shuffle([a, b, c, d]);
      return {
        mode: 'free',
        prompt: `Calculate the <strong>mean</strong> of: <strong>${nums.join(', ')}</strong>`,
        expected: [String(mean)], displayAnswer: String(mean),
        formatHint: 'Enter a whole number.',
        hint: `Sum = ${a + b + c + d}. Divide by 4.`,
        solution: `${a + b + c + d} ÷ 4 = <strong>${mean}</strong>.`
      };
    }
  },
  {
    id: 'dat-g2-med', domain: 'Data', gradeNum: 2, gradeLabel: 'Grade 1–2', tier: 'foundation',
    title: 'Median & Range',
    syllabus: 'Order a data set to find the median or range.',
    generate() {
      const vals = shuffle([randInt(3, 6), randInt(7, 10), randInt(11, 14), randInt(15, 18), randInt(19, 23)]);
      const sorted = [...vals].sort((x, y) => x - y);
      const med = sorted[2];
      return {
        mode: 'free',
        prompt: `Find the <strong>median</strong> of: <strong>${vals.join(', ')}</strong>`,
        expected: [String(med)], displayAnswer: String(med),
        formatHint: 'Enter a whole number.',
        hint: 'Sort the numbers from smallest to largest first and pick the middle value.',
        solution: `Ordered: ${sorted.join(', ')}. Middle value = <strong>${med}</strong>.`
      };
    }
  },

  // Grade 3
  {
    id: 'dat-g3-prob', domain: 'Data', gradeNum: 3, gradeLabel: 'Grade 3', tier: 'foundation',
    title: 'Basic Probability & Complement',
    syllabus: 'Use P(not A) = 1 − P(A) for mutually exclusive outcomes.',
    generate() {
      const p = pick([0.15, 0.24, 0.35, 0.42, 0.68]);
      const ans = roundTo(1 - p, 2);
      return {
        mode: 'free',
        prompt: `The probability it rains tomorrow is <strong>${p}</strong>. What is the probability it does <strong>not</strong> rain?`,
        expected: [String(ans)], displayAnswer: String(ans),
        formatHint: 'Enter a decimal.',
        hint: `1 − ${p}.`,
        solution: `1 − ${p} = <strong>${ans}</strong>.`
      };
    }
  },
  {
    id: 'dat-g3-exp', domain: 'Data', gradeNum: 3, gradeLabel: 'Grade 3', tier: 'foundation',
    title: 'Expected Frequency',
    syllabus: 'Estimate expected outcomes using Probability × Number of Trials.',
    generate() {
      const p = pick([0.2, 0.25, 0.3, 0.4]);
      const trials = pick([60, 80, 120, 200]);
      const ans = roundTo(p * trials, 0);
      return {
        mode: 'free',
        prompt: `A biased spinner lands on Red with probability <strong>${p}</strong>. How many times would you expect Red in <strong>${trials} spins</strong>?`,
        expected: [String(ans)], displayAnswer: String(ans),
        formatHint: 'Enter a whole number.',
        hint: `${p} × ${trials}.`,
        solution: `${p} × ${trials} = <strong>${ans}</strong>.`
      };
    }
  },
  {
    id: 'dat-g3-pie', domain: 'Data', gradeNum: 3, gradeLabel: 'Grade 3', tier: 'foundation',
    title: 'Pie Chart Sector Angles',
    syllabus: 'Calculate pie chart sector angles from frequencies.',
    generate() {
      const total = pick([36, 40, 45, 60, 72, 90, 120]);
      const freq = randInt(2, Math.floor(total / 2));
      const deg = roundTo((freq / total) * 360, 1);
      return {
        mode: 'free',
        visual: svgPieChart(deg, `${freq} out of ${total}`),
        prompt: `In a survey of <strong>${total}</strong> students, <strong>${freq}</strong> chose Maths. Calculate the pie chart sector angle in degrees.`,
        expected: [String(deg)], displayAnswer: `${deg}°`,
        formatHint: 'Enter a number in degrees.',
        hint: `(${freq} ÷ ${total}) × 360°.`,
        solution: `(${freq} ÷ ${total}) × 360° = <strong>${deg}°</strong>.`
      };
    }
  },

  // Grade 4
  {
    id: 'dat-g4-estmean', domain: 'Data', gradeNum: 4, gradeLabel: 'Grade 4', tier: 'foundation',
    title: 'Estimated Mean from Grouped Data',
    syllabus: 'Estimate the mean of grouped data using class midpoints.',
    generate() {
      const f1 = randInt(2, 6), f2 = randInt(4, 9), f3 = randInt(2, 5);
      const totF = f1 + f2 + f3;
      const totFx = 5 * f1 + 15 * f2 + 25 * f3;
      const ans = roundTo(totFx / totF, 1);
      return {
        mode: 'free',
        strictDp: 1,
        prompt: `Estimate the mean to <strong>1 decimal place</strong>:<br/>• 0 ≤ t &lt; 10 : freq = <strong>${f1}</strong><br/>• 10 ≤ t &lt; 20 : freq = <strong>${f2}</strong><br/>• 20 ≤ t &lt; 30 : freq = <strong>${f3}</strong>`,
        expected: [ans.toFixed(1), String(ans)], displayAnswer: ans.toFixed(1),
        formatHint: 'Enter a decimal to 1 d.p.',
        hint: `Midpoints are 5, 15, and 25. Calculate (5×${f1} + 15×${f2} + 25×${f3}) ÷ ${totF}.`,
        solution: `${totFx} ÷ ${totF} = <strong>${ans.toFixed(1)}</strong>.`
      };
    }
  },
  {
    id: 'dat-g4-indep', domain: 'Data', gradeNum: 4, gradeLabel: 'Grade 4', tier: 'foundation',
    title: 'Independent Events (AND Rule)',
    syllabus: 'Calculate P(A and B) = P(A) × P(B) for independent events.',
    generate() {
      const p1 = pick([0.2, 0.3, 0.4, 0.5]);
      const p2 = pick([0.2, 0.3, 0.4, 0.5]);
      const ans = roundTo(p1 * p2, 2);
      return {
        mode: 'free',
        visual: svgProbTree(p1, p2),
        prompt: `Two independent events have probabilities <strong>P(A) = ${p1}</strong> and <strong>P(B) = ${p2}</strong>. Find <strong>P(A and B)</strong>.`,
        expected: [String(ans)], displayAnswer: String(ans),
        formatHint: 'Enter a decimal.',
        hint: `Multiply ${p1} × ${p2}.`,
        solution: `${p1} × ${p2} = <strong>${ans}</strong>.`
      };
    }
  },

  // Grade 5
  {
    id: 'dat-g5-venn', domain: 'Data', gradeNum: 5, gradeLabel: 'Grade 5', tier: 'foundation',
    title: 'Venn Diagrams & Set Notation (∪, ∩, ′)',
    syllabus: 'Interpret Venn diagrams using union (A ∪ B), intersection (A ∩ B), and complement (A′, B′).',
    generate() {
      const onlyA = randInt(4, 11), both = randInt(2, 7), onlyB = randInt(5, 12), out = randInt(2, 6);
      const total = onlyA + both + onlyB + out;
      const mode = pick(['union', 'inter', 'notA', 'onlyA', 'neither']);
      let expr = '', ans = 0, hintTxt = '', solTxt = '';

      if (mode === 'union') {
        expr = 'n(A ∪ B)';
        ans = onlyA + both + onlyB;
        hintTxt = `Union (∪) means everything inside circle A or circle B (or both): ${onlyA} + ${both} + ${onlyB}.`;
        solTxt = `${onlyA} + ${both} + ${onlyB} = <strong>${ans}</strong>.`;
      } else if (mode === 'inter') {
        expr = 'n(A ∩ B)';
        ans = both;
        hintTxt = `Intersection (∩) means the overlapping region in BOTH A and B.`;
        solTxt = `Overlap = <strong>${ans}</strong>.`;
      } else if (mode === 'notA') {
        expr = "n(A′)";
        ans = onlyB + out;
        hintTxt = `A′ means everything OUTSIDE circle A: ${onlyB} + ${out}.`;
        solTxt = `${onlyB} + ${out} = <strong>${ans}</strong>.`;
      } else if (mode === 'onlyA') {
        expr = "n(A ∩ B′)";
        ans = onlyA;
        hintTxt = `A ∩ B′ means inside A AND outside B (only A).`;
        solTxt = `Only A = <strong>${ans}</strong>.`;
      } else {
        expr = "n((A ∪ B)′)";
        ans = out;
        hintTxt = `(A ∪ B)′ means outside BOTH circles.`;
        solTxt = `Outside = <strong>${ans}</strong>.`;
      }
      return {
        mode: 'free',
        visual: svgVennDiagram(onlyA, both, onlyB, out),
        prompt: `From the Venn diagram (ξ total = ${total}), find <strong>${expr}</strong>.`,
        expected: [String(ans)], displayAnswer: String(ans),
        formatHint: 'Enter a whole number.',
        hint: hintTxt,
        solution: solTxt
      };
    }
  },
  {
    id: 'dat-g5-cond', domain: 'Data', gradeNum: 5, gradeLabel: 'Grade 5', tier: 'foundation',
    title: 'Probability Without Replacement',
    syllabus: 'Calculate probabilities for two consecutive draws without replacement (same colour and different colours).',
    generate() {
      const r = randInt(3, 6), b = randInt(3, 6);
      const tot = r + b;
      const mode = pick(['bothRed', 'bothBlue', 'diff']);
      let num = 0, den = tot * (tot - 1), qText = '', hText = '', sText = '';

      if (mode === 'bothRed') {
        num = r * (r - 1);
        qText = `A bag has <strong>${r} red</strong> and <strong>${b} blue</strong> counters. Two are taken <strong>without replacement</strong>. Find P(both red) as a simplified fraction.`;
        hText = `First red: ${r}/${tot}. Second red: ${r - 1}/${tot - 1}. Multiply them.`;
        sText = `(${r}/${tot}) × (${r - 1}/${tot - 1}) = ${num}/${den}`;
      } else if (mode === 'bothBlue') {
        num = b * (b - 1);
        qText = `A bag has <strong>${r} red</strong> and <strong>${b} blue</strong> counters. Two are taken <strong>without replacement</strong>. Find P(both blue) as a simplified fraction.`;
        hText = `First blue: ${b}/${tot}. Second blue: ${b - 1}/${tot - 1}. Multiply them.`;
        sText = `(${b}/${tot}) × (${b - 1}/${tot - 1}) = ${num}/${den}`;
      } else {
        num = 2 * r * b;
        qText = `A bag has <strong>${r} red</strong> and <strong>${b} blue</strong> counters. Two are taken <strong>without replacement</strong>. Find P(one of each colour) as a simplified fraction.`;
        hText = `Add P(Red then Blue) + P(Blue then Red): 2 × (${r}/${tot}) × (${b}/${tot - 1}).`;
        sText = `2 × (${r}/${tot}) × (${b}/${tot - 1}) = ${num}/${den}`;
      }
      const g = gcd(num, den);
      const simp = `${num / g}/${den / g}`;
      return {
        mode: 'free',
        strictFraction: true,
        visual: svgBagCounters('Red', r, '#ef4444', 'Blue', b, '#3b82f6'),
        prompt: qText,
        expected: [simp, String(roundTo(num / den, 4))], displayAnswer: simp,
        formatHint: 'Enter a simplified fraction (e.g. 5/14).',
        hint: hText,
        solution: `${sText} = <strong>${simp}</strong>.`
      };
    }
  },

  // Grade 6 (Higher)
  {
    id: 'dat-g6-iqr', domain: 'Data', gradeNum: 6, gradeLabel: 'Grade 6', tier: 'higher',
    title: 'Interquartile Range (IQR) & Box Plots',
    syllabus: 'Calculate Interquartile Range (UQ − LQ) and Range from box plots.',
    generate() {
      const minV = randInt(4, 12);
      const lq = minV + randInt(5, 11);
      const med = lq + randInt(5, 12);
      const uq = med + randInt(6, 13);
      const maxV = uq + randInt(5, 12);
      const askIQR = Math.random() < 0.7;
      const ans = askIQR ? (uq - lq) : (maxV - minV);
      return {
        mode: 'free',
        visual: svgBoxPlot(minV, lq, med, uq, maxV),
        prompt: `From the box plot shown, find the <strong>${askIQR ? 'Interquartile Range (IQR)' : 'Range'}</strong>.`,
        expected: [String(ans)], displayAnswer: String(ans),
        formatHint: 'Enter a whole number.',
        hint: askIQR ? `IQR = UQ − LQ = ${uq} − ${lq}.` : `Range = Max − Min = ${maxV} − ${minV}.`,
        solution: askIQR
          ? `${uq} − ${lq} = <strong>${ans}</strong>.`
          : `${maxV} − ${minV} = <strong>${ans}</strong>.`
      };
    }
  },
  {
    id: 'dat-g6-cumfreq', domain: 'Data', gradeNum: 6, gradeLabel: 'Grade 6', tier: 'higher',
    title: 'Cumulative Frequency Quartiles',
    syllabus: 'Identify median, lower quartile, and upper quartile positions on a cumulative frequency graph.',
    generate() {
      const n = pick([40, 60, 80, 100, 120]);
      const medPos = n / 2;
      return {
        mode: 'free',
        visual: svgCumulativeFreq(n),
        prompt: `A cumulative frequency curve represents <strong>${n}</strong> students. At what cumulative frequency value on the vertical axis do you read off the <strong>median</strong>?`,
        expected: [String(medPos)], displayAnswer: String(medPos),
        formatHint: 'Enter a whole number.',
        hint: `Half of ${n}.`,
        solution: `0.5 × ${n} = <strong>${medPos}</strong>.`
      };
    }
  },

  // Grade 7 (Higher)
  {
    id: 'dat-g7-histfreq', domain: 'Data', gradeNum: 7, gradeLabel: 'Grade 7', tier: 'higher',
    title: 'Histograms: Finding Frequency',
    syllabus: 'Calculate frequency from Frequency Density × Class Width.',
    generate() {
      const cw = pick([5, 10, 20]), fd = pick([1.4, 2.2, 3.5, 4.0]);
      const freq = roundTo(cw * fd, 0);
      return {
        mode: 'free',
        visual: svgHistogramBar(cw, fd),
        prompt: `A histogram bar has class width <strong>${cw}</strong> and frequency density <strong>${fd}</strong>. Calculate the <strong>frequency</strong>.`,
        expected: [String(freq)], displayAnswer: String(freq),
        formatHint: 'Enter a whole number.',
        hint: `Frequency = Frequency Density × Class Width = ${fd} × ${cw}.`,
        solution: `${fd} × ${cw} = <strong>${freq}</strong>.`
      };
    }
  },
  {
    id: 'dat-g7-histfd', domain: 'Data', gradeNum: 7, gradeLabel: 'Grade 7', tier: 'higher',
    title: 'Histograms: Finding Frequency Density',
    syllabus: 'Calculate Frequency Density = Frequency ÷ Class Width.',
    generate() {
      const cw = pick([5, 10, 20]), freq = cw * pick([2, 3, 4, 5]);
      const fd = freq / cw;
      return {
        mode: 'free',
        visual: svgHistogramBar(cw, '?'),
        prompt: `A class interval of width <strong>${cw}</strong> has frequency <strong>${freq}</strong>. Find its <strong>frequency density</strong>.`,
        expected: [String(fd)], displayAnswer: String(fd),
        formatHint: 'Enter a number.',
        hint: `${freq} ÷ ${cw}.`,
        solution: `${freq} ÷ ${cw} = <strong>${fd}</strong>.`
      };
    }
  },

  // Grade 8 (Higher)
  {
    id: 'dat-g8-treeor', domain: 'Data', gradeNum: 8, gradeLabel: 'Grade 8', tier: 'higher',
    title: 'Tree Diagrams: At Least One / Exactly One',
    syllabus: 'Combine mutually exclusive branches on a probability tree diagram.',
    generate() {
      const p = pick([0.2, 0.3, 0.4]);
      const q = roundTo(1 - p, 2);
      const ans = roundTo(1 - q * q, 2);
      return {
        mode: 'free',
        visual: svgProbTree(p, p),
        prompt: `The probability a bus is late on any day is <strong>${p}</strong>. Find the probability it is late on <strong>at least one</strong> of two days.`,
        expected: [String(ans)], displayAnswer: String(ans),
        formatHint: 'Enter a decimal.',
        hint: `1 − P(not late twice) = 1 − (${q} × ${q}).`,
        solution: `1 − ${roundTo(q * q, 2)} = <strong>${ans}</strong>.`
      };
    }
  },
  {
    id: 'dat-g8-condvenn', domain: 'Data', gradeNum: 8, gradeLabel: 'Grade 8', tier: 'higher',
    title: 'Conditional Probability from Venn Diagrams',
    syllabus: 'Calculate P(A | B) = n(A ∩ B) / n(B) from a Venn diagram.',
    generate() {
      const onlyA = randInt(4, 9), both = randInt(2, 6), onlyB = randInt(4, 9), out = randInt(2, 5);
      const den = both + onlyB;
      const g = gcd(both, den);
      const simp = `${both / g}/${den / g}`;
      return {
        mode: 'free',
        strictFraction: true,
        visual: svgVennDiagram(onlyA, both, onlyB, out),
        prompt: `Given that a randomly chosen student is in set <strong>B</strong>, find the probability they are also in set <strong>A</strong>, i.e. <strong>P(A | B)</strong>.`,
        expected: [simp, String(roundTo(both / den, 4))], displayAnswer: simp,
        formatHint: 'Enter a simplified fraction (e.g. 3/8).',
        hint: `Total in B = ${both} + ${onlyB} = ${den}. Both A and B = ${both}.`,
        solution: `${both} / (${both} + ${onlyB}) = ${both}/${den} = <strong>${simp}</strong>.`
      };
    }
  },

  // Grade 9 (Higher)
  {
    id: 'dat-g9-quadprob', domain: 'Data', gradeNum: 9, gradeLabel: 'Grade 9', tier: 'higher',
    title: 'Algebraic Probability (Quadratic Equations)',
    syllabus: 'Form and solve a quadratic equation from probability without replacement.',
    generate() {
      const r = pick([3, 4, 5]), n = pick([6, 8, 9]);
      return {
        mode: 'free',
        prompt: `A bag contains <strong>${r} red</strong> sweets and <strong>b blue</strong> sweets. Two sweets are eaten without replacement. If P(both red) = <strong>${(r * (r - 1)) / (n * (n - 1)) === 1 / 5 ? '1/5' : `${r * (r - 1)}/${n * (n - 1)}`}</strong>, find the total number of sweets initially in the bag.`,
        expected: [String(n)], displayAnswer: String(n),
        formatHint: 'Enter a whole number.',
        hint: `Solve (${r}/N) × (${r - 1}/(N − 1)) = ${r * (r - 1)}/${n * (n - 1)}.`,
        solution: `N(N − 1) = ${n * (n - 1)} ⇒ N = <strong>${n}</strong>.`
      };
    }
  },
  {
    id: 'dat-g9-strat', domain: 'Data', gradeNum: 9, gradeLabel: 'Grade 9', tier: 'higher',
    title: 'Stratified Sampling',
    syllabus: 'Calculate proportional sample sizes across strata.',
    generate() {
      const pop = pick([400, 500, 600, 800]);
      const group = pick([80, 100, 120, 150, 200]);
      const sample = pick([40, 50, 60, 80]);
      const ans = roundTo((group / pop) * sample, 0);
      return {
        mode: 'free',
        prompt: `A school of <strong>${pop}</strong> students has <strong>${group}</strong> in Year 10. A stratified sample of <strong>${sample}</strong> students is taken. How many Year 10 students should be sampled?`,
        expected: [String(ans)], displayAnswer: String(ans),
        formatHint: 'Enter a whole number.',
        hint: `(${group} ÷ ${pop}) × ${sample}.`,
        solution: `(${group} ÷ ${pop}) × ${sample} = <strong>${ans}</strong>.`
      };
    }
  },
  {
    id: 'dat-g9-bayes', domain: 'Data', gradeNum: 9, gradeLabel: 'Grade 9', tier: 'higher',
    title: 'Two-Step Conditional Tree Problem',
    syllabus: 'Calculate conditional probability across two dependent stages.',
    generate() {
      const pA = 0.4, pBgivenA = 0.7, pBgivenNotA = 0.2;
      const num = roundTo(pA * pBgivenA, 2);
      const den = roundTo(num + (1 - pA) * pBgivenNotA, 2);
      const ans = roundTo(num / den, 2);
      return {
        mode: 'free',
        prompt: `P(Rain) = 0.4. If it rains, P(Late) = 0.7. If it does not rain, P(Late) = 0.2. Given Sam is <strong>Late</strong>, find P(it Rained) to <strong>2 decimal places</strong>.`,
        expected: [String(ans), '7/10'], displayAnswer: `${ans} (or 7/10)`, tol: 0.01,
        formatHint: 'Enter a decimal to 2 d.p. (or fraction 7/10).',
        hint: `P(Rain and Late) = 0.4 × 0.7 = 0.28. Total P(Late) = 0.28 + (0.6 × 0.2) = 0.40.`,
        solution: `0.28 ÷ 0.40 = <strong>${ans}</strong>.`
      };
    }
  }
];
