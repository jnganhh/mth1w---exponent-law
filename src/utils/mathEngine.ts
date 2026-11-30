import {
  ComputedLawModel,
  ExponentLawId,
  GraphArc,
  GraphMarker,
  LawParams,
  MistakeComparison,
  PatternTableRow,
} from '../types/exponents';

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function isCloseToInt(val: number, eps = 1e-9): boolean {
  return Math.abs(val - Math.round(val)) < eps;
}

export function formatBaseLatex(base: number, wrapAlways = false): string {
  if (Math.abs(base - 0.5) < 1e-9) {
    return '\\left(\\frac{1}{2}\\right)';
  }
  if (Math.abs(base - 0.25) < 1e-9) {
    return '\\left(\\frac{1}{4}\\right)';
  }
  if (Math.abs(base - 1 / 3) < 1e-4) {
    return '\\left(\\frac{1}{3}\\right)';
  }
  if (base < 0 || wrapAlways) {
    return `(${formatNumberClean(base)})`;
  }
  return formatNumberClean(base);
}

export function formatBasePlain(base: number): string {
  if (Math.abs(base - 0.5) < 1e-9) return '1/2';
  if (Math.abs(base - 0.25) < 1e-9) return '1/4';
  if (base < 0) return `(${formatNumberClean(base)})`;
  return formatNumberClean(base);
}

export function formatNumberClean(n: number): string {
  if (!Number.isFinite(n)) return 'Undefined';
  if (isCloseToInt(n)) return String(Math.round(n));
  return Number(n.toFixed(4)).toString();
}

export function formatFractionLatex(num: number, den: number): string {
  if (den === 0) return '\\text{Undefined}';
  if (num === 0) return '0';
  const sign = (num < 0) !== (den < 0) ? '-' : '';
  const absN = Math.abs(num);
  const absD = Math.abs(den);
  const d = gcd(absN, absD);
  const rn = absN / d;
  const rd = absD / d;
  if (rd === 1) return `${sign}${rn}`;
  return `${sign}\\frac{${rn}}{${rd}}`;
}

export function safeRealPower(base: number, exp: number): number | null {
  if (Math.abs(base) < 1e-12) {
    if (exp <= 0) return null;
    return 0;
  }
  if (base > 0) {
    const val = Math.pow(base, exp);
    return Number.isFinite(val) ? val : null;
  }
  // Negative base
  if (isCloseToInt(exp)) {
    const val = Math.pow(base, Math.round(exp));
    return Number.isFinite(val) ? val : null;
  }
  // Check if rational with odd denominator
  for (let den = 2; den <= 12; den++) {
    const num = exp * den;
    if (isCloseToInt(num)) {
      const rNum = Math.round(num);
      const d = gcd(rNum, den);
      const redNum = rNum / d;
      const redDen = den / d;
      if (redDen % 2 === 1) {
        const root = -Math.pow(Math.abs(base), 1 / redDen);
        const val = Math.pow(root, redNum);
        return Number.isFinite(val) ? val : null;
      }
      return null;
    }
  }
  return null;
}

/**
 * Formats an exact rational or integer value for base^exp whenever possible
 */
export function formatExactPowerValue(
  base: number,
  expNum: number,
  expDen = 1
): { exactLatex: string; numeric: number | null; isExactIntegerOrFraction: boolean } {
  const exp = expNum / expDen;
  const numeric = safeRealPower(base, exp);
  if (numeric === null) {
    return { exactLatex: '\\text{Undefined}', numeric: null, isExactIntegerOrFraction: false };
  }

  // Exact integer result
  if (isCloseToInt(numeric) && Math.abs(numeric) <= 1_000_000) {
    return {
      exactLatex: Math.round(numeric).toLocaleString('en-CA'),
      numeric: Math.round(numeric),
      isExactIntegerOrFraction: true,
    };
  }

  // Integer base with integer negative exponent -> 1 / b^|k|
  if (expDen === 1 && isCloseToInt(base) && isCloseToInt(expNum) && expNum < 0) {
    const absExp = Math.abs(Math.round(expNum));
    const denom = Math.pow(Math.round(base), absExp);
    if (Math.abs(denom) <= 1_000_000) {
      const sign = denom < 0 ? '-' : '';
      return {
        exactLatex: `${sign}\\frac{1}{${Math.abs(denom).toLocaleString('en-CA')}}`,
        numeric,
        isExactIntegerOrFraction: true,
      };
    }
  }

  // Base = 1/2 with integer exponent
  if (Math.abs(base - 0.5) < 1e-9 && expDen === 1 && isCloseToInt(expNum)) {
    const k = Math.round(expNum);
    if (k >= 0 && k <= 14) {
      const denom = Math.pow(2, k);
      return {
        exactLatex: denom === 1 ? '1' : `\\frac{1}{${denom.toLocaleString('en-CA')}}`,
        numeric,
        isExactIntegerOrFraction: true,
      };
    }
    if (k < 0 && Math.abs(k) <= 14) {
      const val = Math.pow(2, Math.abs(k));
      return {
        exactLatex: val.toLocaleString('en-CA'),
        numeric: val,
        isExactIntegerOrFraction: true,
      };
    }
  }

  // Fractional exponent where base is a perfect power or rational result
  if (expDen > 1) {
    const d = gcd(expNum, expDen);
    const p = Math.round(expNum / d);
    const q = Math.round(expDen / d);
    const rootVal = safeRealPower(base, 1 / q);

    if (rootVal !== null && isCloseToInt(rootVal)) {
      const rInt = Math.round(rootVal);
      if (p >= 0) {
        const res = Math.pow(rInt, p);
        return {
          exactLatex: res.toLocaleString('en-CA'),
          numeric: res,
          isExactIntegerOrFraction: true,
        };
      } else {
        const denom = Math.pow(rInt, Math.abs(p));
        const sign = denom < 0 ? '-' : '';
        return {
          exactLatex: `${sign}\\frac{1}{${Math.abs(denom).toLocaleString('en-CA')}}`,
          numeric,
          isExactIntegerOrFraction: true,
        };
      }
    }

    // Check if base = 1/2 and q-th root is irrational -> show exact radical
    const bLatex = formatBaseLatex(base);
    const absP = Math.abs(p);
    const radIdx = q === 2 ? '' : `[${q}]`;
    const inner = absP === 1 ? bLatex : `${bLatex}^{${absP}}`;
    const rad = `\\sqrt${radIdx}{${inner}}`;
    if (p < 0) {
      return {
        exactLatex: `\\frac{1}{${rad}}`,
        numeric,
        isExactIntegerOrFraction: false,
      };
    }
    return {
      exactLatex: rad,
      numeric,
      isExactIntegerOrFraction: false,
    };
  }

  // Fallback decimal
  return {
    exactLatex: formatNumberClean(numeric),
    numeric,
    isExactIntegerOrFraction: false,
  };
}

function buildFactorChain(baseLatex: string, count: number, maxInline = 6): string {
  if (count <= 0) return '1';
  if (count === 1) return baseLatex;
  if (count <= maxInline) {
    return Array.from({ length: count }, () => baseLatex).join(' \\times ');
  }
  return `\\underbrace{${baseLatex} \\times ${baseLatex} \\times \\dots \\times ${baseLatex}}_{${count}\\text{ factors}}`;
}

