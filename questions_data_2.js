// =========================================================================
// IGCSE MATHS QUEST — 4. DATA (18 Objectives)
// =========================================================================

window.IGCSE_QUESTS = window.IGCSE_QUESTS || [];
window.IGCSE_QUESTS.push(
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
);
