export type ExponentLawId =
  | 'power-of-power'
  | 'zero-exponent'
  | 'negative-exponent'
  | 'negative-brackets'
  | 'fractional-exponent'
  | 'product-law'
  | 'quotient-law';

export type ActiveSection = 'explorer' | 'summary' | 'mistakes' | 'practice';

export interface LawParams {
  base: number;
  m: number; // Primary exponent (or numerator p for fractional)
  n: number; // Secondary exponent (or denominator q for fractional)
}

export interface GraphMarker {
  id: string;
  x: number;
  y: number;
  label: string;
  mathLabel: string;
  role: 'input' | 'result' | 'reference' | 'mistake' | 'step';
  description: string;
}

export interface GraphArc {
  fromX: number;
  toX: number;
  label: string;
  color: 'sky' | 'emerald' | 'amber' | 'crimson';
}

export interface PatternTableRow {
  x: number;
  xLabel: string;
  powerLatex: string;
  expandedLatex: string;
  exactValueLatex: string;
  secondaryValueLatex?: string;
  numericValue: number | null;
  stepNote: string;
  isCurrent: boolean;
}

export interface BracketComparisonData {
  absBase: number;
  exp: number;
  withBracketsLatex: string;
  withoutBracketsLatex: string;
  withExpandedLatex: string;
  withoutExpandedLatex: string;
  withExactLatex: string;
  withoutExactLatex: string;
  withValue: number | null;
  withoutValue: number | null;
  isEvenExp: boolean;
  sameResult: boolean;
  withSignSummary: string;
  withoutSignSummary: string;
}

export interface MistakeComparison {
  id: string;
  title: string;
  lawId: ExponentLawId;
  wrongExpressionLatex: string;
  wrongResultLatex: string;
  correctExpressionLatex: string;
  correctResultLatex: string;
  whyStudentsDoIt: string;
  howToFixIt: string;
  mistakePoint?: { x: number; y: number; label: string };
}

export interface ComputedLawModel {
  lawId: ExponentLawId;
  isUndefined: boolean;
  undefinedReason?: string;
  originalLatex: string;
  expandedLatex: string;
  expandedNote: string;
  simplifiedPowerLatex: string;
  exactValueLatex: string;
  decimalApprox: string | null;
  resultExponent: number;
  resultValue: number | null;
  steps: { title: string; mathLatex: string; explanation: string }[];
  markers: GraphMarker[];
  arcs: GraphArc[];
  patternRows: PatternTableRow[];
  liveMistakes: MistakeComparison[];
  showAsymptote: boolean;
  showComparisonCurves: boolean;
  bracketComparison?: BracketComparisonData;
  suggestedYMax: number;
  suggestedYMin: number;
  suggestedXMin: number;
  suggestedXMax: number;
}

export type CourseCode = 'MTH1W' | 'MCR3U';

export interface LawDefinition {
  id: ExponentLawId;
  shortLabel: string;
  title: string;
  courseCode: CourseCode;
  curriculumCode: string;
  ruleLatex: string;
  restrictionLatex: string;
  summary: string;
  graphInsight: string;
  defaultParams: LawParams;
  basePresets: { value: number; label: string }[];
}

export type DifficultyLevel = 'Foundations' | 'Standard MTH1W' | 'EQAO Challenge' | 'Mastery';

export type GraphVisualType =
  | 'power-scale'
  | 'reflect-below'
  | 'negative-reciprocal'
  | 'quotient-shift'
  | 'decay-negative'
  | 'brackets-alternate'
  | 'dual-base-mastery';

export interface GraphVisualSpec {
  type: GraphVisualType;
  base: number;
  secondaryBase?: number;
  caption: string;
  highlightLabel: string;
  startX?: number;
  endX?: number;
  secondaryStartX?: number;
  secondaryEndX?: number;
}

export interface PracticeOption {
  id: string;
  latex: string;
  plainText: string;
  isCorrect: boolean;
  diagnosticFeedback: string;
}

export interface PracticeProblem {
  id: string;
  lawId: ExponentLawId;
  courseCode: CourseCode;
  difficulty: DifficultyLevel;
  promptText: string;
  promptLatex?: string;
  contextTag?: string;
  graphVisual?: GraphVisualSpec;
  options: PracticeOption[];
  hints: string[];
  solutionSteps: { text: string; latex?: string }[];
  graphPreset?: { lawId: ExponentLawId; params: LawParams };
  worksheetLatex: string;
}