function buildPatternRows(base: number, lawId: ExponentLawId, currentExp: number, den = 1): PatternTableRow[] {
  const bLatex = formatBaseLatex(base);

  if (lawId === 'fractional-exponent') {
    const q = Math.max(2, Math.round(den));
    const exps: { p: number; q: number }[] = [];
    for (let k = 0; k <= q + 1; k++) {
      exps.push({ p: k, q });
    }
    if (currentExp < 0) {
      exps.unshift({ p: Math.round(currentExp * q), q });
    }

    const unitRoot = safeRealPower(base, 1 / q);
    const unitRootLabel =
      unitRoot !== null && isCloseToInt(unitRoot)
        ? String(Math.round(unitRoot))
        : q === 2
        ? `\\sqrt{${bLatex}}`
        : `\\sqrt[${q}]{${bLatex}}`;

    return exps.map(({ p, q: denom }) => {
      const xVal = p / denom;
      const redGcd = gcd(p, denom);
      const rp = p / redGcd;
      const rq = denom / redGcd;
      const xLabel = rq === 1 ? `${rp}` : `${rp}/${rq}`;
      const powerLatex = rq === 1 ? `${bLatex}^{${rp}}` : `${bLatex}^{\\frac{${rp}}{${rq}}}`;
      const { exactLatex, numeric } = formatExactPowerValue(base, p, denom);

      let expandedLatex = '1';
      if (p === 0) {
        expandedLatex = '1';
      } else if (p > 0) {
        expandedLatex = buildFactorChain(unitRootLabel, p, 4);
      } else {
        expandedLatex = `\\frac{1}{${buildFactorChain(unitRootLabel, Math.abs(p), 3)}}`;
      }

      return {
        x: xVal,
        xLabel,
        powerLatex,
        expandedLatex,
        exactValueLatex: exactLatex,
        numericValue: numeric,
        stepNote: p === 0 ? 'Starting value' : `× ${unitRoot !== null && isCloseToInt(unitRoot) ? Math.round(unitRoot) : `b^(1/${q})`}`,
        isCurrent: Math.abs(xVal - currentExp) < 1e-6,
      };
    });
  }

  // Integer exponent sequence around relevant zone
  let xs: number[];
  if (lawId === 'zero-exponent') {
    xs = [3, 2, 1, 0, -1, -2];
  } else if (lawId === 'negative-exponent') {
    const minX = Math.min(-3, Math.round(currentExp));
    const maxX = Math.max(2, Math.abs(Math.round(currentExp)));
    xs = [];
    for (let x = Math.min(maxX, 3); x >= Math.max(minX, -4); x--) {
      xs.push(x);
    }
  } else {
    const target = Math.round(currentExp);
    const start = Math.max(target, 3);
    const end = Math.min(target, 0);
    xs = [];
    for (let x = start; x >= end && xs.length < 6; x--) {
      xs.push(x);
    }
    if (!xs.includes(target)) {
      xs.push(target);
      xs.sort((a, b) => b - a);
    }
  }

  const basePlain = formatBasePlain(base);

  return xs.map((x, idx) => {
    const powerLatex = `${bLatex}^{${x}}`;
    const { exactLatex, numeric } = formatExactPowerValue(base, x, 1);

    let expandedLatex: string;
    if (x > 0) {
      expandedLatex = buildFactorChain(bLatex, x, 4);
    } else if (x === 0) {
      expandedLatex = base === 0 ? '\\text{Undefined}' : `${bLatex} \\div ${bLatex} = 1`;
    } else {
      expandedLatex = base === 0 ? '\\text{Undefined}' : `\\frac{1}{${buildFactorChain(bLatex, Math.abs(x), 4)}}`;
    }

    return {
      x,
      xLabel: String(x),
      powerLatex,
      expandedLatex,
      exactValueLatex: exactLatex,
      numericValue: numeric,
      stepNote: idx === 0 ? 'Start' : `÷ ${basePlain}`,
      isCurrent: Math.abs(x - currentExp) < 1e-6,
    };
  });
}

