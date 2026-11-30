import React from 'react';
import { ArrowRight, AlertCircle } from 'lucide-react';
import { ComputedLawModel, LawParams } from '../types/exponents';
import { MathDisplay } from './MathDisplay';
import { InteractiveCancellation } from './InteractiveCancellation';

interface ExpandedExpressionPanelProps {
  model: ComputedLawModel;
  params: LawParams;
}

export const ExpandedExpressionPanel: React.FC<ExpandedExpressionPanelProps> = ({
  model,
  params,
}) => {
  const supportsInteractiveCancel =
    !model.isUndefined &&
    ((model.lawId === 'quotient-law' &&
      params.m >= 0 &&
      params.n >= 0 &&
      params.m <= 6 &&
      params.n <= 6) ||
      model.lawId === 'zero-exponent');

  const cancelNumCount = model.lawId === 'zero-exponent' ? 3 : params.m;
  const cancelDenCount = model.lawId === 'zero-exponent' ? 3 : params.n;
  const bracketComp = model.bracketComparison;

  return (
    <section
      aria-label="Dynamic expanded and simplified expression breakdown"
      className="bg-white border border-slate-200 rounded-xl p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
        <h2 className="text-base font-semibold text-slate-900">
          {bracketComp
            ? 'Side-by-Side Comparison: With Brackets vs. Without Brackets'
            : 'Live Algebraic Bridge: Expanded Form to Simplified Value'}
        </h2>
        <span className="text-xs text-slate-500">
          {bracketComp
            ? 'Compare what the exponent repeats under BEDMAS'
            : supportsInteractiveCancel
            ? 'Click matching terms in the numerator and denominator to cancel'
            : 'Updates dynamically as you adjust base and exponents'}
        </span>
      </div>

      {bracketComp ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
            {/* With Brackets Card */}
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/45 p-4 flex flex-col justify-between gap-3">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-emerald-900">
                    With Brackets — Negative sign IS in the base
                  </span>
                </div>
                <div className="bg-white border border-emerald-200/80 rounded-lg px-3.5 py-2.5 text-xl text-slate-950 overflow-x-auto">
                  <MathDisplay
                    latex={`${bracketComp.withBracketsLatex} = ${bracketComp.withExactLatex}`}
                    displayMode
                  />
                </div>
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-slate-600">Expanded Form:</div>
                  <div className="bg-white/90 border border-slate-200 rounded-lg px-3 py-2 text-base text-slate-900 overflow-x-auto">
                    <MathDisplay latex={bracketComp.withExpandedLatex} displayMode />
                  </div>
                </div>
              </div>
              <p className="text-xs text-emerald-950 leading-relaxed pt-2 border-t border-emerald-200/70">
                {bracketComp.withSignSummary}
              </p>
            </div>

            {/* Without Brackets Card */}
            <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 flex flex-col justify-between gap-3">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-amber-950">
                    Without Brackets — Exponent first, then negative (BEDMAS)
                  </span>
                </div>
                <div className="bg-white border border-amber-200/80 rounded-lg px-3.5 py-2.5 text-xl text-slate-950 overflow-x-auto">
                  <MathDisplay
                    latex={`${bracketComp.withoutBracketsLatex} = ${bracketComp.withoutExactLatex}`}
                    displayMode
                  />
                </div>
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-slate-600">Expanded Form:</div>
                  <div className="bg-white/90 border border-slate-200 rounded-lg px-3 py-2 text-base text-slate-900 overflow-x-auto">
                    <MathDisplay latex={bracketComp.withoutExpandedLatex} displayMode />
                  </div>
                </div>
              </div>
              <p className="text-xs text-amber-950 leading-relaxed pt-2 border-t border-amber-200/70">
                {bracketComp.withoutSignSummary}
              </p>
            </div>
          </div>

          {/* Even vs Odd Verdict Strip */}
          <div
            className={`rounded-lg border px-4 py-3 text-xs leading-relaxed flex flex-wrap items-center justify-between gap-2 ${
              bracketComp.sameResult
                ? 'bg-slate-50 border-slate-200 text-slate-800'
                : 'bg-sky-50/70 border-sky-200 text-sky-950'
            }`}
          >
            <div>
              <strong>
                {bracketComp.sameResult
                  ? `Odd Exponent (n = ${bracketComp.exp}) — Same Final Value, Different Meaning:`
                  : `Even Exponent (n = ${bracketComp.exp}) — Opposite Values:`}
              </strong>{' '}
              {model.expandedNote}
            </div>
          </div>
        </div>
      ) : model.isUndefined ? (
        <div className="rounded-lg border border-red-200 bg-red-50/70 p-4 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold text-red-900">
              Undefined Expression
            </p>
            <p className="text-sm text-red-800 mt-0.5">
              {model.undefinedReason ?? 'This combination of base and exponent is undefined in the real numbers.'}
            </p>
            <div className="mt-2 text-base text-red-900">
              <MathDisplay latex={`${model.originalLatex} \\;\\longrightarrow\\; ${model.expandedLatex}`} />
            </div>
          </div>
        </div>
      ) : supportsInteractiveCancel ? (
        <div className="space-y-4">
          {/* Top pair: Original Expression & Target Simplified Value */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch">
            <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-4 flex flex-col justify-between">
              <div className="text-xs font-semibold text-slate-500 mb-1.5">
                1. Original Expression
              </div>
              <div className="py-1.5 text-xl text-slate-900 overflow-x-auto">
                <MathDisplay
                  latex={
                    model.lawId === 'zero-exponent'
                      ? `${model.originalLatex} = \\frac{${params.base === 0.5 ? '\\left(\\frac{1}{2}\\right)' : params.base < 0 ? `(${params.base})` : params.base}^{3}}{${params.base === 0.5 ? '\\left(\\frac{1}{2}\\right)' : params.base < 0 ? `(${params.base})` : params.base}^{3}}`
                      : model.originalLatex
                  }
                  displayMode
                />
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {model.lawId === 'zero-exponent'
                  ? 'Zero exponent written as equal powers divided'
                  : 'Given quotient of powers'}
              </div>
            </div>

            <div className="rounded-lg bg-emerald-50/60 border border-emerald-200/80 p-4 flex flex-col justify-between">
              <div className="text-xs font-semibold text-emerald-900 mb-1.5">
                3. Simplified Power & Value
              </div>
              <div className="py-1.5 text-xl text-emerald-950 overflow-x-auto">
                <MathDisplay
                  latex={
                    model.simplifiedPowerLatex === model.exactValueLatex
                      ? model.exactValueLatex
                      : `${model.simplifiedPowerLatex} = ${model.exactValueLatex}`
                  }
                  displayMode
                />
              </div>
              <div className="flex items-center justify-between gap-2 text-xs text-emerald-900 mt-1">
                <span>Exact simplified value</span>
                {model.decimalApprox && (
                  <span className="font-mono-tabular font-semibold text-emerald-800">
                    {model.decimalApprox}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Full-width Interactive Expanded Fraction Cross-Out Canvas */}
          <div className="rounded-lg bg-sky-50/60 border border-sky-200/80 p-4">
            <InteractiveCancellation
              base={params.base}
              numeratorCount={cancelNumCount}
              denominatorCount={cancelDenCount}
              contextLabel="2. Interactive Expanded Form — Click Numerator & Denominator Terms to Cross Out"
            />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Stage 1: Original Expression */}
          <div className="lg:col-span-3 rounded-lg bg-slate-50 border border-slate-200/80 p-4 flex flex-col justify-between">
            <div className="text-xs font-semibold text-slate-500 mb-2">
              1. Original Expression
            </div>
            <div className="py-2 text-xl text-slate-900 overflow-x-auto">
              <MathDisplay latex={model.originalLatex} displayMode />
            </div>
            <div className="text-xs text-slate-500 mt-1">
              Given power form
            </div>
          </div>

          {/* Stage 2: Expanded Form */}
          <div className="lg:col-span-5 rounded-lg bg-sky-50/60 border border-sky-200/80 p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-semibold text-sky-900">
                2. Expanded Form
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-sky-600 hidden lg:block" aria-hidden="true" />
            </div>
            <div className="py-2 text-lg text-slate-900 overflow-x-auto">
              <MathDisplay latex={model.expandedLatex} displayMode />
            </div>
            <p className="text-xs text-slate-700 mt-2 leading-relaxed">
              {model.expandedNote}
            </p>
          </div>

          {/* Stage 3: Simplified & Exact Value */}
          <div className="lg:col-span-4 rounded-lg bg-emerald-50/60 border border-emerald-200/80 p-4 flex flex-col justify-between">
            <div className="text-xs font-semibold text-emerald-900 mb-2">
              3. Simplified Power & Value
            </div>
            <div className="py-2 text-xl text-emerald-950 overflow-x-auto">
              <MathDisplay
                latex={
                  model.simplifiedPowerLatex === model.exactValueLatex
                    ? model.exactValueLatex
                    : `${model.simplifiedPowerLatex} = ${model.exactValueLatex}`
                }
                displayMode
              />
            </div>
            <div className="flex items-center justify-between gap-2 text-xs text-emerald-900 mt-1">
              <span>Exact simplified value</span>
              {model.decimalApprox && (
                <span className="font-mono-tabular font-semibold text-emerald-800">
                  {model.decimalApprox}
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
