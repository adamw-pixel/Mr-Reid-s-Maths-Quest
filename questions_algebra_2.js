// =========================================================================
// IGCSE MATHS QUEST — 2. ALGEBRA (25 Objectives)
// =========================================================================

window.IGCSE_QUESTS = window.IGCSE_QUESTS || [];
window.IGCSE_QUESTS.push(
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
  }
);