export function computeLawModel(lawId: ExponentLawId, params: LawParams): ComputedLawModel {
  const { base, m, n } = params;
  const bLatex = formatBaseLatex(base);
  const bPlain = formatBasePlain(base);

  // 1. POWER OF A POWER: (b^m)^n = b^(m * n)
  if (lawId === 'power-of-power') {
    const resultExp = m * n;
    const originalLatex = `\\left(${bLatex}^{${m}}\\right)^{${n}}`;
    const simplifiedPowerLatex = `${bLatex}^{${resultExp}}`;
    const { exactLatex, numeric, isExactIntegerOrFraction } = formatExactPowerValue(base, resultExp, 1);
    const isUndefined = numeric === null;

    let expandedLatex = '';
    let expandedNote = '';
    if (isUndefined) {
      expandedLatex = '\\text{Undefined (cannot divide by } 0\\text{)}';
      expandedNote = 'Zero cannot be raised to zero or a negative exponent.';
    } else if (n === 0) {
      expandedLatex = `\\left(${bLatex}^{${m}}\\right)^{0} = 1`;
      expandedNote = 'Any non-zero base raised to the exponent 0 equals 1.';
    } else if (m === 0) {
      expandedLatex = `\\left(1\\right)^{${n}} = 1`;
      expandedNote = 'The inner power equals 1, and 1 raised to any power stays 1.';
    } else if (m > 0 && n > 0) {
      const innerGroup = `(${buildFactorChain(bLatex, m, 4)})`;
      if (n <= 4 && m * n <= 12) {
        const grouped = Array.from({ length: n }, () => innerGroup).join(' \\times ');
        const flat = buildFactorChain(bLatex, resultExp, 12);
        expandedLatex = `${grouped} = ${flat}`;
      } else {
        expandedLatex = `\\underbrace{${innerGroup} \\times \\dots \\times ${innerGroup}}_{${n}\\text{ groups}} = \\underbrace{${bLatex} \\times \\dots \\times ${bLatex}}_{${resultExp}\\text{ factors}}`;
      }
      expandedNote = `${n} groups of ${m} factors of ${bPlain} gives ${m} × ${n} = ${resultExp} total factors.`;
    } else if (m > 0 && n < 0) {
      const absN = Math.abs(n);
      const innerGroup = `${bLatex}^{${m}}`;
      expandedLatex = `\\frac{1}{${buildFactorChain(innerGroup, absN, 4)}} = \\frac{1}{${bLatex}^{${Math.abs(resultExp)}}}`;
      expandedNote = `A negative outer exponent takes the reciprocal, then multiplies ${absN} copies of ${bPlain}^${m} in the denominator.`;
    } else if (m < 0 && n > 0) {
      const absM = Math.abs(m);
      const fracGroup = `\\left(\\frac{1}{${bLatex}^{${absM}}}\\right)`;
      expandedLatex = `${buildFactorChain(fracGroup, n, 4)} = \\frac{1}{${bLatex}^{${Math.abs(resultExp)}}}`;
      expandedNote = `${n} copies of the reciprocal 1/${bPlain}^${absM} multiply to 1/${bPlain}^${Math.abs(resultExp)}.`;
    } else {
      // Both negative: (b^-a)^-c = b^(ac)
      const absM = Math.abs(m);
      const absN = Math.abs(n);
      expandedLatex = `\\left(\\frac{1}{${bLatex}^{${absM}}}\\right)^{-${absN}} = \\left(${bLatex}^{${absM}}\\right)^{${absN}} = ${bLatex}^{${resultExp}}`;
      expandedNote = 'Taking the reciprocal twice returns the base to the numerator with a positive exponent.';
    }

    const innerVal = safeRealPower(base, m);
    const markers: GraphMarker[] = [];
    if (innerVal !== null) {
      markers.push({
        id: 'inner',
        x: m,
        y: innerVal,
        label: `Inner power (${m}, ${formatNumberClean(innerVal)})`,
        mathLabel: `${bLatex}^{${m}}`,
        role: 'input',
        description: `Inner power value before applying outer exponent ${n}.`,
      });
    }
    if (numeric !== null) {
      markers.push({
        id: 'result',
        x: resultExp,
        y: numeric,
        label: `Result (${resultExp}, ${formatNumberClean(numeric)})`,
        mathLabel: `${bLatex}^{${resultExp}}`,
        role: 'result',
        description: `Final value after multiplying exponents: ${m} × ${n} = ${resultExp}.`,
      });
    }

    const arcs: GraphArc[] = [
      {
        fromX: m,
        toX: resultExp,
        label: `× ${n} → ${resultExp}`,
        color: 'emerald',
      },
    ];

    const wrongSumExp = m + n;
    const wrongSumVal = safeRealPower(base, wrongSumExp);
    const wrongExact = formatExactPowerValue(base, wrongSumExp, 1);

    const liveMistakes: MistakeComparison[] = [
      {
        id: 'pop-add',
        title: 'Adding exponents instead of multiplying',
        lawId: 'power-of-power',
        wrongExpressionLatex: `\\left(${bLatex}^{${m}}\\right)^{${n}} = ${bLatex}^{${m} + ${n < 0 ? `(${n})` : n}} = ${bLatex}^{${wrongSumExp}}`,
        wrongResultLatex: wrongExact.exactLatex,
        correctExpressionLatex: `\\left(${bLatex}^{${m}}\\right)^{${n}} = ${bLatex}^{${m} \\times ${n < 0 ? `(${n})` : n}} = ${bLatex}^{${resultExp}}`,
        correctResultLatex: exactLatex,
        whyStudentsDoIt: 'Students confuse Power of a Power with the Product Law (b^m × b^n = b^(m+n)).',
        howToFixIt: `Ask: "How many groups of ${bPlain}^${m} are multiplied?" Repeated groups mean multiplication of exponents.`,
        mistakePoint:
          wrongSumVal !== null && wrongSumExp !== resultExp
            ? { x: wrongSumExp, y: wrongSumVal, label: `Trap: ${bPlain}^(${m}+${n}) = ${bPlain}^${wrongSumExp}` }
            : undefined,
      },
      {
        id: 'pop-multiply-base',
        title: 'Multiplying the base by the outer exponent',
        lawId: 'power-of-power',
        wrongExpressionLatex: `\\left(${bLatex}^{${m}}\\right)^{${n}} = (${formatNumberClean(base * n)})^{${m}}`,
        wrongResultLatex: formatExactPowerValue(base * n, m, 1).exactLatex,
        correctExpressionLatex: `\\left(${bLatex}^{${m}}\\right)^{${n}} = ${bLatex}^{${resultExp}}`,
        correctResultLatex: exactLatex,
        whyStudentsDoIt: 'Students distribute the outer exponent onto the base by multiplying rather than raising the power.',
        howToFixIt: 'The base stays unchanged when simplifying a single power raised to another exponent.',
      },
    ];

    const steps = [
      {
        title: 'Identify the inner and outer exponents',
        mathLatex: `\\text{Base } b = ${bLatex}, \\quad m = ${m}, \\quad n = ${n}`,
        explanation: 'In Power of a Power, the entire power expression is raised to a second exponent.',
      },
      {
        title: 'Multiply the exponents and keep the base',
        mathLatex: `\\left(${bLatex}^{${m}}\\right)^{${n}} = ${bLatex}^{${m} \\cdot (${n})} = ${bLatex}^{${resultExp}}`,
        explanation: 'The base does not change; only the exponents multiply together.',
      },
      {
        title: 'Evaluate the simplified power',
        mathLatex: `${bLatex}^{${resultExp}} = ${exactLatex}`,
        explanation: isExactIntegerOrFraction
          ? 'This gives the exact simplified value.'
          : `Rounded to three decimal places, this is approximately ${numeric !== null ? numeric.toFixed(3) : 'undefined'}.`,
      },
    ];

    const yValues = [1, innerVal ?? 1, numeric ?? 1, wrongSumVal ?? 1].filter((v) => Number.isFinite(v) && Math.abs(v) < 5000);
    const maxY = Math.max(8, ...yValues.map((v) => Math.abs(v))) * 1.18;
    const minY = base < 0 ? -maxY : -maxY * 0.12;
    const minX = Math.min(-2, m - 1, resultExp - 1);
    const maxX = Math.max(4, m + 1, resultExp + 1, wrongSumExp + 1);

    return {
      lawId,
      isUndefined,
      undefinedReason: isUndefined ? 'Zero cannot be raised to a non-positive exponent.' : undefined,
      originalLatex,
      expandedLatex,
      expandedNote,
      simplifiedPowerLatex,
      exactValueLatex: exactLatex,
      decimalApprox: !isExactIntegerOrFraction && numeric !== null ? `≈ ${numeric.toFixed(3)}` : null,
      resultExponent: resultExp,
      resultValue: numeric,
      steps,
      markers,
      arcs,
      patternRows: buildPatternRows(base, lawId, resultExp),
      liveMistakes,
      showAsymptote: base > 0,
      showComparisonCurves: false,
      suggestedYMax: Math.min(maxY, 1500),
      suggestedYMin: Math.max(minY, -1500),
      suggestedXMin: Math.max(minX, -8),
      suggestedXMax: Math.min(maxX, 10),
    };
  }

  // 2. ZERO EXPONENT: b^0 = 1 (b != 0)
  if (lawId === 'zero-exponent') {
    const isZeroBase = Math.abs(base) < 1e-12;
    const originalLatex = `${bLatex}^{0}`;
    const simplifiedPowerLatex = isZeroBase ? '\\text{Undefined}' : '1';
    const exactLatex = isZeroBase ? '\\text{Undefined}' : '1';
    const expandedLatex = isZeroBase
      ? '\\frac{0^{m}}{0^{m}} = \\frac{0}{0} \\; (\\text{Undefined})'
      : `\\frac{${bLatex}^{3}}{${bLatex}^{3}} = \\frac{${bLatex} \\times ${bLatex} \\times ${bLatex}}{${bLatex} \\times ${bLatex} \\times ${bLatex}} = 1`;
    const expandedNote = isZeroBase
      ? '0⁰ is indeterminate because division by 0 is undefined.'
      : `By the Quotient Law, ${bPlain}³ ÷ ${bPlain}³ = ${bPlain}³⁻³ = ${bPlain}⁰. Any non-zero number divided by itself equals 1.`;

    const markers: GraphMarker[] = [];
    if (!isZeroBase) {
      [2, 1].forEach((k) => {
        const val = safeRealPower(base, k);
        if (val !== null) {
          markers.push({
            id: `step-${k}`,
            x: k,
            y: val,
            label: `Step (${k}, ${formatNumberClean(val)})`,
            mathLabel: `${bLatex}^{${k}}`,
            role: 'step',
            description: `Divide by ${bPlain} as the exponent decreases by 1.`,
          });
        }
      });
      markers.push({
        id: 'result',
        x: 0,
        y: 1,
        label: `Zero Exponent (0, 1)`,
        mathLabel: `${bLatex}^{0} = 1`,
        role: 'result',
        description: 'Every exponential curve y = b^x (b > 0) crosses the y-axis at (0, 1).',
      });
    }

    const arcs: GraphArc[] = !isZeroBase
      ? [
          { fromX: 2, toX: 1, label: `÷ ${bPlain}`, color: 'amber' },
          { fromX: 1, toX: 0, label: `÷ ${bPlain} → 1`, color: 'emerald' },
        ]
      : [];

    const liveMistakes: MistakeComparison[] = [
      {
        id: 'zero-equals-zero',
        title: 'Thinking b⁰ equals 0',
        lawId: 'zero-exponent',
        wrongExpressionLatex: `${bLatex}^{0} = 0`,
        wrongResultLatex: '0',
        correctExpressionLatex: `${bLatex}^{0} = 1`,
        correctResultLatex: '1',
        whyStudentsDoIt: 'Students confuse exponents with multiplication (b × 0 = 0).',
        howToFixIt: `Follow the division pattern on the graph: ${bPlain}² ÷ ${bPlain} = ${bPlain}¹, and ${bPlain}¹ ÷ ${bPlain} = 1 (not 0).`,
        mistakePoint: !isZeroBase ? { x: 0, y: 0, label: `Trap: ${bPlain}⁰ = 0` } : undefined,
      },
      {
        id: 'zero-negative-brackets',
        title: 'Ignoring brackets in -b⁰ vs (-b)⁰',
        lawId: 'zero-exponent',
        wrongExpressionLatex: `-${Math.abs(base) === 0 ? 3 : formatNumberClean(Math.abs(base))}^{0} = 1`,
        wrongResultLatex: '1',
        correctExpressionLatex: `-${Math.abs(base) === 0 ? 3 : formatNumberClean(Math.abs(base))}^{0} = -\\left(${Math.abs(base) === 0 ? 3 : formatNumberClean(Math.abs(base))}^{0}\\right) = -1`,
        correctResultLatex: '-1',
        whyStudentsDoIt: 'Without brackets, students mistakenly attach the negative sign to the base.',
        howToFixIt: 'By BEDMAS, apply the exponent 0 first, then apply the negative sign: -(b⁰) = -1, whereas (-b)⁰ = 1.',
      },
    ];

    const steps = isZeroBase
      ? [
          {
            title: 'Check the base restriction',
            mathLatex: 'b^{0} = 1 \\quad \\text{only when } b \\neq 0',
            explanation: 'When b = 0, rewriting 0⁰ as 0¹ ÷ 0¹ requires dividing by zero, which is undefined.',
          },
        ]
      : [
          {
            title: 'Start with a positive power and divide repeatedly',
            mathLatex: `${bLatex}^{2} \\xrightarrow{\\div ${bLatex}} ${bLatex}^{1} \\xrightarrow{\\div ${bLatex}} ${bLatex}^{0}`,
            explanation: `Each time the exponent decreases by 1, the value is divided by ${bPlain}.`,
          },
          {
            title: 'Divide the base by itself',
            mathLatex: `${bLatex}^{0} = \\frac{${bLatex}^{1}}{${bLatex}^{1}} = 1`,
            explanation: `Any non-zero value divided by itself equals 1. Notice all curves pass through (0, 1).`,
          },
        ];

    const yAt2 = safeRealPower(base, 2) ?? 4;
    const maxY = Math.max(6, Math.abs(yAt2) * 1.25);

    return {
      lawId,
      isUndefined: isZeroBase,
      undefinedReason: isZeroBase ? '0⁰ is indeterminate in Grade 9 MTH1W (requires division by 0).' : undefined,
      originalLatex,
      expandedLatex,
      expandedNote,
      simplifiedPowerLatex,
      exactValueLatex: exactLatex,
      decimalApprox: null,
      resultExponent: 0,
      resultValue: isZeroBase ? null : 1,
      steps,
      markers,
      arcs,
      patternRows: buildPatternRows(base, lawId, 0),
      liveMistakes,
      showAsymptote: base > 0,
      showComparisonCurves: true,
      suggestedYMax: Math.min(maxY, 30),
      suggestedYMin: base < 0 ? -Math.min(maxY, 30) : -2,
      suggestedXMin: -3,
      suggestedXMax: 4,
    };
  }

  // 3. NEGATIVE EXPONENT: b^(-k) = 1 / b^k
  if (lawId === 'negative-exponent') {
    const absN = Math.max(1, Math.abs(Math.round(m)));
    const negExp = -absN;
    const isZeroBase = Math.abs(base) < 1e-12;
    const originalLatex = `${bLatex}^{-${absN}}`;
    const simplifiedPowerLatex = isZeroBase ? '\\text{Undefined}' : `\\frac{1}{${bLatex}^{${absN}}}`;
    const { exactLatex, numeric, isExactIntegerOrFraction } = formatExactPowerValue(base, negExp, 1);

    let expandedLatex = '';
    let expandedNote = '';
    if (isZeroBase) {
      expandedLatex = `\\frac{1}{0^{${absN}}} = \\frac{1}{0} \\; (\\text{Undefined})`;
      expandedNote = 'Division by zero is undefined, so 0 cannot have a negative exponent.';
    } else if (Math.abs(base - 0.5) < 1e-9) {
      expandedLatex = `\\frac{1}{${buildFactorChain('\\frac{1}{2}', absN, 4)}} = ${buildFactorChain('2', absN, 4)}`;
      expandedNote = 'The reciprocal of 1/2 is 2, so a negative exponent on a fraction flips the fraction!';
    } else {
      expandedLatex = `1 ${Array.from({ length: Math.min(absN, 4) }, () => `\\div ${bLatex}`).join(' ')}${absN > 4 ? ' \\div \\dots' : ''} = \\frac{1}{${buildFactorChain(bLatex, absN, 5)}}`;
      expandedNote = `Starting from ${bPlain}⁰ = 1, dividing by ${bPlain} ${absN} time${absN > 1 ? 's' : ''} gives the reciprocal 1/${bPlain}^${absN}.`;
    }

    const posVal = safeRealPower(base, absN);
    const markers: GraphMarker[] = [];
    if (!isZeroBase) {
      markers.push({
        id: 'zero',
        x: 0,
        y: 1,
        label: 'Zero anchor (0, 1)',
        mathLabel: `${bLatex}^{0} = 1`,
        role: 'reference',
        description: 'Starting point before dividing repeatedly by the base.',
      });
      if (posVal !== null) {
        markers.push({
          id: 'pos-mirror',
          x: absN,
          y: posVal,
          label: `Positive mirror (${absN}, ${formatNumberClean(posVal)})`,
          mathLabel: `${bLatex}^{${absN}}`,
          role: 'input',
          description: `Positive exponent partner. Its reciprocal gives the negative exponent value.`,
        });
      }
      if (numeric !== null) {
        markers.push({
          id: 'result',
          x: negExp,
          y: numeric,
          label: `Reciprocal (${negExp}, ${formatNumberClean(numeric)})`,
          mathLabel: `${bLatex}^{-${absN}}`,
          role: 'result',
          description: `Positive reciprocal value (when b > 0, the curve approaches 0 but stays above the x-axis).`,
        });
      }
    }

    const arcs: GraphArc[] = !isZeroBase
      ? [{ fromX: 0, toX: negExp, label: `÷ ${bPlain} (${absN}×)`, color: 'emerald' }]
      : [];

    const wrongNegValue = posVal !== null ? -posVal : null;
    const liveMistakes: MistakeComparison[] = [
      {
        id: 'neg-makes-negative',
        title: 'Making the answer negative instead of taking the reciprocal',
        lawId: 'negative-exponent',
        wrongExpressionLatex: `${bLatex}^{-${absN}} = -${bLatex}^{${absN}}`,
        wrongResultLatex: wrongNegValue !== null ? formatNumberClean(wrongNegValue) : 'Undefined',
        correctExpressionLatex: `${bLatex}^{-${absN}} = \\frac{1}{${bLatex}^{${absN}}}`,
        correctResultLatex: exactLatex,
        whyStudentsDoIt: 'Students read the minus sign in the exponent as a negative sign in front of the whole number.',
        howToFixIt: `A negative exponent means repeated division (reciprocal), NOT a negative answer. Notice the curve y = ${bPlain}^x stays above y = 0!`,
        mistakePoint:
          !isZeroBase && base > 0 && wrongNegValue !== null
            ? { x: negExp, y: wrongNegValue, label: `Trap: -${bPlain}^${absN} = ${formatNumberClean(wrongNegValue)}` }
            : undefined,
      },
      {
        id: 'neg-multiply',
        title: 'Multiplying the base by the negative exponent',
        lawId: 'negative-exponent',
        wrongExpressionLatex: `${bLatex}^{-${absN}} = ${bLatex} \\times (-${absN})`,
        wrongResultLatex: formatNumberClean(base * negExp),
        correctExpressionLatex: `${bLatex}^{-${absN}} = \\frac{1}{${bLatex}^{${absN}}}`,
        correctResultLatex: exactLatex,
        whyStudentsDoIt: 'Students revert to multiplication instead of exponential reciprocal scaling.',
        howToFixIt: 'Rewrite the negative exponent as 1 over the positive power first, then expand.',
      },
    ];

    const steps = isZeroBase
      ? [
          {
            title: 'Undefined division by zero',
            mathLatex: `0^{-${absN}} = \\frac{1}{0^{${absN}}} \\; (\\text{Undefined})`,
            explanation: 'Zero cannot appear in the denominator of a fraction.',
          },
        ]
      : [
          {
            title: 'Rewrite using the reciprocal rule',
            mathLatex: `${bLatex}^{-${absN}} = \\frac{1}{${bLatex}^{${absN}}}`,
            explanation: 'Move the power to the denominator and make the exponent positive.',
          },
          {
            title: 'Expand the positive power in the denominator',
            mathLatex: `\\frac{1}{${bLatex}^{${absN}}} = \\frac{1}{${buildFactorChain(bLatex, absN, 5)}}`,
            explanation: `Multiply ${absN} factor${absN > 1 ? 's' : ''} of ${bPlain} in the denominator.`,
          },
          {
            title: 'Write the exact simplified value',
            mathLatex: `${bLatex}^{-${absN}} = ${exactLatex}`,
            explanation:
              base > 0
                ? 'Notice the result is strictly positive! As the exponent gets more negative, the value approaches 0.'
                : 'With a negative base, the sign depends on whether the exponent is even or odd.',
          },
        ];

    const yMaxBase = Math.max(4, posVal !== null ? Math.abs(posVal) : 4, numeric !== null ? Math.abs(numeric) : 1);
    const showMistakeBelow = base > 0 && wrongNegValue !== null ? Math.max(-yMaxBase * 1.1, -20) : -yMaxBase * 1.1;

    return {
      lawId,
      isUndefined: isZeroBase,
      undefinedReason: isZeroBase ? 'Division by 0 is undefined.' : undefined,
      originalLatex,
      expandedLatex,
      expandedNote,
      simplifiedPowerLatex,
      exactValueLatex: exactLatex,
      decimalApprox:
        numeric !== null && !isCloseToInt(numeric) ? `≈ ${numeric.toFixed(4).replace(/0+$/, '').replace(/\.$/, '')}` : null,
      resultExponent: negExp,
      resultValue: numeric,
      steps,
      markers,
      arcs,
      patternRows: buildPatternRows(base, lawId, negExp),
      liveMistakes,
      showAsymptote: base > 0,
      showComparisonCurves: false,
      suggestedYMax: Math.min(yMaxBase * 1.2, 40),
      suggestedYMin: Math.max(showMistakeBelow, -25),
      suggestedXMin: Math.min(-4, negExp - 1),
      suggestedXMax: Math.max(4, absN + 1),
    };
  }

  // 3B. NEGATIVE BASES: BRACKETS VS. NO BRACKETS: (-b)^m vs -b^m
  if (lawId === 'negative-brackets') {
    const absBase = Math.abs(base) < 1e-12 ? 2 : Math.abs(base);
    const exp = Math.round(m);
    const posBLatex = formatBaseLatex(absBase);
    const negBLatex =
      Math.abs(absBase - 0.5) < 1e-9
        ? '\\left(-\\frac{1}{2}\\right)'
        : `(-${formatNumberClean(absBase)})`;
    const posBPlain = formatBasePlain(absBase);

    const withBracketsLatex = `${negBLatex}^{${exp}}`;
    const withoutBracketsLatex = `-${posBLatex}^{${exp}}`;

    const withEval = formatExactPowerValue(-absBase, exp, 1);
    const posEval = formatExactPowerValue(absBase, exp, 1);
    const withoutVal = posEval.numeric !== null ? -posEval.numeric : null;
    const withoutExactLatex =
      posEval.exactLatex === '\\text{Undefined}'
        ? '\\text{Undefined}'
        : `-${posEval.exactLatex}`;

    const isEvenExp = Math.abs(exp) % 2 === 0;
    const sameResult =
      withEval.numeric !== null &&
      withoutVal !== null &&
      Math.abs(withEval.numeric - withoutVal) < 1e-9;

    let withExpandedLatex = '';
    let withoutExpandedLatex = '';
    if (exp > 0) {
      withExpandedLatex = buildFactorChain(negBLatex, exp, 5);
      withoutExpandedLatex = `-1 \\times \\left(${buildFactorChain(posBLatex, exp, 5)}\\right)`;
    } else if (exp === 0) {
      withExpandedLatex = `\\frac{${negBLatex}^{2}}{${negBLatex}^{2}} = 1`;
      withoutExpandedLatex = `-1 \\times \\left(${posBLatex}^{0}\\right) = -1 \\times 1 = -1`;
    } else {
      const absExp = Math.abs(exp);
      withExpandedLatex = `\\frac{1}{${buildFactorChain(negBLatex, absExp, 4)}}`;
      withoutExpandedLatex = `-\\left(\\frac{1}{${buildFactorChain(posBLatex, absExp, 4)}}\\right)`;
    }

    const withSignSummary =
      exp === 0
        ? 'Entire negative base raised to 0 → Positive (+1)'
        : isEvenExp
        ? `${Math.abs(exp)} negative factors (even) → Positive (+)`
        : `${Math.abs(exp)} negative factors (odd) → Negative (−)`;

    const withoutSignSummary =
      'Exponent applies to positive base first, then 1 negative sign in front → Always Negative (−)';

    const markers: GraphMarker[] = [];
    if (withEval.numeric !== null) {
      markers.push({
        id: 'with-brackets',
        x: exp,
        y: withEval.numeric,
        label: `With brackets (${exp}, ${formatNumberClean(withEval.numeric)})`,
        mathLabel: withBracketsLatex,
        role: 'result',
        description: `With brackets: (−${posBPlain})^${exp} = ${formatNumberClean(withEval.numeric)}.`,
      });
    }
    if (withoutVal !== null) {
      markers.push({
        id: 'without-brackets',
        x: exp,
        y: withoutVal,
        label: `No brackets (${exp}, ${formatNumberClean(withoutVal)})`,
        mathLabel: withoutBracketsLatex,
        role: 'input',
        description: `Without brackets: −(${posBPlain}^${exp}) = ${formatNumberClean(withoutVal)}.`,
      });
    }

    const xs = [4, 3, 2, 1, 0, -1, -2];
    const patternRows: PatternTableRow[] = xs.map((xVal) => {
      const wEval = formatExactPowerValue(-absBase, xVal, 1);
      const pEval = formatExactPowerValue(absBase, xVal, 1);
      const woExact = `-${pEval.exactLatex}`;
      const even = Math.abs(xVal) % 2 === 0;
      return {
        x: xVal,
        xLabel: String(xVal),
        powerLatex: `${negBLatex}^{${xVal}}`,
        expandedLatex: `-${posBLatex}^{${xVal}}`,
        exactValueLatex: wEval.exactLatex,
        secondaryValueLatex: woExact,
        numericValue: wEval.numeric,
        stepNote: even ? 'Opposite signs' : 'Same value',
        isCurrent: xVal === exp,
      };
    });

    const liveMistakes: MistakeComparison[] = [
      {
        id: 'brk-drop-brackets',
        title: 'Treating -bⁿ as if it had brackets (-b)ⁿ',
        lawId: 'negative-brackets',
        wrongExpressionLatex: `-${posBLatex}^{${isEvenExp ? exp : 2}} = ${formatExactPowerValue(-absBase, isEvenExp ? exp : 2, 1).exactLatex}`,
        wrongResultLatex: formatExactPowerValue(-absBase, isEvenExp ? exp : 2, 1).exactLatex,
        correctExpressionLatex: `-${posBLatex}^{${isEvenExp ? exp : 2}} = -\\left(${posBLatex}^{${isEvenExp ? exp : 2}}\\right)`,
        correctResultLatex: `-${formatExactPowerValue(absBase, isEvenExp ? exp : 2, 1).exactLatex}`,
        whyStudentsDoIt: 'Students read −2² aloud as "negative two squared" instead of "the negative of two squared".',
        howToFixIt: 'By BEDMAS, exponents come BEFORE subtraction/negation. Only brackets force the negative sign to repeat.',
        mistakePoint:
          isEvenExp && withEval.numeric !== null
            ? {
                x: exp,
                y: withEval.numeric,
                label: `Trap: thinking -${posBPlain}^${exp} = +${formatNumberClean(Math.abs(withEval.numeric))}`,
              }
            : undefined,
      },
      {
        id: 'brk-even-neg',
        title: 'Forgetting that an even number of negative factors is positive',
        lawId: 'negative-brackets',
        wrongExpressionLatex: `${negBLatex}^{${isEvenExp ? exp : 2}} = -${formatExactPowerValue(absBase, isEvenExp ? exp : 2, 1).exactLatex}`,
        wrongResultLatex: `-${formatExactPowerValue(absBase, isEvenExp ? exp : 2, 1).exactLatex}`,
        correctExpressionLatex: `${negBLatex}^{${isEvenExp ? exp : 2}} = ${formatExactPowerValue(-absBase, isEvenExp ? exp : 2, 1).exactLatex}`,
        correctResultLatex: formatExactPowerValue(-absBase, isEvenExp ? exp : 2, 1).exactLatex,
        whyStudentsDoIt: 'Students see a minus sign inside the base and assume the answer must stay negative.',
        howToFixIt: 'Write the expanded factors: pairs of (−) × (−) multiply to (+), so any even exponent on (−b) gives a positive value.',
      },
    ];

    const steps = [
      {
        title: 'Identify what the exponent actually applies to (BEDMAS)',
        mathLatex: `${withBracketsLatex} \\text{ has base } ${negBLatex}, \\quad ${withoutBracketsLatex} = -1 \\times ${posBLatex}^{${exp}}`,
        explanation: 'An exponent only repeats whatever sits directly to its left—either the whole bracketed group or just the number.',
      },
      {
        title: 'Write both expressions in expanded form',
        mathLatex: `${withBracketsLatex} = ${withExpandedLatex} \\quad\\text{vs.}\\quad ${withoutBracketsLatex} = ${withoutExpandedLatex}`,
        explanation: isEvenExp
          ? `With an even exponent (${exp}), the bracketed expression has an even number of negative signs (+), while the unbracketed expression has only 1 negative sign in front (−).`
          : `With an odd exponent (${exp}), both end up negative—but for completely different reasons!`,
      },
      {
        title: 'Compare the evaluated results',
        mathLatex: `${withBracketsLatex} = ${withEval.exactLatex}, \\qquad ${withoutBracketsLatex} = ${withoutExactLatex}`,
        explanation: sameResult
          ? 'Because the exponent is odd, both expressions equal the same negative value.'
          : 'Because the exponent is even, the two expressions are exact opposites!',
      },
    ];

    const peakVal = Math.max(
      4,
      Math.abs(withEval.numeric ?? 4),
      Math.abs(safeRealPower(absBase, Math.min(3, Math.max(2, exp))) ?? 4)
    );
    const boundY = Math.min(peakVal * 1.3, 90);

    return {
      lawId: 'negative-brackets',
      isUndefined: false,
      originalLatex: `${withBracketsLatex} \\;\\text{ vs. }\\; ${withoutBracketsLatex}`,
      expandedLatex: `${withExpandedLatex} \\;\\text{ vs. }\\; ${withoutExpandedLatex}`,
      expandedNote: sameResult
        ? `Odd exponent (${exp}): both equal ${formatNumberClean(withoutVal ?? 0)}, but notice the bracketed version multiplies ${Math.abs(exp)} negative factors while the unbracketed version applies one negative sign after.`
        : `Even exponent (${exp}): brackets include the negative sign so ${withBracketsLatex} = ${formatNumberClean(withEval.numeric ?? 0)}, while ${withoutBracketsLatex} = ${formatNumberClean(withoutVal ?? 0)}.`,
      simplifiedPowerLatex: withBracketsLatex,
      exactValueLatex: withEval.exactLatex,
      decimalApprox: null,
      resultExponent: exp,
      resultValue: withEval.numeric,
      steps,
      markers,
      arcs: [],
      patternRows,
      liveMistakes,
      showAsymptote: true,
      showComparisonCurves: false,
      bracketComparison: {
        absBase,
        exp,
        withBracketsLatex,
        withoutBracketsLatex,
        withExpandedLatex,
        withoutExpandedLatex,
        withExactLatex: withEval.exactLatex,
        withoutExactLatex,
        withValue: withEval.numeric,
        withoutValue: withoutVal,
        isEvenExp,
        sameResult,
        withSignSummary,
        withoutSignSummary,
      },
      suggestedYMax: boundY,
      suggestedYMin: -boundY,
      suggestedXMin: -2.5,
      suggestedXMax: 4.5,
    };
  }

  // 4. FRACTIONAL EXPONENTS: b^(p/q) = (q-th root of b)^p
  if (lawId === 'fractional-exponent') {
    const p = Math.round(m);
    const q = Math.max(2, Math.round(n));
    const d = gcd(p, q);
    const rp = p / d;
    const rq = q / d;
    const expVal = p / q;

    const originalLatex = `${bLatex}^{\\frac{${p}}{${q}}}`;
    const { exactLatex, numeric, isExactIntegerOrFraction } = formatExactPowerValue(base, p, q);
    const isUndefined = numeric === null;

    const rootIndexLatex = q === 2 ? '' : `[${q}]`;
    const radicalLatex = `\\sqrt${rootIndexLatex}{${bLatex}}`;
    const unitRoot = safeRealPower(base, 1 / q);
    const unitRootNice =
      unitRoot !== null && isCloseToInt(unitRoot) ? String(Math.round(unitRoot)) : radicalLatex;

    let simplifiedPowerLatex = '';
    if (isUndefined) {
      simplifiedPowerLatex = '\\text{Not a real number}';
    } else if (p === 0) {
      simplifiedPowerLatex = '1';
    } else if (p === 1) {
      simplifiedPowerLatex = radicalLatex;
    } else if (p > 0) {
      simplifiedPowerLatex = `\\left(${radicalLatex}\\right)^{${p}}`;
    } else {
      simplifiedPowerLatex = `\\frac{1}{\\left(${radicalLatex}\\right)^{${Math.abs(p)}}}`;
    }

    let expandedLatex = '';
    let expandedNote = '';
    if (isUndefined) {
      expandedLatex =
        base < 0 && rq % 2 === 0
          ? `\\sqrt${rootIndexLatex}{${bLatex}} \\text{ has no real value}`
          : '\\text{Undefined}';
      expandedNote =
        base < 0
          ? `You cannot take an even root (denominator ${q}) of a negative base in the real numbers.`
          : 'Zero cannot be raised to a zero or negative fractional exponent.';
    } else if (p === 0) {
      expandedLatex = `${bLatex}^{0} = 1`;
      expandedNote = 'A numerator of 0 makes the exponent 0, so the value is 1.';
    } else if (p > 0) {
      const rootChain = buildFactorChain(radicalLatex, p, 4);
      const evalChain =
        unitRoot !== null && isCloseToInt(unitRoot) && p > 1
          ? ` = ${buildFactorChain(unitRootNice, p, 5)}`
          : unitRoot !== null && isCloseToInt(unitRoot) && p === 1
          ? ` = ${unitRootNice}`
          : '';
      expandedLatex = `${rootChain}${evalChain}`;
      expandedNote = `The denominator ${q} splits the multiplicative jump from 1 to ${bPlain} into ${q} equal factors of ${unitRoot !== null && isCloseToInt(unitRoot) ? Math.round(unitRoot) : `${q}th root of ${bPlain}`}. Then we multiply ${p} of those factors.`;
    } else {
      const absP = Math.abs(p);
      const rootChain = buildFactorChain(radicalLatex, absP, 4);
      const evalChain =
        unitRoot !== null && isCloseToInt(unitRoot)
          ? ` = \\frac{1}{${buildFactorChain(unitRootNice, absP, 4)}}`
          : '';
      expandedLatex = `\\frac{1}{${rootChain}}${evalChain}`;
      expandedNote = `The negative numerator takes the reciprocal, denominator ${q} takes the ${q === 2 ? 'square' : q === 3 ? 'cube' : `${q}th`} root, and ${absP} counts how many root factors multiply.`;
    }

    const markers: GraphMarker[] = [];
    if (!isUndefined && base > 0) {
      markers.push({
        id: 'zero',
        x: 0,
        y: 1,
        label: '(0, 1)',
        mathLabel: `${bLatex}^{0} = 1`,
        role: 'reference',
        description: 'Starting anchor at exponent 0.',
      });
      markers.push({
        id: 'one',
        x: 1,
        y: base,
        label: `(1, ${formatNumberClean(base)})`,
        mathLabel: `${bLatex}^{1} = ${bLatex}`,
        role: 'reference',
        description: `Full jump to base ${bPlain} at exponent 1.`,
      });
      if (unitRoot !== null && q > 1 && Math.abs(expVal - 1 / q) > 1e-6) {
        markers.push({
          id: 'unit-root',
          x: 1 / q,
          y: unitRoot,
          label: `Unit root (1/${q}, ${formatNumberClean(unitRoot)})`,
          mathLabel: `${bLatex}^{1/${q}}`,
          role: 'step',
          description: `One ${q}th of the exponent interval multiplies y by ${formatNumberClean(unitRoot)}.`,
        });
      }
      if (numeric !== null) {
        markers.push({
          id: 'result',
          x: expVal,
          y: numeric,
          label: `Target (${p}/${q}, ${formatNumberClean(numeric)})`,
          mathLabel: `${bLatex}^{${p}/${q}}`,
          role: 'result',
          description: `Exact point on the continuous exponential curve at x = ${p}/${q}.`,
        });
      }
    }

    const arcs: GraphArc[] =
      !isUndefined && base > 0
        ? [
            {
              fromX: 0,
              toX: expVal,
              label: `${p} step${Math.abs(p) === 1 ? '' : 's'} of 1/${q}`,
              color: 'emerald',
            },
          ]
        : [];

    const wrongDivVal = (base * p) / q;
    const swappedVal = p > 0 ? safeRealPower(base, q / p) : null;
    const liveMistakes: MistakeComparison[] = [
      {
        id: 'frac-multiply',
        title: 'Multiplying the base by the fraction instead of taking a root',
        lawId: 'fractional-exponent',
        wrongExpressionLatex: `${bLatex}^{\\frac{${p}}{${q}}} = ${bLatex} \\times \\frac{${p}}{${q}}`,
        wrongResultLatex: formatNumberClean(wrongDivVal),
        correctExpressionLatex: `${bLatex}^{\\frac{${p}}{${q}}} = ${simplifiedPowerLatex}`,
        correctResultLatex: exactLatex,
        whyStudentsDoIt: 'Students treat a fractional exponent like a coefficient multiplying the base.',
        howToFixIt: `Fractional exponents represent roots! For example, ${bPlain}^(1/${q}) asks: "What number multiplied by itself ${q} times gives ${bPlain}?"`,
        mistakePoint:
          !isUndefined && base > 0 && Math.abs(wrongDivVal - (numeric ?? 0)) > 0.05
            ? { x: expVal, y: wrongDivVal, label: `Trap: ${bPlain} × (${p}/${q}) = ${formatNumberClean(wrongDivVal)}` }
            : undefined,
      },
      {
        id: 'frac-swap',
        title: 'Swapping the root index (denominator) and exponent (numerator)',
        lawId: 'fractional-exponent',
        wrongExpressionLatex:
          p > 1
            ? `${bLatex}^{\\frac{${p}}{${q}}} = \\left(\\sqrt[${p}]{${bLatex}}\\right)^{${q}}`
            : `${bLatex}^{\\frac{1}{${q}}} = \\frac{${bLatex}}{${q}}`,
        wrongResultLatex:
          p > 1 && swappedVal !== null
            ? formatNumberClean(swappedVal)
            : formatNumberClean(base / q),
        correctExpressionLatex: `${bLatex}^{\\frac{${p}}{${q}}} = ${simplifiedPowerLatex}`,
        correctResultLatex: exactLatex,
        whyStudentsDoIt: 'It is easy to forget whether the numerator or denominator becomes the root index.',
        howToFixIt: 'Remember "Flower Power / Tree Roots": the roots go in the ground (denominator), and the power stays up top (numerator).',
      },
    ];

    const steps = isUndefined
      ? [
          {
            title: 'Check the domain for real numbers',
            mathLatex: `${bLatex}^{\\frac{${p}}{${q}}} \\notin \\mathbb{R}`,
            explanation:
              base < 0
                ? 'An even root of a negative number is not a real number because no real number multiplied by itself an even number of times is negative.'
                : 'Zero cannot be raised to zero or a negative power.',
          },
        ]
      : [
          {
            title: 'Separate the root (denominator) and power (numerator)',
            mathLatex: `${bLatex}^{\\frac{${p}}{${q}}} = ${simplifiedPowerLatex}`,
            explanation: `The denominator ${q} gives the ${q === 2 ? 'square root' : q === 3 ? 'cube root' : `${q}th root`}, and the numerator ${p} is the exponent.`,
          },
          {
            title: 'Evaluate the root first to keep numbers manageable',
            mathLatex:
              unitRoot !== null && isCloseToInt(unitRoot)
                ? `${radicalLatex} = ${Math.round(unitRoot)}`
                : `${radicalLatex} \\approx ${unitRoot !== null ? unitRoot.toFixed(3) : ''}`,
            explanation: `Because (${unitRoot !== null ? formatNumberClean(unitRoot) : '?'})^${q} = ${bPlain}, each 1/${q} step along the x-axis multiplies y by ${unitRoot !== null ? formatNumberClean(unitRoot) : '?'}.`,
          },
          {
            title: 'Apply the numerator exponent',
            mathLatex: `${originalLatex} = ${exactLatex}${!isExactIntegerOrFraction && numeric !== null ? ` \\approx ${numeric.toFixed(3)}` : ''}`,
            explanation: `This point (${p}/${q}, ${numeric !== null ? formatNumberClean(numeric) : ''}) lies smoothly on the curve y = ${bPlain}^x.`,
          },
        ];

    const yVals = [1, base, numeric ?? 1, wrongDivVal].filter((v) => Number.isFinite(v) && Math.abs(v) < 1000);
    const maxY = Math.max(6, ...yVals.map((v) => Math.abs(v))) * 1.2;

    return {
      lawId,
      isUndefined,
      undefinedReason: isUndefined ? expandedNote : undefined,
      originalLatex,
      expandedLatex,
      expandedNote,
      simplifiedPowerLatex,
      exactValueLatex: exactLatex,
      decimalApprox: !isExactIntegerOrFraction && numeric !== null ? `≈ ${numeric.toFixed(3)}` : null,
      resultExponent: expVal,
      resultValue: numeric,
      steps,
      markers,
      arcs,
      patternRows: buildPatternRows(base, lawId, expVal, q),
      liveMistakes,
      showAsymptote: base > 0,
      showComparisonCurves: false,
      suggestedYMax: Math.min(maxY, 120),
      suggestedYMin: base < 0 ? -Math.min(maxY, 50) : -Math.max(1.5, maxY * 0.1),
      suggestedXMin: Math.min(-1, expVal - 0.5),
      suggestedXMax: Math.max(2.2, expVal + 0.6),
    };
  }

  // 5. PRODUCT LAW: b^m * b^n = b^(m + n)
  if (lawId === 'product-law') {
    const resultExp = m + n;
    const originalLatex = `${bLatex}^{${m}} \\times ${bLatex}^{${n}}`;
    const simplifiedPowerLatex = `${bLatex}^{${resultExp}}`;
    const { exactLatex, numeric, isExactIntegerOrFraction } = formatExactPowerValue(base, resultExp, 1);
    const isUndefined = numeric === null || safeRealPower(base, m) === null || safeRealPower(base, n) === null;

    let expandedLatex = '';
    let expandedNote = '';
    if (isUndefined) {
      expandedLatex = '\\text{Undefined (cannot divide by } 0\\text{)}';
      expandedNote = 'Zero cannot be raised to zero or a negative exponent.';
    } else if (m >= 0 && n >= 0) {
      const left = m === 0 ? '1' : `(${buildFactorChain(bLatex, m, 5)})`;
      const right = n === 0 ? '1' : `(${buildFactorChain(bLatex, n, 5)})`;
      expandedLatex = `${left} \\times ${right} = ${buildFactorChain(bLatex, resultExp, 10)}`;
      expandedNote = `Combining ${m} factor${m === 1 ? '' : 's'} with ${n} more factor${n === 1 ? '' : 's'} gives ${m} + ${n} = ${resultExp} total factors of ${bPlain}.`;
    } else {
      const leftPart = m >= 0 ? buildFactorChain(bLatex, m, 4) : `\\frac{1}{${buildFactorChain(bLatex, Math.abs(m), 4)}}`;
      const rightPart = n >= 0 ? buildFactorChain(bLatex, n, 4) : `\\frac{1}{${buildFactorChain(bLatex, Math.abs(n), 4)}}`;
      expandedLatex = `${leftPart} \\times ${rightPart} = ${bLatex}^{${resultExp}}`;
      expandedNote = `Multiplying powers with the same base adds the exponents: ${m} + (${n}) = ${resultExp}.`;
    }

    const valM = safeRealPower(base, m);
    const valN = safeRealPower(base, n);
    const markers: GraphMarker[] = [];
    if (valM !== null) {
      markers.push({
        id: 'm',
        x: m,
        y: valM,
        label: `First factor (${m}, ${formatNumberClean(valM)})`,
        mathLabel: `${bLatex}^{${m}}`,
        role: 'input',
        description: `First power value: ${bPlain}^${m}.`,
      });
    }
    if (valN !== null && n !== m) {
      markers.push({
        id: 'n',
        x: n,
        y: valN,
        label: `Second factor (${n}, ${formatNumberClean(valN)})`,
        mathLabel: `${bLatex}^{${n}}`,
        role: 'step',
        description: `Second power value: ${bPlain}^${n}.`,
      });
    }
    if (numeric !== null) {
      markers.push({
        id: 'result',
        x: resultExp,
        y: numeric,
        label: `Product (${resultExp}, ${formatNumberClean(numeric)})`,
        mathLabel: `${bLatex}^{${resultExp}}`,
        role: 'result',
        description: `Multiplying y-values adds x-values: ${m} + ${n} = ${resultExp}.`,
      });
    }

    const arcs: GraphArc[] = [
      { fromX: m, toX: resultExp, label: `+ ${n} → ${resultExp}`, color: 'emerald' },
    ];

    const wrongMultExp = m * n;
    const wrongMultVal = safeRealPower(base, wrongMultExp);
    const liveMistakes: MistakeComparison[] = [
      {
        id: 'prod-mult-bases',
        title: 'Multiplying the bases together',
        lawId: 'product-law',
        wrongExpressionLatex: `${bLatex}^{${m}} \\times ${bLatex}^{${n}} = (${formatNumberClean(base * base)})^{${resultExp}}`,
        wrongResultLatex: formatExactPowerValue(base * base, resultExp, 1).exactLatex,
        correctExpressionLatex: `${bLatex}^{${m}} \\times ${bLatex}^{${n}} = ${bLatex}^{${resultExp}}`,
        correctResultLatex: exactLatex,
        whyStudentsDoIt: 'Seeing the multiplication symbol makes students want to multiply the base numbers too.',
        howToFixIt: `Keep the base ${bPlain} the same! Expanding shows every factor is still ${bPlain}, never ${formatNumberClean(base * base)}.`,
      },
      {
        id: 'prod-mult-exps',
        title: 'Multiplying the exponents instead of adding',
        lawId: 'product-law',
        wrongExpressionLatex: `${bLatex}^{${m}} \\times ${bLatex}^{${n}} = ${bLatex}^{${m} \\times ${n < 0 ? `(${n})` : n}} = ${bLatex}^{${wrongMultExp}}`,
        wrongResultLatex: formatExactPowerValue(base, wrongMultExp, 1).exactLatex,
        correctExpressionLatex: `${bLatex}^{${m}} \\times ${bLatex}^{${n}} = ${bLatex}^{${resultExp}}`,
        correctResultLatex: exactLatex,
        whyStudentsDoIt: 'Students confuse Product Law with Power of a Power.',
        howToFixIt: 'Count total factors in expanded form: joining two chains of factors adds their lengths.',
        mistakePoint:
          wrongMultVal !== null && wrongMultExp !== resultExp
            ? { x: wrongMultExp, y: wrongMultVal, label: `Trap: ${bPlain}^(${m}×${n}) = ${bPlain}^${wrongMultExp}` }
            : undefined,
      },
    ];

    const steps = [
      {
        title: 'Confirm the bases are identical',
        mathLatex: `${bLatex}^{${m}} \\times ${bLatex}^{${n}} \\quad (\\text{common base } ${bLatex})`,
        explanation: 'The Product Law applies only when both powers share the same base.',
      },
      {
        title: 'Keep the base and add the exponents',
        mathLatex: `${bLatex}^{${m} + ${n < 0 ? `(${n})` : n}} = ${bLatex}^{${resultExp}}`,
        explanation: 'Multiplying two outputs on y = b^x shifts the exponent by adding m + n.',
      },
      {
        title: 'Evaluate the result',
        mathLatex: `${bLatex}^{${resultExp}} = ${exactLatex}`,
        explanation: 'Check that multiplying the two individual values produces the exact same answer.',
      },
    ];

    const yVals = [1, valM ?? 1, valN ?? 1, numeric ?? 1].filter((v) => Number.isFinite(v) && Math.abs(v) < 2500);
    const maxY = Math.max(8, ...yVals.map((v) => Math.abs(v))) * 1.2;

    return {
      lawId,
      isUndefined,
      originalLatex,
      expandedLatex,
      expandedNote,
      simplifiedPowerLatex,
      exactValueLatex: exactLatex,
      decimalApprox: !isExactIntegerOrFraction && numeric !== null ? `≈ ${numeric.toFixed(3)}` : null,
      resultExponent: resultExp,
      resultValue: numeric,
      steps,
      markers,
      arcs,
      patternRows: buildPatternRows(base, lawId, resultExp),
      liveMistakes,
      showAsymptote: base > 0,
      showComparisonCurves: false,
      suggestedYMax: Math.min(maxY, 1500),
      suggestedYMin: base < 0 ? -Math.min(maxY, 1500) : -maxY * 0.12,
      suggestedXMin: Math.min(-2, m - 1, n - 1, resultExp - 1),
      suggestedXMax: Math.max(5, m + 1, n + 1, resultExp + 1),
    };
  }

  // 6. QUOTIENT LAW: b^m / b^n = b^(m - n)
  const resultExp = m - n;
  const isZeroBase = Math.abs(base) < 1e-12;
  const originalLatex = `\\frac{${bLatex}^{${m}}}{${bLatex}^{${n}}}`;
  const simplifiedPowerLatex = isZeroBase ? '\\text{Undefined}' : `${bLatex}^{${resultExp}}`;
  const { exactLatex, numeric, isExactIntegerOrFraction } = formatExactPowerValue(base, resultExp, 1);
  const isUndefined = isZeroBase || numeric === null;

  let expandedLatex = '';
  let expandedNote = '';
  if (isUndefined) {
    expandedLatex = '\\text{Undefined (cannot divide by } 0\\text{)}';
    expandedNote = 'The base cannot be 0 because dividing by 0 is undefined.';
  } else if (m >= 0 && n >= 0 && m <= 6 && n <= 6) {
    const cancelCount = Math.min(m, n);
    const numParts: string[] = [];
    const denParts: string[] = [];
    for (let i = 0; i < m; i++) {
      numParts.push(i < cancelCount ? `\\cancel{${bLatex}}` : bLatex);
    }
    for (let i = 0; i < n; i++) {
      denParts.push(i < cancelCount ? `\\cancel{${bLatex}}` : bLatex);
    }
    const numStr = numParts.length > 0 ? numParts.join(' \\times ') : '1';
    const denStr = denParts.length > 0 ? denParts.join(' \\times ') : '1';
    const rem =
      resultExp > 0
        ? buildFactorChain(bLatex, resultExp, 6)
        : resultExp === 0
        ? '1'
        : `\\frac{1}{${buildFactorChain(bLatex, Math.abs(resultExp), 6)}}`;
    expandedLatex = `\\frac{${numStr}}{${denStr}} = ${rem}`;
    expandedNote =
      resultExp > 0
        ? `${cancelCount} matching factor${cancelCount === 1 ? '' : 's'} cancel out, leaving ${resultExp} factor${resultExp === 1 ? '' : 's'} of ${bPlain} in the numerator.`
        : resultExp === 0
        ? `All ${cancelCount} factors cancel out, leaving 1 — proving the Zero Exponent Law!`
        : `${cancelCount} matching factor${cancelCount === 1 ? '' : 's'} cancel out, leaving ${Math.abs(resultExp)} factor${Math.abs(resultExp) === 1 ? '' : 's'} in the denominator — bridging directly to Negative Exponents!`;
  } else {
    expandedLatex = `${bLatex}^{${m}} \\div ${bLatex}^{${n}} = ${bLatex}^{${m} - (${n})} = ${bLatex}^{${resultExp}}`;
    expandedNote = `Subtracting the denominator exponent from the numerator exponent gives ${m} - (${n}) = ${resultExp}.`;
  }

  const valM = safeRealPower(base, m);
  const valN = safeRealPower(base, n);
  const markers: GraphMarker[] = [];
  if (!isUndefined) {
    if (valM !== null) {
      markers.push({
        id: 'm',
        x: m,
        y: valM,
        label: `Numerator (${m}, ${formatNumberClean(valM)})`,
        mathLabel: `${bLatex}^{${m}}`,
        role: 'input',
        description: `Starting power in the numerator: ${bPlain}^${m}.`,
      });
    }
    if (numeric !== null) {
      markers.push({
        id: 'result',
        x: resultExp,
        y: numeric,
        label: `Quotient (${resultExp}, ${formatNumberClean(numeric)})`,
        mathLabel: `${bLatex}^{${resultExp}}`,
        role: 'result',
        description: `Dividing by ${bPlain}^${n} shifts the exponent left by ${n} to x = ${resultExp}.`,
      });
    }
  }

  const arcs: GraphArc[] = !isUndefined
    ? [{ fromX: m, toX: resultExp, label: `− ${n} → ${resultExp}`, color: 'emerald' }]
    : [];

  const wrongDivExp = n !== 0 ? m / n : null;
  const wrongDivVal = wrongDivExp !== null ? safeRealPower(base, wrongDivExp) : null;
  const liveMistakes: MistakeComparison[] = [
    {
      id: 'quot-div-exps',
      title: 'Dividing exponents instead of subtracting',
      lawId: 'quotient-law',
      wrongExpressionLatex: `\\frac{${bLatex}^{${m}}}{${bLatex}^{${n}}} = ${bLatex}^{${m} \\div ${n}}`,
      wrongResultLatex: wrongDivVal !== null ? formatNumberClean(wrongDivVal) : '\\text{Undefined}',
      correctExpressionLatex: `\\frac{${bLatex}^{${m}}}{${bLatex}^{${n}}} = ${bLatex}^{${m} - ${n < 0 ? `(${n})` : n}} = ${bLatex}^{${resultExp}}`,
      correctResultLatex: exactLatex,
      whyStudentsDoIt: 'Because the expression is a fraction (division), students divide the exponents too.',
      howToFixIt: 'Cancelling common factors removes factors by subtraction, not division.',
      mistakePoint:
        wrongDivVal !== null && wrongDivExp !== null && Math.abs(wrongDivExp - resultExp) > 0.05
          ? { x: wrongDivExp, y: wrongDivVal, label: `Trap: ${bPlain}^(${m}÷${n})` }
          : undefined,
    },
    {
      id: 'quot-cancel-base',
      title: 'Dividing the bases to get 1',
      lawId: 'quotient-law',
      wrongExpressionLatex: `\\frac{${bLatex}^{${m}}}{${bLatex}^{${n}}} = 1^{${resultExp}} = 1`,
      wrongResultLatex: '1',
      correctExpressionLatex: `\\frac{${bLatex}^{${m}}}{${bLatex}^{${n}}} = ${bLatex}^{${resultExp}}`,
      correctResultLatex: exactLatex,
      whyStudentsDoIt: 'Students cancel the base b with b before accounting for how many factors are in each power.',
      howToFixIt: `Only matching pairs of factors cancel; the remaining factors still have base ${bPlain}.`,
    },
  ];

  const steps = [
    {
      title: 'Verify common non-zero base',
      mathLatex: `\\frac{${bLatex}^{${m}}}{${bLatex}^{${n}}} \\quad (b = ${bLatex} \\neq 0)`,
      explanation: 'Both numerator and denominator share the same base.',
    },
    {
      title: 'Subtract the denominator exponent from the numerator exponent',
      mathLatex: `${bLatex}^{${m} - ${n < 0 ? `(${n})` : n}} = ${bLatex}^{${resultExp}}`,
      explanation: 'Notice how subtracting a negative exponent adds, and subtracting a larger exponent yields a negative exponent.',
    },
    {
      title: 'Evaluate the exact simplified value',
      mathLatex: `${bLatex}^{${resultExp}} = ${exactLatex}`,
      explanation: resultExp < 0 ? 'Write negative exponents with positive exponents in the denominator.' : 'Evaluate the remaining power.',
    },
  ];

  const yVals = [1, valM ?? 1, valN ?? 1, numeric ?? 1].filter((v) => Number.isFinite(v) && Math.abs(v) < 2000);
  const maxY = Math.max(8, ...yVals.map((v) => Math.abs(v))) * 1.2;

  return {
    lawId: 'quotient-law',
    isUndefined,
    undefinedReason: isUndefined ? 'Division by zero is undefined.' : undefined,
    originalLatex,
    expandedLatex,
    expandedNote,
    simplifiedPowerLatex,
    exactValueLatex: exactLatex,
    decimalApprox: !isExactIntegerOrFraction && numeric !== null ? `≈ ${numeric.toFixed(3)}` : null,
    resultExponent: resultExp,
    resultValue: numeric,
    steps,
    markers,
    arcs,
    patternRows: buildPatternRows(base, 'quotient-law', resultExp),
    liveMistakes,
    showAsymptote: base > 0,
    showComparisonCurves: false,
    suggestedYMax: Math.min(maxY, 1200),
    suggestedYMin: base < 0 ? -Math.min(maxY, 1200) : -maxY * 0.12,
    suggestedXMin: Math.min(-3, resultExp - 1, m - 1, n - 1),
    suggestedXMax: Math.max(5, resultExp + 1, m + 1, n + 1),
  };
}
