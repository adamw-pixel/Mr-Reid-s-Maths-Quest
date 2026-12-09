// =========================================================================
// IGCSE MATHS QUEST — 3. SHAPE (25 Objectives)
// =========================================================================

window.IGCSE_QUESTS = window.IGCSE_QUESTS || [];
window.IGCSE_QUESTS.push(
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
  }
);
