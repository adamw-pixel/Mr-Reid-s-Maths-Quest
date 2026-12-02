// =========================================================================
// 1. SAFE HELPERS & MATH UTILITIES
// =========================================================================
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const gcd = (a, b) => (b === 0 ? Math.abs(a) : gcd(b, a % b));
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

function checkEquivalentAnswer(userInput, expected, kind = 'auto', tol = 0.05) {
  const uNorm = normalizeTextAnswer(userInput);
  const expectedList = Array.isArray(expected) ? expected : [expected];
  for (const exp of expectedList) {
    const eNorm = normalizeTextAnswer(exp);
    if (uNorm === eNorm) return true;
    if (kind !== 'text') {
      const uNum = parseNumericValue(userInput);
      const eNum = parseNumericValue(exp);
      if (Number.isFinite(uNum) && Number.isFinite(eNum) && Math.abs(uNum - eNum) <= tol) {
        return true;
      }
    }
  }
  return false;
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
    syllabus: 'Calculate 10%, 20%, 25%, and 50% of whole-number amounts.',
    generate() {
      const amt = randInt(4, 18) * 20;
      const pct = pick([10, 20, 25, 50]);
      const ans = (amt * pct) / 100;
      return {
        mode: 'free',
        prompt: `Work out <strong>${pct}%</strong> of <strong>${amt}</strong>.`,
        expected: [String(ans)], displayAnswer: String(ans),
        formatHint: 'Enter a number.',
        hint: pct === 50 ? 'Half the amount.' : pct === 25 ? 'Divide by 4.' : pct === 10 ? 'Divide by 10.' : 'Find 10% and double it.',
        solution: `${pct}% of ${amt} = <strong>${ans}</strong>.`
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
    title: 'Estimation (1 Significant Figure)',
    syllabus: 'Estimate calculations by rounding each value to 1 significant figure.',
    generate() {
      const a = randInt(2, 8) * 10 + randInt(1, 4);
      const b = randInt(2, 6) * 10 + randInt(1, 4);
      const rA = Math.round(a / 10) * 10, rB = Math.round(b / 10) * 10;
      const ans = rA * rB;
      return {
        mode: 'free',
        prompt: `Estimate <strong>${a} × ${b}</strong> by rounding each number to <strong>1 significant figure</strong>.`,
        expected: [String(ans)], displayAnswer: String(ans),
        formatHint: 'Enter a whole number.',
        hint: `${a} ≈ ${rA} and ${b} ≈ ${rB}.`,
        solution: `${rA} × ${rB} = <strong>${ans}</strong>.`
      };
    }
  },

  // Grade 4
  {
    id: 'num-g4-hcf', domain: 'Number', gradeNum: 4, gradeLabel: 'Grade 4', tier: 'foundation',
    title: 'Highest Common Factor (HCF)',
    syllabus: 'Find the Highest Common Factor of two integers using factors or prime factorisation.',
    generate() {
      const k = pick([4, 6, 8, 9, 12, 15]);
      const a = k * pick([2, 3]), b = k * pick([5, 7]);
      const ans = gcd(a, b);
      return {
        mode: 'free',
        prompt: `Find the <strong>HCF</strong> (Highest Common Factor) of <strong>${a}</strong> and <strong>${b}</strong>.`,
        expected: [String(ans)], displayAnswer: String(ans),
        formatHint: 'Enter a whole number.',
        hint: `Find the largest integer that divides into both ${a} and ${b}.`,
        solution: `HCF(${a}, ${b}) = <strong>${ans}</strong>.`
      };
    }
  },
  {
    id: 'num-g4-lcm', domain: 'Number', gradeNum: 4, gradeLabel: 'Grade 4', tier: 'foundation',
    title: 'Lowest Common Multiple (LCM)',
    syllabus: 'Find the Lowest Common Multiple of two integers.',
    generate() {
      const a = pick([6, 8, 9, 12]), b = pick([10, 14, 15, 18]);
      const ans = lcm(a, b);
      return {
        mode: 'free',
        prompt: `Find the <strong>LCM</strong> (Lowest Common Multiple) of <strong>${a}</strong> and <strong>${b}</strong>.`,
        expected: [String(ans)], displayAnswer: String(ans),
        formatHint: 'Enter a whole number.',
        hint: `List multiples of ${Math.max(a, b)} until you find one divisible by ${Math.min(a, b)}.`,
        solution: `LCM(${a}, ${b}) = <strong>${ans}</strong>.`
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
    title: 'Compound Interest & Growth',
    syllabus: 'Calculate repeated percentage change and compound interest over multiple years.',
    generate() {
      const P = pick([1000, 2000, 4000, 5000]);
      const r = pick([4, 5, 10]);
      const yrs = pick([2, 3]);
      const ans = roundTo(P * Math.pow(1 + r / 100, yrs), 2);
      return {
        mode: 'free',
        prompt: `<strong>£${P}</strong> is invested at <strong>${r}%</strong> compound interest per year for <strong>${yrs} years</strong>. Find the final amount.`,
        expected: [String(ans)], displayAnswer: `£${ans}`,
        formatHint: 'Enter a number (units in £, up to 2 d.p.).',
        hint: `Compute ${P} × ${(1 + r / 100).toFixed(2)}^${yrs}.`,
        solution: `${P} × ${(1 + r / 100).toFixed(2)}<sup>${yrs}</sup> = <strong>£${ans}</strong>.`
      };
    }
  },
  {
    id: 'num-g5-revpct', domain: 'Number', gradeNum: 5, gradeLabel: 'Grade 5', tier: 'foundation',
    title: 'Reverse Percentages',
    syllabus: 'Find the original amount after a percentage increase or discount.',
    generate() {
      const orig = randInt(4, 15) * 20;
      const pct = pick([20, 25]);
      const sale = orig * (1 - pct / 100);
      return {
        mode: 'free',
        prompt: `After a <strong>${pct}% discount</strong>, a jacket costs <strong>£${sale}</strong>. Find the original price.`,
        expected: [String(orig)], displayAnswer: `£${orig}`,
        formatHint: 'Enter a number (units in £).',
        hint: `£${sale} represents ${100 - pct}% of the original price. Divide by ${(1 - pct / 100).toFixed(2)}.`,
        solution: `${sale} ÷ ${(1 - pct / 100).toFixed(2)} = <strong>£${orig}</strong>.`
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
    syllabus: 'Model repeated percentage depreciation and exponential decay.',
    generate() {
      const init = pick([400, 500, 800, 1000]);
      const pct = pick([10, 20]);
      const mult = 1 - pct / 100;
      const ans = roundTo(init * mult * mult, 1);
      return {
        mode: 'free',
        prompt: `A value of <strong>${init}</strong> decreases by <strong>${pct}%</strong> each hour. Find its value after <strong>2 hours</strong>.`,
        expected: [String(ans)], displayAnswer: String(ans),
        formatHint: 'Enter a number (up to 1 d.p.).',
        hint: `${init} × ${mult}² = ${init} × ${roundTo(mult * mult, 2)}.`,
        solution: `${init} × ${roundTo(mult * mult, 2)} = <strong>${ans}</strong>.`
      };
    }
  },

  // Grade 6 (Higher)
  {
    id: 'num-g6-negidx', domain: 'Number', gradeNum: 6, gradeLabel: 'Grade 6', tier: 'higher',
    title: 'Negative & Fractional Indices Variety',
    syllabus: 'Evaluate negative integer indices, unit fractional indices, and non-unit fractional indices with variety.',
    generate() {
      const mode = pick(['negInt', 'negSmall', 'unitFrac', 'nonUnitFrac']);
      if (mode === 'negInt') {
        const b = pick([2, 3, 4, 5, 10]);
        const n = pick([1, 2, 3]);
        const val = Math.pow(b, n);
        const ans = `1/${val}`;
        return {
          mode: 'free',
          prompt: `Evaluate <strong>${b}<sup>−${n}</sup></strong> as a fraction or decimal.`,
          expected: [ans, String(roundTo(1 / val, 5))], displayAnswer: ans,
          formatHint: 'Enter a fraction (e.g. 1/8) or decimal.',
          hint: `${b}<sup>−${n}</sup> = 1 / (${b}<sup>${n}</sup>) = 1 / ${val}.`,
          solution: `${b}<sup>−${n}</sup> = <strong>${ans}</strong>.`
        };
      } else if (mode === 'negSmall') {
        const b = pick([2, 3, 4, 5]);
        const n = pick([3, 4]);
        const val = Math.pow(b, n);
        const ans = `1/${val}`;
        const dist = [`-${val}`, `1/${b * n}`, `${val}`];
        const mc = makeMC(ans, dist);
        return {
          mode: 'mc',
          prompt: `Evaluate <strong>${b}<sup>−${n}</sup></strong>.`,
          ...mc,
          hint: `A negative power gives the reciprocal of ${b}<sup>${n}</sup> = ${val}.`,
          solution: `${b}<sup>−${n}</sup> = 1/${b}<sup>${n}</sup> = <strong>${ans}</strong>.`
        };
      } else if (mode === 'unitFrac') {
        const pair = pick([[27, 3, 3], [64, 3, 4], [125, 3, 5], [16, 2, 4], [49, 2, 7], [81, 2, 9], [32, 5, 2]]);
        return {
          mode: 'free',
          prompt: `Evaluate <strong>${pair[0]}<sup>1/${pair[1]}</sup></strong>.`,
          expected: [String(pair[2])], displayAnswer: String(pair[2]),
          formatHint: 'Enter a whole number.',
          hint: `Find the ${pair[1] === 2 ? 'square' : pair[1] === 3 ? 'cube' : pair[1] + 'th'} root of ${pair[0]}.`,
          solution: `${pair[0]}<sup>1/${pair[1]}</sup> = <strong>${pair[2]}</strong>.`
        };
      } else {
        const item = pick([[8, '2/3', 4], [27, '2/3', 9], [64, '2/3', 16], [125, '2/3', 25], [16, '3/4', 8], [81, '3/4', 27], [9, '3/2', 27]]);
        return {
          mode: 'free',
          prompt: `Evaluate <strong>${item[0]}<sup>${item[1]}</sup></strong>.`,
          expected: [String(item[2])], displayAnswer: String(item[2]),
          formatHint: 'Enter a whole number.',
          hint: `For a^(m/n), take the nth root of ${item[0]} first, then raise to power m.`,
          solution: `${item[0]}<sup>${item[1]}</sup> = <strong>${item[2]}</strong>.`
        };
      }
    }
  },
  {
    id: 'num-g6-fracidx', domain: 'Number', gradeNum: 6, gradeLabel: 'Grade 6', tier: 'higher',
    title: 'Unit Fractional Indices',
    syllabus: 'Evaluate square roots (power 1/2) and cube roots (power 1/3).',
    generate() {
      const pair = pick([[27, 3, 3], [64, 3, 4], [16, 2, 4], [25, 2, 5], [81, 2, 9], [125, 3, 5]]);
      return {
        mode: 'free',
        prompt: `Evaluate <strong>${pair[0]}<sup>1/${pair[1]}</sup></strong>.`,
        expected: [String(pair[2])], displayAnswer: String(pair[2]),
        formatHint: 'Enter a whole number.',
        hint: pair[1] === 2 ? 'Power 1/2 means square root.' : 'Power 1/3 means cube root.',
        solution: `${pair[0]}<sup>1/${pair[1]}</sup> = <strong>${pair[2]}</strong>.`
      };
    }
  },
  {
    id: 'num-g6-recdec', domain: 'Number', gradeNum: 6, gradeLabel: 'Grade 6', tier: 'higher',
    title: 'Recurring Decimals (Single, Double & Mixed)',
    syllabus: 'Convert purely and partially recurring decimals (such as 0.65444444...) into simplified fractions.',
    generate() {
      const mode = pick(['single', 'double', 'mixed1', 'mixed2']);
      if (mode === 'single') {
        const d = pick([2, 4, 5, 7, 8]);
        const ans = `${d}/9`;
        return {
          mode: 'free',
          prompt: `Convert the recurring decimal <strong>0.${d}${d}${d}...</strong> to a fraction in simplest form.`,
          expected: [ans], displayAnswer: ans,
          formatHint: 'Enter a simplified fraction (e.g. 2/9).',
          hint: `10x = ${d}.${d}${d}... and x = 0.${d}${d}..., so 9x = ${d}.`,
          solution: `9x = ${d} ⇒ x = <strong>${ans}</strong>.`
        };
      } else if (mode === 'double') {
        const pair = pick([[1, 2, 4, 33], [2, 7, 1, 37], [3, 6, 4, 11], [4, 5, 5, 11], [1, 8, 2, 11]]);
        const [a, b, num, den] = pair;
        const ans = `${num}/${den}`;
        return {
          mode: 'free',
          prompt: `Convert <strong>0.${a}${b}${a}${b}${a}${b}...</strong> to a fraction in simplest form.`,
          expected: [ans], displayAnswer: ans,
          formatHint: 'Enter a simplified fraction.',
          hint: `Let x = 0.${a}${b}${a}${b}...; 100x − x = ${a}${b} ⇒ 99x = ${a}${b}.`,
          solution: `99x = ${a}${b} ⇒ ${a}${b}/99 = <strong>${ans}</strong>.`
        };
      } else if (mode === 'mixed1') {
        const item = pick([
          { str: '0.65444444...', num: 589, den: 900, m1: 1000, m2: 100, v1: '654.444...', v2: '65.444...' },
          { str: '0.23333333...', num: 7, den: 30, m1: 100, m2: 10, v1: '23.333...', v2: '2.333...' },
          { str: '0.16666666...', num: 1, den: 6, m1: 100, m2: 10, v1: '16.666...', v2: '1.666...' },
          { str: '0.41666666...', num: 5, den: 12, m1: 1000, m2: 100, v1: '416.666...', v2: '41.666...' }
        ]);
        const ans = `${item.num}/${item.den}`;
        return {
          mode: 'free',
          prompt: `Convert the recurring decimal <strong>${item.str}</strong> to a fraction in simplest form.`,
          expected: [ans], displayAnswer: ans,
          formatHint: 'Enter a simplified fraction (e.g. 7/30).',
          hint: `${item.m1}x = ${item.v1} and ${item.m2}x = ${item.v2}. Subtracting gives ${item.m1 - item.m2}x = ${item.m1 * item.num / item.den - item.m2 * item.num / item.den}.`,
          solution: `${item.m1 - item.m2}x = ${roundTo(item.m1 * item.num / item.den - item.m2 * item.num / item.den, 4)} ⇒ simplifies to <strong>${ans}</strong>.`
        };
      } else {
        const ans = '61/495';
        return {
          mode: 'free',
          prompt: `Convert the recurring decimal <strong>0.12323232...</strong> to a fraction in simplest form.`,
          expected: [ans], displayAnswer: ans,
          formatHint: 'Enter a simplified fraction.',
          hint: `1000x = 123.2323... and 10x = 1.2323... Subtracting gives 990x = 122.`,
          solution: `x = 122/990 = <strong>${ans}</strong>.`
        };
      }
    }
  },
  {
    id: 'num-g6-dirprop', domain: 'Number', gradeNum: 6, gradeLabel: 'Grade 6', tier: 'higher',
    title: 'Direct Proportion (Linear, Squared, Cubed & Roots)',
    syllabus: 'Solve direct proportion problems including y ∝ x, y ∝ x², y ∝ x³, and y ∝ √x.',
    generate() {
      const mode = pick(['linear', 'squared', 'cubed', 'sqrt']);
      if (mode === 'linear') {
        const k = randInt(3, 8), x1 = randInt(2, 5), x2 = randInt(6, 10);
        const y1 = k * x1, ans = k * x2;
        return {
          mode: 'free',
          prompt: `<strong>y</strong> is directly proportional to <strong>x</strong>. When <strong>x = ${x1}</strong>, <strong>y = ${y1}</strong>. Find <strong>y</strong> when <strong>x = ${x2}</strong>.`,
          expected: [String(ans)], displayAnswer: String(ans),
          formatHint: 'Enter a number.',
          hint: `k = ${y1} ÷ ${x1} = ${k}, so y = ${k}x.`,
          solution: `y = ${k} × ${x2} = <strong>${ans}</strong>.`
        };
      } else if (mode === 'squared') {
        const k = pick([2, 3, 4, 5]), x1 = randInt(2, 4), x2 = randInt(5, 7);
        const y1 = k * x1 * x1, ans = k * x2 * x2;
        return {
          mode: 'free',
          prompt: `<strong>y</strong> is directly proportional to the <strong>square of x</strong> (y ∝ x²). When <strong>x = ${x1}</strong>, <strong>y = ${y1}</strong>. Find <strong>y</strong> when <strong>x = ${x2}</strong>.`,
          expected: [String(ans)], displayAnswer: String(ans),
          formatHint: 'Enter a number.',
          hint: `k = ${y1} ÷ ${x1 * x1} = ${k}, so y = ${k}x².`,
          solution: `y = ${k} × ${x2}² = ${k} × ${x2 * x2} = <strong>${ans}</strong>.`
        };
      } else if (mode === 'cubed') {
        const k = pick([2, 3, 4]), x1 = 2, x2 = 3;
        const y1 = k * x1 * x1 * x1, ans = k * x2 * x2 * x2;
        return {
          mode: 'free',
          prompt: `<strong>y</strong> is directly proportional to the <strong>cube of x</strong> (y ∝ x³). When <strong>x = ${x1}</strong>, <strong>y = ${y1}</strong>. Find <strong>y</strong> when <strong>x = ${x2}</strong>.`,
          expected: [String(ans)], displayAnswer: String(ans),
          formatHint: 'Enter a number.',
          hint: `k = ${y1} ÷ ${x1 * x1 * x1} = ${k}, so y = ${k}x³.`,
          solution: `y = ${k} × ${x2}³ = ${k} × ${x2 * x2 * x2} = <strong>${ans}</strong>.`
        };
      } else {
        const k = randInt(3, 7), s1 = randInt(2, 4), s2 = randInt(5, 8);
        const x1 = s1 * s1, x2 = s2 * s2;
        const y1 = k * s1, ans = k * s2;
        return {
          mode: 'free',
          prompt: `<strong>y</strong> is directly proportional to the <strong>square root of x</strong> (y ∝ √x). When <strong>x = ${x1}</strong>, <strong>y = ${y1}</strong>. Find <strong>y</strong> when <strong>x = ${x2}</strong>.`,
          expected: [String(ans)], displayAnswer: String(ans),
          formatHint: 'Enter a number.',
          hint: `√${x1} = ${s1}, so k = ${y1} ÷ ${s1} = ${k}. Then √${x2} = ${s2}.`,
          solution: `y = ${k} × √${x2} = ${k} × ${s2} = <strong>${ans}</strong>.`
        };
      }
    }
  },
  {
    id: 'num-g6-invprop', domain: 'Number', gradeNum: 6, gradeLabel: 'Grade 6', tier: 'higher',
    title: 'Inverse Proportion (x, x² & √x)',
    syllabus: 'Solve inverse proportion problems including y ∝ 1/x, y ∝ 1/x², and y ∝ 1/√x.',
    generate() {
      const mode = pick(['linear', 'squared', 'sqrt']);
      if (mode === 'linear') {
        const prod = pick([24, 36, 48, 60]);
        const x1 = pick([3, 4, 6]), x2 = pick([2, 8, 12]);
        const y1 = prod / x1, ans = roundTo(prod / x2, 2);
        return {
          mode: 'free',
          prompt: `<strong>y</strong> is inversely proportional to <strong>x</strong>. When <strong>x = ${x1}</strong>, <strong>y = ${y1}</strong>. Find <strong>y</strong> when <strong>x = ${x2}</strong>.`,
          expected: [String(ans)], displayAnswer: String(ans),
          formatHint: 'Enter a number (up to 2 d.p.).',
          hint: `k = ${x1} × ${y1} = ${prod}. Divide ${prod} by ${x2}.`,
          solution: `y = ${prod} ÷ ${x2} = <strong>${ans}</strong>.`
        };
      } else if (mode === 'squared') {
        const k = pick([36, 64, 100, 144]);
        const x1 = pick([2, 3]), x2 = pick([4, 6]);
        const y1 = roundTo(k / (x1 * x1), 2);
        const ans = roundTo(k / (x2 * x2), 2);
        return {
          mode: 'free',
          prompt: `<strong>y</strong> is inversely proportional to the <strong>square of x</strong> (y = k/x²). When <strong>x = ${x1}</strong>, <strong>y = ${y1}</strong>. Find <strong>y</strong> when <strong>x = ${x2}</strong>.`,
          expected: [String(ans)], displayAnswer: String(ans),
          formatHint: 'Enter a number (up to 2 d.p.).',
          hint: `k = ${y1} × ${x1 * x1} = ${k}. Now divide ${k} by ${x2}² (${x2 * x2}).`,
          solution: `y = ${k} ÷ ${x2 * x2} = <strong>${ans}</strong>.`
        };
      } else {
        const k = pick([24, 30, 36, 48]);
        const s1 = 2, s2 = 3;
        const x1 = s1 * s1, x2 = s2 * s2;
        const y1 = k / s1, ans = roundTo(k / s2, 2);
        return {
          mode: 'free',
          prompt: `<strong>y</strong> is inversely proportional to <strong>√x</strong> (y = k/√x). When <strong>x = ${x1}</strong>, <strong>y = ${y1}</strong>. Find <strong>y</strong> when <strong>x = ${x2}</strong>.`,
          expected: [String(ans)], displayAnswer: String(ans),
          formatHint: 'Enter a number (up to 2 d.p.).',
          hint: `√${x1} = ${s1}, so k = ${y1} × ${s1} = ${k}. √${x2} = ${s2}.`,
          solution: `y = ${k} ÷ ${s2} = <strong>${ans}</strong>.`
        };
      }
    }
  },

  // Grade 7 (Higher)
  {
    id: 'num-g7-surdsimp', domain: 'Number', gradeNum: 7, gradeLabel: 'Grade 7', tier: 'higher',
    title: 'Simplifying Surds',
    syllabus: 'Simplify square roots by extracting the largest square factor.',
    generate() {
      const pair = pick([[12, '2√3'], [18, '3√2'], [20, '2√5'], [27, '3√3'], [32, '4√2'], [45, '3√5'], [50, '5√2'], [75, '5√3']]);
      const mc = makeMC(pair[1], ['2√6', '3√5', '4√3', '5√3'].filter(x => x !== pair[1]));
      return {
        mode: 'mc',
        prompt: `Simplify <strong>√${pair[0]}</strong> fully.`,
        ...mc,
        hint: `Find the largest square number that divides into ${pair[0]}.`,
        solution: `√${pair[0]} = <strong>${pair[1]}</strong>.`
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
        const a = randInt(2, 5), b = pick([2, 3, 5]), c = randInt(2, 6);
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
        const r = pick([2, 3, 5, 7]);
        const ans = `${r + 1} + 2√${r}`;
        const mc = makeMC(ans, [`${r} + 2√${r}`, `${r + 1} + √${r}`, `2 + 2√${r}`]);
        return {
          mode: 'mc',
          prompt: `Expand and simplify: <strong>(1 + √${r})<sup>2</sup></strong>`,
          ...mc,
          hint: `Expand (1 + √${r})(1 + √${r}) = 1 + 2√${r} + ${r}.`,
          solution: `1 + 2√${r} + ${r} = <strong>${ans}</strong>.`
        };
      } else if (mode === 'sqMinus') {
        const k = randInt(2, 5), r = pick([2, 3, 5]);
        const constPart = k * k + r;
        const midCoeff = -2 * k;
        const ans = `${constPart} ${midCoeff}√${r}`;
        const mc = makeMC(ans, [`${k * k - r} ${midCoeff}√${r}`, `${constPart} + ${2 * k}√${r}`, `${constPart} - ${k}√${r}`]);
        return {
          mode: 'mc',
          prompt: `Expand and simplify: <strong>(${k} − √${r})<sup>2</sup></strong>`,
          ...mc,
          hint: `Square ${k} (${k * k}), subtract twice the product (−${2 * k}√${r}), and add (−√${r})² = +${r}.`,
          solution: `${k * k} − ${2 * k}√${r} + ${r} = <strong>${ans}</strong>.`
        };
      } else if (mode === 'dots') {
        const a = randInt(2, 6), r = pick([2, 3, 5, 7]);
        const ans = String(a * a - r);
        const mc = makeMC(ans, [String(a * a + r), `${a * a - r} + 2${a}√${r}`, String(a - r)]);
        return {
          mode: 'mc',
          prompt: `Expand and simplify: <strong>(${a} − √${r})(${a} + √${r})</strong>`,
          ...mc,
          hint: `The middle surd terms cancel: (${a})² − (√${r})² = ${a * a} − ${r}.`,
          solution: `${a * a} − ${r} = <strong>${ans}</strong>.`
        };
      } else {
        const r = pick([2, 3, 5]);
        const m = randInt(2, 4), n = randInt(2, 4);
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
    syllabus: 'Evaluate numbers raised to non-unit fractional indices.',
    generate() {
      const item = pick([[8, '2/3', 4], [27, '2/3', 9], [16, '3/2', 64], [9, '3/2', 27], [4, '3/2', 8], [125, '2/3', 25]]);
      return {
        mode: 'free',
        prompt: `Evaluate <strong>${item[0]}<sup>${item[1]}</sup></strong>.`,
        expected: [String(item[2])], displayAnswer: String(item[2]),
        formatHint: 'Enter a whole number.',
        hint: `For a^(m/n), take the nth root of ${item[0]}, then raise to the power m.`,
        solution: `${item[0]}<sup>${item[1]}</sup> = <strong>${item[2]}</strong>.`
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
    syllabus: 'Rationalise fractions of the form a / √b.',
    generate() {
      const k = pick([2, 3, 5, 7]);
      const num = k * randInt(2, 5);
      const ans = `${num / k}√${k}`;
      const mc = makeMC(ans, [`${num}√${k}`, `√${k}/${num}`, `${num / k}√${k + 1}`]);
      return {
        mode: 'mc',
        prompt: `Rationalise the denominator and simplify: <strong>${num} / √${k}</strong>`,
        ...mc,
        hint: `Multiply numerator and denominator by √${k}.`,
        solution: `(${num}√${k}) / ${k} = <strong>${ans}</strong>.`
      };
    }
  },
  {
    id: 'num-g8-boundprod', domain: 'Number', gradeNum: 8, gradeLabel: 'Grade 8', tier: 'higher',
    title: 'Bounds of Products (Area)',
    syllabus: 'Find upper and lower bounds of products such as rectangular areas.',
    generate() {
      const w = randInt(8, 15), h = randInt(5, 10);
      const lb = roundTo((w - 0.5) * (h - 0.5), 2);
      return {
        mode: 'free',
        prompt: `A rectangle has length <strong>${w} cm</strong> and width <strong>${h} cm</strong>, each to the nearest cm. Find the <strong>lower bound</strong> of its area.`,
        expected: [String(lb)], displayAnswer: `${lb} cm²`,
        formatHint: 'Enter a number in cm² (up to 2 d.p.).',
        hint: `Calculate ${(w - 0.5)} × ${(h - 0.5)}.`,
        solution: `${w - 0.5} × ${h - 0.5} = <strong>${lb} cm²</strong>.`
      };
    }
  },
  {
    id: 'num-g8-bounddiv', domain: 'Number', gradeNum: 8, gradeLabel: 'Grade 8', tier: 'higher',
    title: 'Bounds of Quotients (Speed)',
    syllabus: 'Find the upper bound of a division using UB(numerator) ÷ LB(denominator).',
    generate() {
      const d = pick([80, 100, 120]), t = pick([10, 20, 25]);
      const ans = roundTo((d + 0.5) / (t - 0.5), 2);
      return {
        mode: 'free',
        prompt: `Speed = Distance ÷ Time. Given Distance = <strong>${d} m</strong> (nearest m) and Time = <strong>${t} s</strong> (nearest s), find the <strong>upper bound</strong> for speed to 2 d.p.`,
        expected: [String(ans)], displayAnswer: `${ans} m/s`,
        formatHint: 'Enter a number in m/s to 2 d.p.',
        hint: `Use ${d + 0.5} ÷ ${t - 0.5}.`,
        solution: `${d + 0.5} ÷ ${t - 0.5} = <strong>${ans} m/s</strong>.`
      };
    }
  },

  // Grade 9 (Higher)
  {
    id: 'num-g9-conj', domain: 'Number', gradeNum: 9, gradeLabel: 'Grade 9', tier: 'higher',
    title: 'Rationalising Conjugate Surds',
    syllabus: 'Rationalise denominators of the form a ± √b using conjugates.',
    generate() {
      const item = pick([
        { num: 7, a: 3, b: 2, ans: '3 + √2', dist: ['3 - √2', '(3 + √2)/5', '7(3 + √2)'] },
        { num: 11, a: 4, b: 5, ans: '4 + √5', dist: ['4 - √5', '(4 + √5)/11', '4 + 5√5'] },
        { num: 6, a: 3, b: 3, ans: '3 + √3', dist: ['3 - √3', '6 + √3', '(3 + √3)/2'] }
      ]);
      const mc = makeMC(item.ans, item.dist);
      return {
        mode: 'mc',
        prompt: `Rationalise and simplify: <strong>${item.num} / (${item.a} − √${item.b})</strong>`,
        ...mc,
        hint: `Multiply top and bottom by (${item.a} + √${item.b}). Note (${item.a} − √${item.b})(${item.a} + √${item.b}) = ${item.a * item.a} − ${item.b} = ${item.num}.`,
        solution: `${item.num}(${item.a} + √${item.b}) / ${item.num} = <strong>${item.ans}</strong>.`
      };
    }
  },
  {
    id: 'num-g9-surddiff', domain: 'Number', gradeNum: 9, gradeLabel: 'Grade 9', tier: 'higher',
    title: 'Adding & Subtracting Surds',
    syllabus: 'Simplify surds to like terms before adding or subtracting.',
    generate() {
      const item = pick([
        { q: '√75 − √27', ans: '2√3', hint: '√75 = 5√3 and √27 = 3√3.', sol: '5√3 − 3√3 = 2√3', dist: ['√48', '4√3', '8√3'] },
        { q: '√50 + √18', ans: '8√2', hint: '√50 = 5√2 and √18 = 3√2.', sol: '5√2 + 3√2 = 8√2', dist: ['√68', '6√2', '4√2'] },
        { q: '√45 − √20', ans: '√5', hint: '√45 = 3√5 and √20 = 2√5.', sol: '3√5 − 2√5 = √5', dist: ['5√5', '2√5', '√25'] }
      ]);
      const mc = makeMC(item.ans, item.dist);
      return {
        mode: 'mc',
        prompt: `Simplify <strong>${item.q}</strong>.`,
        ...mc,
        hint: item.hint,
        solution: `<strong>${item.sol}</strong>.`
      };
    }
  },
  {
    id: 'num-g9-expeq', domain: 'Number', gradeNum: 9, gradeLabel: 'Grade 9', tier: 'higher',
    title: 'Exponential Equations (Matching Bases)',
    syllabus: 'Solve equations of the form aˣ = bᵏ by expressing both sides with the same base.',
    generate() {
      const k = randInt(2, 5);
      const ans = 3 * k;
      return {
        mode: 'free',
        prompt: `Solve for x: <strong>2<sup>x</sup> = 8<sup>${k}</sup></strong>`,
        expected: [String(ans)], displayAnswer: String(ans),
        formatHint: 'Enter a whole number.',
        hint: `8 = 2³, so 8^${k} = (2³)^${k} = 2^${3 * k}.`,
        solution: `2<sup>x</sup> = 2<sup>${ans}</sup>, so x = <strong>${ans}</strong>.`
      };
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
      if (a + c === 0) c = 2;
      const b = pick([-7, -5, -4, -3, -2, 2, 3, 4, 5, 7]);
      let d = pick([-6, -4, -3, -2, 2, 3, 4, 6]);
      if (b + d === 0) d = b > 0 ? 2 : -2;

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
      const type = randInt(0, 4);
      if (type === 0) {
        const a = randInt(2, 9), b = randInt(2, 7);
        const ans = `x = ${b}y − ${a}`;
        const mc = makeMC(ans, [`x = ${b}y + ${a}`, `x = (y − ${a}) / ${b}`, `x = ${b}(y − ${a})`]);
        return {
          mode: 'mc',
          prompt: `Make <strong>x</strong> the subject of <strong>y = (x + ${a}) / ${b}</strong>.`,
          ...mc,
          hint: `Multiply both sides by ${b} first, then subtract ${a}.`,
          solution: `${b}y = x + ${a} ⇒ <strong>${ans}</strong>.`
        };
      }
      if (type === 1) {
        const c = randInt(2, 8);
        const ans = `x = A/b + ${c}`;
        const mc = makeMC(ans, [`x = A/b − ${c}`, `x = (A + ${c})/b`, `x = Ab + ${c}`]);
        return {
          mode: 'mc',
          prompt: `Make <strong>x</strong> the subject of <strong>A = b(x − ${c})</strong>.`,
          ...mc,
          hint: `Divide both sides by b first, then add ${c}.`,
          solution: `A/b = x − ${c} ⇒ <strong>${ans}</strong>.`
        };
      }
      if (type === 2) {
        const a = randInt(2, 6), b = randInt(2, 9);
        const ans = `x = √((y − ${b}) / ${a})`;
        const mc = makeMC(ans, [
          `x = √(y / ${a}) − ${b}`,
          `x = (y − ${b}) / ${a}`,
          `x = √((y + ${b}) / ${a})`
        ]);
        return {
          mode: 'mc',
          prompt: `Make <strong>x</strong> the subject of <strong>y = ${a}x<sup>2</sup> + ${b}</strong> (x > 0).`,
          ...mc,
          hint: `Subtract ${b}, divide by ${a}, then take the square root.`,
          solution: `${a}x² = y − ${b} ⇒ x² = (y − ${b})/${a} ⇒ <strong>${ans}</strong>.`
        };
      }
      if (type === 3) {
        const a = randInt(4, 12), b = randInt(2, 6);
        const ans = `x = (${a} − y) / ${b}`;
        const mc = makeMC(ans, [
          `x = (y − ${a}) / ${b}`,
          `x = (y + ${a}) / ${b}`,
          `x = ${a} − y/${b}`
        ]);
        return {
          mode: 'mc',
          prompt: `Make <strong>x</strong> the subject of <strong>y = ${a} − ${b}x</strong>.`,
          ...mc,
          hint: `Add ${b}x to both sides, subtract y, then divide by ${b}.`,
          solution: `${b}x = ${a} − y ⇒ <strong>${ans}</strong>.`
        };
      }
      const a = randInt(2, 6);
      const ans = `x = (T / ${a})²`;
      const mc = makeMC(ans, [`x = T² / ${a}`, `x = √(T / ${a})`, `x = (${a}T)²`]);
      return {
        mode: 'mc',
        prompt: `Make <strong>x</strong> the subject of <strong>T = ${a}√x</strong>.`,
        ...mc,
        hint: `Divide both sides by ${a} first, then square both sides.`,
        solution: `√x = T/${a} ⇒ <strong>${ans}</strong>.`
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
      let p = randInt(2, 7), q = randInt(2, 7);
      if (type === 'mixed') {
        while (p === q) q = randInt(2, 7);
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
    syllabus: 'Find the equation y = mx + c of a line perpendicular to y = mx + c passing through a given point (x, y).',
    generate() {
      const item = pick([
        { m1: 2, c1: 3, px: 4, py: 5, m2: '-1/2', c: 7, ans: 'y = -1/2x + 7', dist: ['y = -1/2x + 3', 'y = 2x - 3', 'y = -2x + 13'] },
        { m1: 3, c1: -1, px: 3, py: 4, m2: '-1/3', c: 5, ans: 'y = -1/3x + 5', dist: ['y = -1/3x + 3', 'y = 3x - 5', 'y = -1/3x + 4'] },
        { m1: -2, c1: 5, px: 2, py: 6, m2: '1/2', c: 5, ans: 'y = 1/2x + 5', dist: ['y = 1/2x + 6', 'y = -2x + 10', 'y = 1/2x + 4'] },
        { m1: 4, c1: 2, px: 4, py: 3, m2: '-1/4', c: 4, ans: 'y = -1/4x + 4', dist: ['y = -1/4x + 2', 'y = 4x - 13', 'y = -1/4x + 3'] }
      ]);
      const mc = makeMC(item.ans, item.dist);
      return {
        mode: 'mc',
        visual: svgLinearGraph(item.m1, item.c1),
        prompt: `Find the equation of the line <strong>perpendicular</strong> to <strong>y = ${item.m1}x ${fmtSign(item.c1)}</strong> that passes through <strong>(${item.px}, ${item.py})</strong>.`,
        ...mc,
        hint: `Perpendicular gradient is ${item.m2}. Substitute x = ${item.px}, y = ${item.py} into y = ${item.m2}x + c to find c = ${item.c}.`,
        solution: `Gradient = ${item.m2}; ${item.py} = (${item.m2})(${item.px}) + c ⇒ c = ${item.c}, giving <strong>${item.ans}</strong>.`
      };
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
    syllabus: 'Solve quadratic equations x² + bx + c = 0 by factorising.',
    generate() {
      const r1 = randInt(2, 6), r2 = randInt(2, 7);
      const b = -(r1 + r2), c = r1 * r2;
      const ans = String(Math.max(r1, r2));
      return {
        mode: 'free',
        prompt: `Solve <strong>x<sup>2</sup> ${fmtSign(b)}x + ${c} = 0</strong>. Enter the <strong>larger</strong> value of x.`,
        expected: [ans], displayAnswer: ans,
        formatHint: 'Enter a whole number.',
        hint: `Two numbers multiplying to ${c} and adding to ${-b} are ${r1} and ${r2}.`,
        solution: `Roots are ${r1} and ${r2}; larger root is <strong>${ans}</strong>.`
      };
    }
  },
  {
    id: 'alg-g6-rearrange', domain: 'Algebra', gradeNum: 6, gradeLabel: 'Grade 6', tier: 'higher',
    title: 'Rearranging Formulas (Subject Appears Twice)',
    syllabus: 'Make a variable the subject when it appears twice by collecting terms and factorising.',
    generate() {
      const item = pick([
        {
          prompt: `Make <strong>x</strong> the subject of <strong>y = ax + b + cx</strong>.`,
          ans: 'x = (y - b) / (a + c)',
          dist: ['x = (y + b) / (a + c)', 'x = (y - b) / (a - c)', 'x = y / (a + b + c)'],
          hint: 'Subtract b, collect x terms on one side: y − b = x(a + c), then divide by (a + c).',
          sol: 'y − b = x(a + c) ⇒ <strong>x = (y − b) / (a + c)</strong>.'
        },
        {
          prompt: `Make <strong>x</strong> the subject of <strong>ax + c = bx + d</strong>.`,
          ans: 'x = (d - c) / (a - b)',
          dist: ['x = (d + c) / (a - b)', 'x = (c - d) / (a - b)', 'x = (d - c) / (a + b)'],
          hint: 'Move bx left and c right: x(a − b) = d − c, then divide by (a − b).',
          sol: 'x(a − b) = d − c ⇒ <strong>x = (d − c) / (a − b)</strong>.'
        },
        {
          prompt: `Make <strong>x</strong> the subject of <strong>p(x + a) = qx + r</strong>.`,
          ans: 'x = (r - pa) / (p - q)',
          dist: ['x = (r + pa) / (p - q)', 'x = (r - pa) / (p + q)', 'x = (pa - r) / (p - q)'],
          hint: 'Expand left side: px + pa = qx + r. Collect x terms: x(p − q) = r − pa.',
          sol: 'x(p − q) = r − pa ⇒ <strong>x = (r − pa) / (p − q)</strong>.'
        },
        {
          prompt: `Make <strong>t</strong> the subject of <strong>at + m = bt + n</strong>.`,
          ans: 't = (n - m) / (a - b)',
          dist: ['t = (n + m) / (a - b)', 't = (m - n) / (a - b)', 't = (n - m) / (a + b)'],
          hint: 'Collect t terms together: t(a − b) = n − m, then divide by (a − b).',
          sol: 't(a − b) = n − m ⇒ <strong>t = (n − m) / (a − b)</strong>.'
        }
      ]);
      const mc = makeMC(item.ans, item.dist);
      return {
        mode: 'mc',
        prompt: item.prompt,
        ...mc,
        hint: item.hint,
        solution: item.sol
      };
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
    syllabus: 'Identify turning points of quadratics written in completed square form.',
    generate() {
      const h = randInt(2, 6), k = randInt(1, 7);
      const ans = `(${h}, ${k})`;
      const mc = makeMC(ans, [`(${-h}, ${k})`, `(${h}, ${-k})`, `(${k}, ${h})`]);
      return {
        mode: 'mc',
        visual: svgParabola('Turning Point = (h, k)'),
        prompt: `State the coordinates of the turning point of <strong>y = (x − ${h})<sup>2</sup> + ${k}</strong>.`,
        ...mc,
        hint: `For y = (x − h)² + k, the turning point is (h, k).`,
        solution: `Turning point is <strong>${ans}</strong>.`
      };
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
        const a = randInt(1, 3), b = randInt(2, 5), c = randInt(1, 6), x = randInt(1, 3);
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
        const k = pick([4, 8, 12, 16, 20]), x = 2, m = randInt(2, 6);
        const grad = -k / (x * x) + m;
        return {
          mode: 'free',
          prompt: `A curve has equation <strong>y = ${k}/x + ${m}x</strong>. Find the gradient <strong>dy/dx</strong> at <strong>x = ${x}</strong>.`,
          expected: [String(grad)], displayAnswer: String(grad),
          formatHint: 'Enter a number (include − if negative).',
          hint: `dy/dx = −${k}x⁻² + ${m} = −${k}/x² + ${m}.`,
          solution: `dy/dx = −${k}/(${x}²) + ${m} = −${k / 4} + ${m} = <strong>${grad}</strong>.`
        };
      } else if (mode === 'sqrtPow') {
        const k = pick([4, 6, 8, 10]), x = pick([4, 9]);
        const grad = (0.5 * k) / Math.sqrt(x);
        return {
          mode: 'free',
          prompt: `Given <strong>y = ${k}√x + 3</strong>, find <strong>dy/dx</strong> when <strong>x = ${x}</strong>.`,
          expected: [String(grad)], displayAnswer: String(grad),
          formatHint: 'Enter a number.',
          hint: `dy/dx = ${k / 2}x⁻¹ᐟ² = ${k / 2} / √x.`,
          solution: `dy/dx = ${k / 2} ÷ √${x} = ${k / 2} ÷ ${Math.sqrt(x)} = <strong>${grad}</strong>.`
        };
      } else if (mode === 'findX') {
        const a = randInt(2, 4), xAns = randInt(2, 6), b = randInt(1, 7);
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
        const a = randInt(2, 5), b = randInt(3, 9), x = -randInt(1, 3);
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
        const a = randInt(2, 5), b = randInt(2, 8);
        const ans = `${3 * a}x² - ${b}`;
        const mc = makeMC(ans, [
          `${3 * a}x² + ${b}`,
          `${a}x² - ${b}`,
          `${3 * a}x³ - ${b}x`
        ]);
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
    syllabus: 'Find coordinates of stationary points by solving dy/dx = 0.',
    generate() {
      const xStat = randInt(2, 7);
      const b = -2 * xStat;
      return {
        mode: 'free',
        visual: svgParabola('Stationary Point: dy/dx = 0'),
        prompt: `Find the <strong>x-coordinate</strong> of the stationary point on <strong>y = x<sup>2</sup> ${fmtSign(b)}x + 7</strong>.`,
        expected: [String(xStat)], displayAnswer: String(xStat),
        formatHint: 'Enter the value of x.',
        hint: `dy/dx = 2x ${fmtSign(b)} = 0.`,
        solution: `2x = ${-b} ⇒ x = <strong>${xStat}</strong>.`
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
      if (!useLeadCoeff) {
        let r1 = randInt(-5, 2), r2 = randInt(r1 + 2, 6);
        if (r1 === 0) r1 = -2;
        if (r2 === 0) r2 = 3;
        const b = -(r1 + r2), c = r1 * r2;
        const bStr = b === 0 ? '' : (b > 0 ? ` + ${b === 1 ? '' : b}x` : ` − ${Math.abs(b) === 1 ? '' : Math.abs(b)}x`);
        const cStr = c > 0 ? ` + ${c}` : ` − ${Math.abs(c)}`;
        const op = isLess ? '≤' : '≥';
        const ans = isLess ? `${r1} ≤ x ≤ ${r2}` : `x ≤ ${r1} or x ≥ ${r2}`;
        const wrong1 = isLess ? `x ≤ ${r1} or x ≥ ${r2}` : `${r1} ≤ x ≤ ${r2}`;
        const wrong2 = isLess ? `${-r2} ≤ x ≤ ${-r1}` : `x ≤ ${-r2} or x ≥ ${-r1}`;
        const wrong3 = `x ${op} ${r2}`;
        const mc = makeMC(ans, [wrong1, wrong2, wrong3]);
        return {
          mode: 'mc',
          prompt: `Solve the quadratic inequality: <strong>x<sup>2</sup>${bStr}${cStr} ${op} 0</strong>`,
          ...mc,
          hint: `Find the roots of x²${bStr}${cStr} = 0 (x = ${r1} and x = ${r2}) and sketch the U-shaped parabola.`,
          solution: `Critical values are x = ${r1} and x = ${r2}. Since the curve is ${isLess ? 'below' : 'above'} the x-axis ${isLess ? 'between' : 'outside'} the roots: <strong>${ans}</strong>.`
        };
      } else {
        const p = pick([1, 3, 5]), q = randInt(2, 5);
        const b = -(2 * q + p), c = p * q;
        const r1 = p / 2, r2 = q;
        const op = isLess ? '≤' : '≥';
        const ans = isLess ? `${r1} ≤ x ≤ ${r2}` : `x ≤ ${r1} or x ≥ ${r2}`;
        const wrong1 = isLess ? `x ≤ ${r1} or x ≥ ${r2}` : `${r1} ≤ x ≤ ${r2}`;
        const wrong2 = isLess ? `${p} ≤ x ≤ ${q}` : `x ≤ ${p} or x ≥ ${q}`;
        const wrong3 = isLess ? `-${r2} ≤ x ≤ -${r1}` : `x ≤ -${r2} or x ≥ -${r1}`;
        const mc = makeMC(ans, [wrong1, wrong2, wrong3]);
        return {
          mode: 'mc',
          prompt: `Solve the quadratic inequality: <strong>2x<sup>2</sup> − ${Math.abs(b)}x + ${c} ${op} 0</strong>`,
          ...mc,
          hint: `Factorise as (2x − ${p})(x − ${q}) = 0 to get roots x = ${r1} and x = ${r2}.`,
          solution: `Roots are x = ${r1} and x = ${r2}, giving <strong>${ans}</strong>.`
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
          visual: svgRightTriangle('', 'x', `${hyp} cm`, `${deg}°`),
          prompt: `Use trigonometry to find <strong>x</strong> to <strong>1 decimal place</strong>.`,
          expected: [String(ans), ans.toFixed(1)], displayAnswer: `${ans} cm`,
          formatHint: 'Give your answer in cm to 1 d.p.',
          hint: `sin(${deg}°) = x / ${hyp} ⇒ x = ${hyp} × sin(${deg}°).`,
          solution: `x = ${hyp} × sin(${deg}°) = <strong>${ans} cm</strong>.`
        };
      }
      if (type === 1) {
        const hyp = randInt(8, 20);
        const ans = roundTo(hyp * Math.cos(rad), 1);
        return {
          mode: 'free',
          visual: svgRightTriangle('x', '', `${hyp} cm`, `${deg}°`),
          prompt: `Use trigonometry to find <strong>x</strong> to <strong>1 decimal place</strong>.`,
          expected: [String(ans), ans.toFixed(1)], displayAnswer: `${ans} cm`,
          formatHint: 'Give your answer in cm to 1 d.p.',
          hint: `cos(${deg}°) = x / ${hyp} ⇒ x = ${hyp} × cos(${deg}°).`,
          solution: `x = ${hyp} × cos(${deg}°) = <strong>${ans} cm</strong>.`
        };
      }
      if (type === 2) {
        const opp = randInt(5, 14);
        const ans = roundTo(opp / Math.sin(rad), 1);
        return {
          mode: 'free',
          visual: svgRightTriangle('', `${opp} cm`, 'x', `${deg}°`),
          prompt: `Use trigonometry to find the hypotenuse <strong>x</strong> to <strong>1 decimal place</strong>.`,
          expected: [String(ans), ans.toFixed(1)], displayAnswer: `${ans} cm`,
          formatHint: 'Give your answer in cm to 1 d.p.',
          hint: `sin(${deg}°) = ${opp} / x ⇒ x = ${opp} ÷ sin(${deg}°).`,
          solution: `x = ${opp} ÷ sin(${deg}°) = <strong>${ans} cm</strong>.`
        };
      }
      const adj = randInt(6, 16);
      const ans = roundTo(adj * Math.tan(rad), 1);
      return {
        mode: 'free',
        visual: svgRightTriangle(`${adj} cm`, 'x', '', `${deg}°`),
        prompt: `Use trigonometry to find <strong>x</strong> to <strong>1 decimal place</strong>.`,
        expected: [String(ans), ans.toFixed(1)], displayAnswer: `${ans} cm`,
        formatHint: 'Give your answer in cm to 1 d.p.',
        hint: `tan(${deg}°) = x / ${adj} ⇒ x = ${adj} × tan(${deg}°).`,
        solution: `x = ${adj} × tan(${deg}°) = <strong>${ans} cm</strong>.`
      };
    }
  },
  {
    id: 'shp-g5-cos', domain: 'Shape', gradeNum: 5, gradeLabel: 'Grade 5', tier: 'foundation',
    title: 'SOHCAHTOA: Finding Missing Angles',
    syllabus: 'Find missing angles in right-angled triangles using sin⁻¹, cos⁻¹, and tan⁻¹.',
    generate() {
      const type = randInt(0, 2);
      if (type === 0) {
        const opp = randInt(5, 12);
        const hyp = opp + randInt(3, 10);
        const ans = roundTo((Math.asin(opp / hyp) * 180) / Math.PI, 1);
        return {
          mode: 'free',
          visual: svgRightTriangle('', `${opp} cm`, `${hyp} cm`, 'θ'),
          prompt: `Use trigonometry to find the angle <strong>θ</strong> to <strong>1 decimal place</strong>.`,
          expected: [String(ans), ans.toFixed(1)], displayAnswer: `${ans}°`,
          formatHint: 'Give your answer in degrees to 1 d.p.',
          hint: `sin(θ) = ${opp} / ${hyp} ⇒ θ = sin⁻¹(${opp}/${hyp}).`,
          solution: `θ = sin⁻¹(${opp} ÷ ${hyp}) = <strong>${ans}°</strong>.`
        };
      }
      if (type === 1) {
        const adj = randInt(5, 12);
        const hyp = adj + randInt(3, 10);
        const ans = roundTo((Math.acos(adj / hyp) * 180) / Math.PI, 1);
        return {
          mode: 'free',
          visual: svgRightTriangle(`${adj} cm`, '', `${hyp} cm`, 'θ'),
          prompt: `Use trigonometry to find the angle <strong>θ</strong> to <strong>1 decimal place</strong>.`,
          expected: [String(ans), ans.toFixed(1)], displayAnswer: `${ans}°`,
          formatHint: 'Give your answer in degrees to 1 d.p.',
          hint: `cos(θ) = ${adj} / ${hyp} ⇒ θ = cos⁻¹(${adj}/${hyp}).`,
          solution: `θ = cos⁻¹(${adj} ÷ ${hyp}) = <strong>${ans}°</strong>.`
        };
      }
      const opp = randInt(5, 14), adj = randInt(5, 14);
      const ans = roundTo((Math.atan(opp / adj) * 180) / Math.PI, 1);
      return {
        mode: 'free',
        visual: svgRightTriangle(`${adj} cm`, `${opp} cm`, '', 'θ'),
        prompt: `Use trigonometry to find the angle <strong>θ</strong> to <strong>1 decimal place</strong>.`,
        expected: [String(ans), ans.toFixed(1)], displayAnswer: `${ans}°`,
        formatHint: 'Give your answer in degrees to 1 d.p.',
        hint: `tan(θ) = ${opp} / ${adj} ⇒ θ = tan⁻¹(${opp}/${adj}).`,
        solution: `θ = tan⁻¹(${opp} ÷ ${adj}) = <strong>${ans}°</strong>.`
      };
    }
  },
  {
    id: 'shp-g5-simlen', domain: 'Shape', gradeNum: 5, gradeLabel: 'Grade 5', tier: 'foundation',
    title: 'Similar Shapes (Length Scale Factor)',
    syllabus: 'Calculate missing side lengths in mathematically similar shapes.',
    generate() {
      const k = pick([2, 3, 4, 5]), s = randInt(3, 9);
      const ans = s * k;
      return {
        mode: 'free',
        visual: svgSimilarShapes(k, `L = ${s}`, 'L = ?'),
        prompt: `Two similar rectangles have length scale factor <strong>${k}</strong>. If the smaller side is <strong>${s} cm</strong>, find the corresponding larger side.`,
        expected: [String(ans)], displayAnswer: `${ans} cm`,
        formatHint: 'Enter a number in cm.',
        hint: `Scale factor × smaller length = ${k} × ${s}.`,
        solution: `${s} × ${k} = <strong>${ans} cm</strong>.`
      };
    }
  },

  // Grade 6 (Higher)
  {
    id: 'shp-g6-centre', domain: 'Shape', gradeNum: 6, gradeLabel: 'Grade 6', tier: 'higher',
    title: 'Circle Theorem: Angle at Centre',
    syllabus: 'Apply the theorem: angle at the centre is twice the angle at the circumference.',
    generate() {
      const circum = randInt(28, 72);
      const centre = circum * 2;
      return {
        mode: 'free',
        visual: svgCircleTheorem(`${centre}°`, 'x°'),
        prompt: `The angle at the centre of the circle is <strong>${centre}°</strong>. Find angle <strong>x</strong> at the circumference.`,
        expected: [String(circum)], displayAnswer: `${circum}°`,
        formatHint: 'Enter a number in degrees.',
        hint: `Divide ${centre}° by 2.`,
        solution: `x = ${centre}° ÷ 2 = <strong>${circum}°</strong>.`
      };
    }
  },
  {
    id: 'shp-g6-cyclic', domain: 'Shape', gradeNum: 6, gradeLabel: 'Grade 6', tier: 'higher',
    title: 'Circle Theorem: Cyclic Quadrilaterals',
    syllabus: 'Apply the theorem: opposite angles in a cyclic quadrilateral sum to 180°.',
    generate() {
      const opp = randInt(62, 122);
      const ans = 180 - opp;
      return {
        mode: 'free',
        visual: svgCyclicQuad(opp, 'x°'),
        prompt: `Opposite angles in a cyclic quadrilateral add to 180°. Given one angle is <strong>${opp}°</strong>, find <strong>x</strong>.`,
        expected: [String(ans)], displayAnswer: `${ans}°`,
        formatHint: 'Enter a number in degrees.',
        hint: `180° − ${opp}°.`,
        solution: `x = 180° − ${opp}° = <strong>${ans}°</strong>.`
      };
    }
  },
  {
    id: 'shp-g6-tangent', domain: 'Shape', gradeNum: 6, gradeLabel: 'Grade 6', tier: 'higher',
    title: 'Circle Theorem: Radius & Tangent (90°)',
    syllabus: 'Use the perpendicularity of a tangent and radius at the point of contact.',
    generate() {
      const angO = randInt(28, 68);
      const ans = 90 - angO;
      return {
        mode: 'free',
        visual: svgCircleTangent(angO),
        prompt: `A tangent meets the radius at 90°. If the angle at centre O is <strong>${angO}°</strong>, find angle <strong>x</strong>.`,
        expected: [String(ans)], displayAnswer: `${ans}°`,
        formatHint: 'Enter a number in degrees.',
        hint: `180° − 90° − ${angO}° = 90° − ${angO}°.`,
        solution: `x = 90° − ${angO}° = <strong>${ans}°</strong>.`
      };
    }
  },
  {
    id: 'shp-g6-sector', domain: 'Shape', gradeNum: 6, gradeLabel: 'Grade 6', tier: 'higher',
    title: 'Area of Sectors (Varied Angles)',
    syllabus: 'Calculate sector areas using (θ/360) × πr² across a wide variety of angles (exact π or calculator to 1 d.p.).',
    generate() {
      const item = pick([
        { r: 6, deg: 60, exactCoeff: 6, dec: null, hint: '(60/360) × π × 6² = (1/6) × 36π = 6π.' },
        { r: 6, deg: 120, exactCoeff: 12, dec: null, hint: '(120/360) × π × 6² = (1/3) × 36π = 12π.' },
        { r: 8, deg: 45, exactCoeff: 8, dec: null, hint: '(45/360) × π × 8² = (1/8) × 64π = 8π.' },
        { r: 10, deg: 72, exactCoeff: 20, dec: null, hint: '(72/360) × π × 10² = (1/5) × 100π = 20π.' },
        { r: 6, deg: 150, exactCoeff: 15, dec: null, hint: '(150/360) × π × 6² = (5/12) × 36π = 15π.' },
        { r: 7, deg: 110, exactCoeff: null, dec: roundTo((110 / 360) * Math.PI * 49, 1), hint: '(110/360) × π × 7² ≈ 47.0 cm² (1 d.p.).' },
        { r: 9, deg: 210, exactCoeff: null, dec: roundTo((210 / 360) * Math.PI * 81, 1), hint: '(210/360) × π × 9² ≈ 148.4 cm² (1 d.p.).' }
      ]);
      if (item.exactCoeff !== null) {
        return {
          mode: 'free',
          visual: svgDynamicSector(item.r, item.deg),
          prompt: `A sector of radius <strong>${item.r} cm</strong> has angle <strong>${item.deg}°</strong>. Give its area in terms of <strong>π</strong> (e.g. ${item.exactCoeff}pi).`,
          expected: [`${item.exactCoeff}pi`, String(roundTo(item.exactCoeff * Math.PI, 2))],
          displayAnswer: `${item.exactCoeff}π cm²`,
          formatHint: 'Give your answer in terms of π (e.g. 12pi).',
          hint: item.hint,
          solution: `Area = <strong>${item.exactCoeff}π cm²</strong>.`
        };
      } else {
        return {
          mode: 'free',
          visual: svgDynamicSector(item.r, item.deg),
          prompt: `A sector of radius <strong>${item.r} cm</strong> has angle <strong>${item.deg}°</strong>. Calculate its area using a calculator to <strong>1 decimal place</strong>.`,
          expected: [String(item.dec)],
          displayAnswer: `${item.dec} cm²`,
          tol: 0.15,
          formatHint: 'Give your answer in cm² to 1 d.p.',
          hint: item.hint,
          solution: `Area ≈ <strong>${item.dec} cm²</strong>.`
        };
      }
    }
  },
  {
    id: 'shp-g6-vecadd', domain: 'Shape', gradeNum: 6, gradeLabel: 'Grade 6', tier: 'higher',
    title: 'Vector Addition (Triangle Law)',
    syllabus: 'Combine vector paths using OB = OA + AB.',
    generate() {
      const a = randInt(2, 6), b = randInt(2, 6);
      const ans = `${a}a + ${b}b`;
      const mc = makeMC(ans, [`${a}a - ${b}b`, `${b}a + ${a}b`, `${a + b}a + b`]);
      return {
        mode: 'mc',
        visual: svgVectorTriangle(`${a}a`, `${b}b`, 'OB = ?'),
        prompt: `If <strong>OA = ${a}a</strong> and <strong>AB = ${b}b</strong>, find the vector <strong>OB</strong>.`,
        ...mc,
        hint: 'Use the triangle law: OB = OA + AB.',
        solution: `OB = OA + AB = <strong>${ans}</strong>.`
      };
    }
  },
  {
    id: 'shp-g6-vecsub', domain: 'Shape', gradeNum: 6, gradeLabel: 'Grade 6', tier: 'higher',
    title: 'Vector Paths & Subtraction',
    syllabus: 'Reverse vector directions to find AB = −OA + OB.',
    generate() {
      const p = randInt(4, 8), q = randInt(2, 5);
      const ans = `${p}a - ${q}b`;
      const mc = makeMC(ans, [`${p}a + ${q}b`, `${q}b - ${p}a`, `${p - q}a`]);
      return {
        mode: 'mc',
        visual: svgVectorTriangle(`${q}b`, 'AB = ?', `${p}a`),
        prompt: `Given <strong>OA = ${q}b</strong> and <strong>OB = ${p}a</strong>, find <strong>AB</strong>.`,
        ...mc,
        hint: `AB = AO + OB = −OA + OB.`,
        solution: `AB = <strong>${ans}</strong>.`
      };
    }
  },

  // Grade 7 (Higher)
  {
    id: 'shp-g7-areascale', domain: 'Shape', gradeNum: 7, gradeLabel: 'Grade 7', tier: 'higher',
    title: 'Similar Shapes (Area Scale Factor k²)',
    syllabus: 'Use Area Scale Factor = (Length Scale Factor)².',
    generate() {
      const k = pick([2, 3, 4, 5]);
      const a1 = randInt(5, 14);
      const a2 = a1 * k * k;
      return {
        mode: 'free',
        visual: svgSimilarShapes(k, `A = ${a1}`, 'A = ?'),
        prompt: `Similar shapes have length scale factor <strong>${k}</strong>. If the smaller area is <strong>${a1} cm²</strong>, find the larger area.`,
        expected: [String(a2)], displayAnswer: `${a2} cm²`,
        formatHint: 'Enter a number in cm².',
        hint: `Multiply ${a1} by ${k}² (${k * k}).`,
        solution: `${a1} × ${k * k} = <strong>${a2} cm²</strong>.`
      };
    }
  },
  {
    id: 'shp-g7-volscale', domain: 'Shape', gradeNum: 7, gradeLabel: 'Grade 7', tier: 'higher',
    title: 'Similar Solids (Volume Scale Factor k³)',
    syllabus: 'Use Volume Scale Factor = (Length Scale Factor)³.',
    generate() {
      const k = pick([2, 3, 4]);
      const v1 = randInt(5, 15);
      const v2 = v1 * k * k * k;
      return {
        mode: 'free',
        visual: svgSimilarShapes(k, `V = ${v1}`, 'V = ?'),
        prompt: `Two mathematically similar solids have length scale factor <strong>${k}</strong>. The smaller solid has volume <strong>${v1} cm³</strong>. Find the volume of the larger solid.`,
        expected: [String(v2)], displayAnswer: `${v2} cm³`,
        formatHint: 'Enter a number in cm³.',
        hint: `Multiply ${v1} by ${k}³ (${k * k * k}).`,
        solution: `${v1} × ${k}³ = ${v1} × ${k * k * k} = <strong>${v2} cm³</strong>.`
      };
    }
  },
  {
    id: 'shp-g7-triareasin', domain: 'Shape', gradeNum: 7, gradeLabel: 'Grade 7', tier: 'higher',
    title: 'Area of Non-Right Triangles (Calculator)',
    syllabus: 'Use a calculator with Area = ½ab sin(C) for angles greater than 30° (including obtuse angles) to 1 decimal place.',
    generate() {
      const a = randInt(6, 13), b = randInt(7, 14);
      const angle = pick([38, 42, 47, 54, 65, 72, 83, 105, 118, 125, 135]);
      const rad = (angle * Math.PI) / 180;
      const exactArea = 0.5 * a * b * Math.sin(rad);
      const ans = roundTo(exactArea, 1);
      return {
        mode: 'free',
        visual: svgCalcTriangle(`${a} cm`, `${b} cm`, angle),
        prompt: `Use your calculator and <strong>Area = ½ab sin(C)</strong> to find the area of the triangle with <strong>a = ${a} cm</strong>, <strong>b = ${b} cm</strong>, and <strong>C = ${angle}°</strong>. Give your answer to <strong>1 decimal place</strong>.`,
        expected: [String(ans)],
        displayAnswer: `${ans} cm²`,
        tol: 0.15,
        formatHint: 'Give your answer in cm² to 1 d.p.',
        hint: `Press 0.5 × ${a} × ${b} × sin(${angle}°) on your calculator and round to 1 decimal place.`,
        solution: `0.5 × ${a} × ${b} × sin(${angle}°) = ${exactArea.toFixed(3)}... ≈ <strong>${ans} cm²</strong>.`
      };
    }
  },

  // Grade 8 (Higher)
  {
    id: 'shp-g8-cone', domain: 'Shape', gradeNum: 8, gradeLabel: 'Grade 8', tier: 'higher',
    title: 'Volume of Cones',
    syllabus: 'Calculate exact volumes of cones using V = (1/3)πr²h.',
    generate() {
      const r = pick([3, 6]), h = randInt(4, 10);
      const volCoeff = (r * r * h) / 3;
      return {
        mode: 'free',
        visual: svgConeOrSphere('Cone', `r = ${r} cm, h = ${h} cm`),
        prompt: `Find the exact volume of the cone in terms of <strong>π</strong> (e.g. 12pi). Formula: V = (1/3)πr²h.`,
        expected: [`${volCoeff}pi`, String(roundTo(volCoeff * Math.PI, 2))], displayAnswer: `${volCoeff}π cm³`,
        formatHint: 'Give your answer in terms of π (e.g. 24pi).',
        hint: `V = (1/3) × π × ${r}² × ${h}.`,
        solution: `V = (1/3) × ${r * r} × ${h} × π = <strong>${volCoeff}π cm³</strong>.`
      };
    }
  },
  {
    id: 'shp-g8-sphere', domain: 'Shape', gradeNum: 8, gradeLabel: 'Grade 8', tier: 'higher',
    title: 'Volume of Spheres',
    syllabus: 'Calculate exact volumes of spheres using V = (4/3)πr³.',
    generate() {
      const r = pick([3, 6]);
      const coeff = (4 * r * r * r) / 3;
      return {
        mode: 'free',
        visual: svgSphere(r),
        prompt: `Volume of a sphere is V = (4/3)πr³. For <strong>r = ${r} cm</strong>, give the volume in terms of <strong>π</strong> (e.g. 36pi).`,
        expected: [`${coeff}pi`, String(roundTo(coeff * Math.PI, 2))], displayAnswer: `${coeff}π cm³`,
        formatHint: 'Give your answer in terms of π (e.g. 36pi).',
        hint: `${r}³ = ${r * r * r}; (4/3) × ${r * r * r} = ${coeff}.`,
        solution: `V = <strong>${coeff}π cm³</strong>.`
      };
    }
  },
  {
    id: 'shp-g8-chord', domain: 'Shape', gradeNum: 8, gradeLabel: 'Grade 8', tier: 'higher',
    title: 'Intersecting Chords (Inside & Outside)',
    syllabus: 'Find unknown chord or secant segments when lines intersect inside or outside a circle (PA × PB = PC × PD).',
    generate() {
      const outside = Math.random() < 0.55;
      if (!outside) {
        const item = pick([[3, 8, 4, 6], [4, 6, 3, 8], [2, 9, 3, 6], [4, 9, 6, 6], [3, 10, 5, 6]]);
        return {
          mode: 'free',
          visual: svgIntersectingChords(item[0], item[1], item[2], 'x'),
          prompt: `Two chords intersect <strong>inside</strong> a circle: one splits into segments <strong>${item[0]} cm</strong> and <strong>${item[1]} cm</strong>; the other has segment <strong>${item[2]} cm</strong> and length <strong>x</strong>. Find <strong>x</strong>.`,
          expected: [String(item[3])], displayAnswer: `${item[3]} cm`,
          formatHint: 'Enter a number in cm.',
          hint: `${item[0] * item[1]} = ${item[2]}x.`,
          solution: `x = ${item[0] * item[1]} ÷ ${item[2]} = <strong>${item[3]} cm</strong>.`
        };
      } else {
        const item = pick([
          { pa: 4, ab: 5, pc: 3, cd: 9 },
          { pa: 3, ab: 5, pc: 4, cd: 2 },
          { pa: 5, ab: 7, pc: 6, cd: 4 },
          { pa: 4, ab: 8, pc: 6, cd: 2 },
          { pa: 6, ab: 6, pc: 4, cd: 14 }
        ]);
        const pb = item.pa + item.ab;
        const secantSvg = `<svg viewBox="0 0 280 148" class="w-full max-w-xs">
          <circle cx="176" cy="74" r="52" fill="#1e1b4b" fill-opacity="0.35" stroke="#818cf8" stroke-width="2.2"/>
          <line x1="26" y1="74" x2="224" y2="52" stroke="#2dd4bf" stroke-width="2.2"/>
          <line x1="26" y1="74" x2="220" y2="102" stroke="#fbbf24" stroke-width="2.2"/>
          <circle cx="26" cy="74" r="3.5" fill="#f8fafc"/>
          <text x="16" y="78" fill="#f8fafc" font-size="11" font-weight="800">P</text>
          <text x="76" y="60" fill="#5eead4" font-size="11" font-weight="800">${item.pa}</text>
          <text x="172" y="48" fill="#5eead4" font-size="11" font-weight="800">${item.ab}</text>
          <text x="76" y="96" fill="#fde68a" font-size="11" font-weight="800">${item.pc}</text>
          <text x="172" y="112" fill="#fde68a" font-size="11" font-weight="800">x</text>
        </svg>`;
        return {
          mode: 'free',
          visual: secantSvg,
          prompt: `Two chords meet at point <strong>P outside</strong> the circle. On the top line, external part <strong>PA = ${item.pa} cm</strong> and internal chord <strong>AB = ${item.ab} cm</strong>. On the bottom line, external part <strong>PC = ${item.pc} cm</strong> and internal chord <strong>CD = x</strong>. Find <strong>x</strong>.`,
          expected: [String(item.cd)], displayAnswer: `${item.cd} cm`,
          formatHint: 'Enter a number in cm.',
          hint: `PB = ${item.pa} + ${item.ab} = ${pb}. So ${item.pa} × ${pb} = ${item.pc}(${item.pc} + x).`,
          solution: `${item.pa * pb} = ${item.pc}(${item.pc} + x) ⇒ ${item.pc} + x = ${(item.pa * pb) / item.pc} ⇒ x = <strong>${item.cd} cm</strong>.`
        };
      }
    }
  },

  // Grade 9 (Higher)
  {
    id: 'shp-g9-3ddiag', domain: 'Shape', gradeNum: 9, gradeLabel: 'Grade 9', tier: 'higher',
    title: '3D Pythagoras (Space Diagonal)',
    syllabus: 'Apply Pythagoras theorem in 3D cuboids using d = √(a² + b² + c²).',
    generate() {
      const item = pick([[2, 3, 6, 7], [1, 4, 8, 9], [2, 6, 9, 11], [4, 4, 7, 9]]);
      return {
        mode: 'free',
        visual: svgCuboid3D(item[2], item[1], item[0]),
        prompt: `Find the 3D space diagonal of a cuboid with dimensions <strong>${item[0]} cm</strong>, <strong>${item[1]} cm</strong>, and <strong>${item[2]} cm</strong>.`,
        expected: [String(item[3])], displayAnswer: `${item[3]} cm`,
        formatHint: 'Enter a number in cm.',
        hint: `${item[0] * item[0]} + ${item[1] * item[1]} + ${item[2] * item[2]} = ${item[3] * item[3]}.`,
        solution: `√${item[3] * item[3]} = <strong>${item[3]} cm</strong>.`
      };
    }
  },
  {
    id: 'shp-g9-3dtrig', domain: 'Shape', gradeNum: 9, gradeLabel: 'Grade 9', tier: 'higher',
    title: '3D Trigonometry (Cuboids & Pyramids)',
    syllabus: 'Calculate angles between lines and planes in 3D cuboids and square-based pyramids using Pythagoras and SOHCAHTOA.',
    generate() {
      const isPyramid = Math.random() < 0.45;
      if (!isPyramid) {
        const l = randInt(6, 12), w = randInt(4, 9), h = randInt(4, 10);
        const baseDiag = Math.sqrt(l * l + w * w);
        const angle = roundTo((Math.atan(h / baseDiag) * 180) / Math.PI, 1);
        const visual = `<svg viewBox="0 0 280 148" class="w-full max-w-xs">
          <rect x="65" y="55" width="115" height="62" fill="#0d9488" fill-opacity="0.2" stroke="#2dd4bf" stroke-width="2"/>
          <polygon points="65,55 105,28 220,28 180,55" fill="#0d9488" fill-opacity="0.14" stroke="#2dd4bf" stroke-width="2"/>
          <polygon points="180,55 220,28 220,90 180,117" fill="#0d9488" fill-opacity="0.26" stroke="#2dd4bf" stroke-width="2"/>
          <line x1="65" y1="117" x2="220" y2="90" stroke="#38bdf8" stroke-width="1.8" stroke-dasharray="4 3"/>
          <line x1="65" y1="117" x2="220" y2="28" stroke="#fbbf24" stroke-width="2.4"/>
          <text x="122" y="133" fill="#f8fafc" font-size="11" font-weight="700" text-anchor="middle">${l} cm</text>
          <text x="208" y="114" fill="#5eead4" font-size="11" font-weight="700">${w} cm</text>
          <text x="228" y="64" fill="#f8fafc" font-size="11" font-weight="700">${h} cm</text>
          <text x="112" y="106" fill="#fde68a" font-size="12" font-weight="800">θ</text>
        </svg>`;
        return {
          mode: 'free',
          visual,
          prompt: `A cuboid measures <strong>${l} cm × ${w} cm × ${h} cm</strong>. Find the angle <strong>θ</strong> that the space diagonal makes with the horizontal base, to <strong>1 decimal place</strong>.`,
          expected: [String(angle), angle.toFixed(1)], displayAnswer: `${angle}°`, tol: 0.15,
          formatHint: 'Give your answer in degrees to 1 d.p.',
          hint: `Base diagonal = √(${l}² + ${w}²) = √${l * l + w * w} ≈ ${baseDiag.toFixed(2)} cm. Then tan(θ) = ${h} ÷ ${baseDiag.toFixed(2)}.`,
          solution: `Base diagonal = √${l * l + w * w}. θ = tan⁻¹(${h} / √${l * l + w * w}) = <strong>${angle}°</strong>.`
        };
      } else {
        const side = pick([6, 8, 10, 12]), h = randInt(5, 11);
        const halfDiag = 0.5 * side * Math.sqrt(2);
        const angle = roundTo((Math.atan(h / halfDiag) * 180) / Math.PI, 1);
        const visual = `<svg viewBox="0 0 280 148" class="w-full max-w-xs">
          <polygon points="56,118 186,118 228,90 98,90" fill="#0d9488" fill-opacity="0.2" stroke="#2dd4bf" stroke-width="2"/>
          <line x1="142" y1="22" x2="56" y2="118" stroke="#fbbf24" stroke-width="2.4"/>
          <line x1="142" y1="22" x2="186" y2="118" stroke="#2dd4bf" stroke-width="2"/>
          <line x1="142" y1="22" x2="228" y2="90" stroke="#2dd4bf" stroke-width="2"/>
          <line x1="142" y1="22" x2="98" y2="90" stroke="#475569" stroke-width="1.5" stroke-dasharray="4 3"/>
          <line x1="142" y1="22" x2="142" y2="104" stroke="#38bdf8" stroke-width="2" stroke-dasharray="4 3"/>
          <line x1="56" y1="118" x2="142" y2="104" stroke="#38bdf8" stroke-width="1.8" stroke-dasharray="4 3"/>
          <text x="121" y="134" fill="#f8fafc" font-size="11" font-weight="700" text-anchor="middle">${side} cm</text>
          <text x="218" y="112" fill="#5eead4" font-size="11" font-weight="700">${side} cm</text>
          <text x="150" y="68" fill="#38bdf8" font-size="11" font-weight="700">h = ${h} cm</text>
          <text x="86" y="111" fill="#fde68a" font-size="12" font-weight="800">θ</text>
        </svg>`;
        return {
          mode: 'free',
          visual,
          prompt: `A right pyramid has a square base of side <strong>${side} cm</strong> and vertical height <strong>${h} cm</strong>. Find the angle <strong>θ</strong> that a slant edge makes with the base, to <strong>1 decimal place</strong>.`,
          expected: [String(angle), angle.toFixed(1)], displayAnswer: `${angle}°`, tol: 0.15,
          formatHint: 'Give your answer in degrees to 1 d.p.',
          hint: `Half-diagonal = ½√(${side}² + ${side}²) = ${(halfDiag).toFixed(2)} cm. Then tan(θ) = ${h} ÷ ${(halfDiag).toFixed(2)}.`,
          solution: `Half-diagonal = ${halfDiag.toFixed(2)} cm ⇒ θ = tan⁻¹(${h} ÷ ${halfDiag.toFixed(2)}) = <strong>${angle}°</strong>.`
        };
      }
    }
  },

  // =======================================================================
  // 4. DATA (WISDOM) — 18 INDIVIDUAL LEARNING OBJECTIVES
  // =======================================================================
  // Grade 1–2
  {
    id: 'dat-g2-mean', domain: 'Data', gradeNum: 2, gradeLabel: 'Grade 1–2', tier: 'foundation',
    title: 'Calculating the Mean',
    syllabus: 'Calculate the arithmetic mean of a list of numbers.',
    generate() {
      const a = randInt(3, 10);
      const list = [a, a + 2, a + 4, a + 6];
      const mean = a + 3;
      return {
        mode: 'free',
        prompt: `Find the <strong>mean</strong> of the data set: <strong>${list.join(', ')}</strong>`,
        expected: [String(mean)], displayAnswer: String(mean),
        formatHint: 'Enter a number.',
        hint: `Sum = ${4 * a + 12}. Divide by 4.`,
        solution: `(${4 * a + 12}) ÷ 4 = <strong>${mean}</strong>.`
      };
    }
  },
  {
    id: 'dat-g2-median', domain: 'Data', gradeNum: 2, gradeLabel: 'Grade 1–2', tier: 'foundation',
    title: 'Finding the Median',
    syllabus: 'Identify the middle value of an ordered data set.',
    generate() {
      const a = randInt(3, 12);
      const list = [a, a + 2, a + 5, a + 8, a + 11];
      const med = list[2];
      return {
        mode: 'free',
        prompt: `Find the <strong>median</strong> of the ordered data: <strong>${list.join(', ')}</strong>`,
        expected: [String(med)], displayAnswer: String(med),
        formatHint: 'Enter a number.',
        hint: `The 3rd of 5 ordered values is ${med}.`,
        solution: `Middle value = <strong>${med}</strong>.`
      };
    }
  },
  {
    id: 'dat-g2-range', domain: 'Data', gradeNum: 2, gradeLabel: 'Grade 1–2', tier: 'foundation',
    title: 'Calculating the Range',
    syllabus: 'Measure spread using Range = Largest − Smallest.',
    generate() {
      const a = randInt(3, 12), r = randInt(8, 19);
      const list = [a, a + 3, a + 5, a + r - 2, a + r];
      return {
        mode: 'free',
        prompt: `Find the <strong>range</strong> of: <strong>${list.join(', ')}</strong>`,
        expected: [String(r)], displayAnswer: String(r),
        formatHint: 'Enter a number.',
        hint: `${a + r} − ${a}.`,
        solution: `${a + r} − ${a} = <strong>${r}</strong>.`
      };
    }
  },

  // Grade 3
  {
    id: 'dat-g3-nota', domain: 'Data', gradeNum: 3, gradeLabel: 'Grade 3', tier: 'foundation',
    title: 'Probability of Not Happening (1 − P)',
    syllabus: 'Use the complement rule P(not A) = 1 − P(A).',
    generate() {
      const p = pick([0.12, 0.15, 0.25, 0.3, 0.35, 0.42, 0.65]);
      const ans = roundTo(1 - p, 2);
      return {
        mode: 'free',
        prompt: `The probability an event happens is <strong>${p}</strong>. Find the probability it <strong>does not</strong> happen.`,
        expected: [String(ans)], displayAnswer: String(ans),
        formatHint: 'Enter a decimal.',
        hint: `1 − ${p}.`,
        solution: `1 − ${p} = <strong>${ans}</strong>.`
      };
    }
  },
  {
    id: 'dat-g3-freq', domain: 'Data', gradeNum: 3, gradeLabel: 'Grade 3', tier: 'foundation',
    title: 'Expected Frequency',
    syllabus: 'Calculate expected outcomes using Probability × Number of Trials.',
    generate() {
      const p = pick([0.2, 0.25, 0.3, 0.4, 0.5]), trials = pick([40, 60, 80, 100, 150]);
      const ans = roundTo(p * trials, 1);
      return {
        mode: 'free',
        prompt: `A biased spinner lands on Red with probability <strong>${p}</strong>. How many times do you expect Red in <strong>${trials} spins</strong>?`,
        expected: [String(ans)], displayAnswer: String(ans),
        formatHint: 'Enter a number.',
        hint: `${p} × ${trials}.`,
        solution: `${p} × ${trials} = <strong>${ans}</strong>.`
      };
    }
  },
  {
    id: 'dat-g3-pie', domain: 'Data', gradeNum: 3, gradeLabel: 'Grade 3', tier: 'foundation',
    title: 'Pie Chart Sector Angles',
    syllabus: 'Calculate angles in a pie chart from frequencies.',
    generate() {
      const total = pick([24, 30, 36, 40, 60, 72]);
      const item = randInt(3, total / 2);
      const deg = (item / total) * 360;
      return {
        mode: 'free',
        visual: svgPieChart(deg, `${item} out of ${total}`),
        prompt: `In a survey of <strong>${total}</strong> students, <strong>${item}</strong> choose football. What angle (in degrees) represents football on a pie chart?`,
        expected: [String(deg)], displayAnswer: `${deg}°`,
        formatHint: 'Enter a number in degrees.',
        hint: `(${item} ÷ ${total}) × 360°.`,
        solution: `(${item} ÷ ${total}) × 360° = <strong>${deg}°</strong>.`
      };
    }
  },

  // Grade 4
  {
    id: 'dat-g4-estmean', domain: 'Data', gradeNum: 4, gradeLabel: 'Grade 4', tier: 'foundation',
    title: 'Estimated Mean from Grouped Table',
    syllabus: 'Estimate the mean of grouped data using class midpoints.',
    generate() {
      const w = 10, f1 = randInt(2, 5), f2 = randInt(4, 8), f3 = randInt(2, 5);
      const m1 = 5, m2 = 15, m3 = 25;
      const sumF = f1 + f2 + f3;
      const sumFX = f1 * m1 + f2 * m2 + f3 * m3;
      const ans = roundTo(sumFX / sumF, 1);
      return {
        mode: 'free',
        prompt: `Grouped scores: <strong>0–10</strong> (mid 5, freq <strong>${f1}</strong>), <strong>10–20</strong> (mid 15, freq <strong>${f2}</strong>), <strong>20–30</strong> (mid 25, freq <strong>${f3}</strong>). Estimate the mean to 1 d.p.`,
        expected: [String(ans)], displayAnswer: String(ans),
        formatHint: 'Give your answer to 1 d.p.',
        hint: `Σfx = ${sumFX}, Σf = ${sumF}.`,
        solution: `${sumFX} ÷ ${sumF} ≈ <strong>${ans}</strong>.`
      };
    }
  },
  {
    id: 'dat-g4-indprob', domain: 'Data', gradeNum: 4, gradeLabel: 'Grade 4', tier: 'foundation',
    title: 'Independent Events (AND Rule)',
    syllabus: 'Multiply probabilities for independent events: P(A and B) = P(A) × P(B).',
    generate() {
      const p1 = pick([0.2, 0.3, 0.4, 0.5]), p2 = pick([0.2, 0.3, 0.5, 0.6]);
      const ans = roundTo(p1 * p2, 2);
      return {
        mode: 'free',
        visual: svgProbTree(p1, p2),
        prompt: `Events A and B are independent. <strong>P(A) = ${p1}</strong> and <strong>P(B) = ${p2}</strong>. Find <strong>P(A and B)</strong>.`,
        expected: [String(ans)], displayAnswer: String(ans),
        formatHint: 'Enter a decimal.',
        hint: `Multiply ${p1} × ${p2}.`,
        solution: `${p1} × ${p2} = <strong>${ans}</strong>.`
      };
    }
  },

  // Grade 5
  {
    id: 'dat-g5-cond', domain: 'Data', gradeNum: 5, gradeLabel: 'Grade 5', tier: 'foundation',
    title: 'Conditional Probability (Without Replacement)',
    syllabus: 'Calculate probabilities of two dependent events without replacement.',
    generate() {
      const r = randInt(3, 6), b = randInt(3, 6);
      const tot = r + b;
      const num = r * (r - 1), den = tot * (tot - 1);
      const g = gcd(num, den);
      const simp = `${num / g}/${den / g}`;
      return {
        mode: 'free',
        visual: svgBagCounters('Red', r, '#ef4444', 'Blue', b, '#3b82f6'),
        prompt: `A bag contains <strong>${r} red</strong> and <strong>${b} blue</strong> counters. Two counters are taken <strong>without replacement</strong>. Find the probability <strong>both are red</strong> as a simplified fraction.`,
        expected: [simp, String(roundTo(num / den, 4))], displayAnswer: simp,
        formatHint: 'Enter a simplified fraction.',
        hint: `(${r}/${tot}) × (${r - 1}/${tot - 1}).`,
        solution: `${num}/${den} = <strong>${simp}</strong>.`
      };
    }
  },
  {
    id: 'dat-g5-venn', domain: 'Data', gradeNum: 5, gradeLabel: 'Grade 5', tier: 'foundation',
    title: 'Venn Diagrams & Set Probability',
    syllabus: 'Read regions of a Venn diagram to calculate set counts and probabilities.',
    generate() {
      const onlyA = randInt(3, 8), both = randInt(2, 6), onlyB = randInt(4, 9), out = randInt(1, 5);
      const tot = onlyA + both + onlyB + out;
      const ans = `${both}/${tot}`;
      return {
        mode: 'free',
        visual: svgVennDiagram(onlyA, both, onlyB, out, 'Swim', 'Run'),
        prompt: `The Venn diagram shows <strong>${tot}</strong> students. One student is picked at random. Find <strong>P(Swim and Run)</strong> as a fraction.`,
        expected: [ans, `${both}/${tot}`], displayAnswer: ans,
        formatHint: 'Enter a fraction (e.g. 4/20).',
        hint: `Intersection count is ${both} out of ${tot}.`,
        solution: `P(Swim and Run) = <strong>${ans}</strong>.`
      };
    }
  },

  // Grade 6 (Higher)
  {
    id: 'dat-g6-iqr', domain: 'Data', gradeNum: 6, gradeLabel: 'Grade 6', tier: 'higher',
    title: 'Interquartile Range (IQR)',
    syllabus: 'Calculate Interquartile Range using IQR = Upper Quartile − Lower Quartile.',
    generate() {
      const minV = randInt(5, 12), lq = minV + randInt(5, 9), med = lq + randInt(4, 7), uq = med + randInt(5, 9), maxV = uq + randInt(4, 10);
      const iqr = uq - lq;
      return {
        mode: 'free',
        visual: svgBoxPlot(minV, lq, med, uq, maxV),
        prompt: `From the box plot shown, calculate the <strong>interquartile range (IQR)</strong>.`,
        expected: [String(iqr)], displayAnswer: String(iqr),
        formatHint: 'Enter a number.',
        hint: `IQR = UQ − LQ = ${uq} − ${lq}.`,
        solution: `${uq} − ${lq} = <strong>${iqr}</strong>.`
      };
    }
  },
  {
    id: 'dat-g6-hist', domain: 'Data', gradeNum: 6, gradeLabel: 'Grade 6', tier: 'higher',
    title: 'Histograms (Frequency Density)',
    syllabus: 'Calculate frequency using Frequency = Frequency Density × Class Width.',
    generate() {
      const width = pick([5, 10, 15, 20]);
      const fd = pick([0.4, 0.6, 0.8, 1.2, 1.5, 2.4]);
      const freq = roundTo(width * fd, 1);
      return {
        mode: 'free',
        visual: svgHistogramBar(`${width}`, `${fd}`),
        prompt: `A histogram bar has class width <strong>${width}</strong> and frequency density <strong>${fd}</strong>. Find the <strong>frequency</strong>.`,
        expected: [String(freq)], displayAnswer: String(freq),
        formatHint: 'Enter a number.',
        hint: `Frequency = Class width × Frequency density.`,
        solution: `${width} × ${fd} = <strong>${freq}</strong>.`
      };
    }
  },

  // Grade 7 (Higher)
  {
    id: 'dat-g7-cumfreq', domain: 'Data', gradeNum: 7, gradeLabel: 'Grade 7', tier: 'higher',
    title: 'Cumulative Frequency (Median Position)',
    syllabus: 'Find the cumulative frequency position for the median or quartiles.',
    generate() {
      const n = pick([60, 80, 100, 120]);
      const pos = n / 2;
      return {
        mode: 'free',
        visual: svgCumulativeFreq(n),
        prompt: `A cumulative frequency graph has total frequency <strong>N = ${n}</strong>. At what <strong>cumulative frequency</strong> do you read off the <strong>median</strong>?`,
        expected: [String(pos)], displayAnswer: String(pos),
        formatHint: 'Enter a number.',
        hint: `Divide ${n} by 2.`,
        solution: `${n} ÷ 2 = <strong>${pos}</strong>.`
      };
    }
  },
  {
    id: 'dat-g7-condtree', domain: 'Data', gradeNum: 7, gradeLabel: 'Grade 7', tier: 'higher',
    title: 'Tree Diagrams (At Least One / Two Same)',
    syllabus: 'Calculate combined probabilities from tree diagrams.',
    generate() {
      const pA = pick([0.4, 0.5, 0.6]);
      const pB = pick([0.3, 0.5, 0.7]);
      const ans = roundTo(pA * pB, 2);
      return {
        mode: 'free',
        visual: svgProbTree(pA, pB),
        prompt: `Using the probability tree shown, calculate <strong>P(A and B)</strong>.`,
        expected: [String(ans)], displayAnswer: String(ans),
        formatHint: 'Enter a decimal.',
        hint: `Multiply along the branch: ${pA} × ${pB}.`,
        solution: `${pA} × ${pB} = <strong>${ans}</strong>.`
      };
    }
  },

  // Grade 8 (Higher)
  {
    id: 'dat-g8-strat', domain: 'Data', gradeNum: 8, gradeLabel: 'Grade 8', tier: 'higher',
    title: 'Stratified Sampling',
    syllabus: 'Calculate sample sizes proportionally using (Stratum ÷ Total Population) × Sample Size.',
    generate() {
      const totalPop = 400, sample = 60, stratum = pick([80, 100, 120, 160]);
      const ans = (stratum / totalPop) * sample;
      return {
        mode: 'free',
        prompt: `A school of <strong>${totalPop}</strong> students has <strong>${stratum}</strong> in Year 10. For a stratified sample of <strong>${sample}</strong> students, how many Year 10 students should be selected?`,
        expected: [String(ans)], displayAnswer: String(ans),
        formatHint: 'Enter a whole number.',
        hint: `(${stratum} ÷ ${totalPop}) × ${sample}.`,
        solution: `(${stratum} ÷ ${totalPop}) × ${sample} = <strong>${ans}</strong>.`
      };
    }
  },
  {
    id: 'dat-g8-histfd', domain: 'Data', gradeNum: 8, gradeLabel: 'Grade 8', tier: 'higher',
    title: 'Finding Frequency Density from Data',
    syllabus: 'Calculate Frequency Density = Frequency ÷ Class Width.',
    generate() {
      const w = pick([5, 10, 20]), f = w * pick([1.2, 1.5, 2.4, 3.2]);
      const ans = roundTo(f / w, 2);
      return {
        mode: 'free',
        prompt: `A class interval has width <strong>${w}</strong> and frequency <strong>${f}</strong>. Calculate its <strong>frequency density</strong>.`,
        expected: [String(ans)], displayAnswer: String(ans),
        formatHint: 'Enter a number (up to 2 d.p.).',
        hint: `Frequency density = ${f} ÷ ${w}.`,
        solution: `${f} ÷ ${w} = <strong>${ans}</strong>.`
      };
    }
  },

  // Grade 9 (Higher)
  {
    id: 'dat-g9-condvenn', domain: 'Data', gradeNum: 9, gradeLabel: 'Grade 9', tier: 'higher',
    title: 'Conditional Probability Given A',
    syllabus: 'Calculate P(B given A) = n(A ∩ B) ÷ n(A).',
    generate() {
      const onlyA = randInt(3, 7), both = randInt(2, 5), onlyB = randInt(4, 8), out = randInt(1, 4);
      const ans = `${both}/${onlyA + both}`;
      return {
        mode: 'free',
        visual: svgVennDiagram(onlyA, both, onlyB, out, 'A', 'B'),
        prompt: `Given a person is in set <strong>A</strong>, find the probability they are also in set <strong>B</strong>, i.e., <strong>P(B | A)</strong>, as a fraction.`,
        expected: [ans, String(roundTo(both / (onlyA + both), 3))], displayAnswer: ans,
        formatHint: 'Enter a fraction (e.g. 3/8).',
        hint: `Restrict to set A (${onlyA + both} elements); ${both} of them are in B.`,
        solution: `P(B | A) = <strong>${ans}</strong>.`
      };
    }
  },
  {
    id: 'dat-g9-bayes', domain: 'Data', gradeNum: 9, gradeLabel: 'Grade 9', tier: 'higher',
    title: 'Two-Stage Dependent Probability',
    syllabus: 'Calculate two-step probabilities where the second probability depends on the first.',
    generate() {
      const n1 = randInt(4, 7), n2 = randInt(3, 6);
      const tot = n1 + n2;
      const num = n1 * n2, den = tot * (tot - 1);
      const g = gcd(num, den);
      const simp = `${num / g}/${den / g}`;
      return {
        mode: 'free',
        visual: svgBagCounters('Gold', n1, '#fbbf24', 'Silver', n2, '#94a3b8'),
        prompt: `A box has <strong>${n1} gold</strong> and <strong>${n2} silver</strong> tokens. Two are drawn <strong>without replacement</strong>. Find <strong>P(Gold then Silver)</strong> as a simplified fraction.`,
        expected: [simp, String(roundTo(num / den, 4))], displayAnswer: simp,
        formatHint: 'Enter a simplified fraction.',
        hint: `(${n1}/${tot}) × (${n2}/${tot - 1}).`,
        solution: `${num}/${den} = <strong>${simp}</strong>.`
      };
    }
  }
];