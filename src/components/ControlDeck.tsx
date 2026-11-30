import React, { useState } from 'react';
import { RotateCcw, Table2, ListOrdered } from 'lucide-react';
import { ComputedLawModel, ExponentLawId, LawDefinition, LawParams } from '../types/exponents';
import { formatBasePlain } from '../utils/mathEngine';
import { MathDisplay } from './MathDisplay';

interface ControlDeckProps {
  law: LawDefinition;
  params: LawParams;
  model: ComputedLawModel;
  highlightedX: number | null;
  onChangeParams: (next: LawParams) => void;
  onResetParams: () => void;
  onHighlightX: (x: number | null) => void;
}

export const ControlDeck: React.FC<ControlDeckProps> = ({
  law,
  params,
  model,
  highlightedX,
  onChangeParams,
  onResetParams,
  onHighlightX,
}) => {
  const [deckTab, setDeckTab] = useState<'pattern' | 'steps'>('pattern');

  const updateParam = (patch: Partial<LawParams>) => {
    onChangeParams({ ...params, ...patch });
  };

  // Base slider discrete values tailored to law
  const baseOptions =
    law.id === 'fractional-exponent'
      ? [-8, 0, 1, 2, 3, 4, 8, 9, 16, 27]
      : law.id === 'negative-brackets'
      ? [0.5, 1, 2, 3, 4, 5]
      : [-3, -2, 0, 0.5, 1, 2, 3, 4, 5];

  const currentBaseIndex = (() => {
    const exactIdx = baseOptions.findIndex((v) => Math.abs(v - params.base) < 1e-6);
    if (exactIdx !== -1) return exactIdx;
    // Find nearest
    let best = 0;
    let bestDist = Infinity;
    baseOptions.forEach((v, i) => {
      const d = Math.abs(v - params.base);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    });
    return best;
  })();

  const renderExponentControls = (lawId: ExponentLawId) => {
    if (lawId === 'zero-exponent') {
      return (
        <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-3.5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1">
            <span>Fixed Exponent</span>
            <span className="font-mono-tabular font-semibold text-sky-900">x = 0</span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Change the base above and watch how every exponential curve{' '}
            <MathDisplay latex="y = b^{x}" /> still passes through{' '}
            <span className="font-mono-tabular font-semibold text-slate-900">(0, 1)</span>{' '}
            (except when <MathDisplay latex="b = 0" />).
          </p>
        </div>
      );
    }

    if (lawId === 'negative-exponent') {
      const absExp = Math.max(1, Math.min(5, Math.abs(Math.round(params.m))));
      return (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label htmlFor="slider-neg-exp" className="text-sm font-medium text-slate-800">
              Negative Exponent (<MathDisplay latex="-n" />)
            </label>
            <span className="font-mono-tabular text-sm font-semibold text-sky-900">
              −{absExp}
            </span>
          </div>
          <input
            id="slider-neg-exp"
            type="range"
            min={1}
            max={5}
            step={1}
            value={absExp}
            onChange={(e) => updateParam({ m: Number(e.target.value) })}
            className="math-slider"
          />
          <div className="flex justify-between text-[11px] font-mono-tabular text-slate-500 px-0.5">
            {[-1, -2, -3, -4, -5].map((v) => (
              <span key={v}>{v}</span>
            ))}
          </div>
        </div>
      );
    }

    if (lawId === 'negative-brackets') {
      const expVal = Math.max(-2, Math.min(4, Math.round(params.m)));
      const isEven = Math.abs(expVal) % 2 === 0;
      return (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label htmlFor="slider-brk-exp" className="text-sm font-medium text-slate-800">
              Exponent (<MathDisplay latex="n" />)
            </label>
            <span className="font-mono-tabular text-sm font-semibold text-sky-900">
              n = {expVal} ({isEven ? 'Even' : 'Odd'})
            </span>
          </div>
          <input
            id="slider-brk-exp"
            type="range"
            min={-2}
            max={4}
            step={1}
            value={expVal}
            onChange={(e) => updateParam({ m: Number(e.target.value) })}
            className="math-slider"
          />
          <div className="flex justify-between text-[11px] font-mono-tabular text-slate-500 px-0.5">
            {[-2, -1, 0, 1, 2, 3, 4].map((v) => (
              <span key={v}>{v}</span>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-xs text-slate-500 mr-1">Compare quickly:</span>
            {[
              { m: 2, label: 'n = 2 (Even)' },
              { m: 3, label: 'n = 3 (Odd)' },
              { m: 0, label: 'n = 0 (Zero)' },
              { m: 4, label: 'n = 4 (Even)' },
            ].map((q) => (
              <button
                key={q.m}
                type="button"
                onClick={() => updateParam({ m: q.m })}
                className={`px-2 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                  expVal === q.m
                    ? 'bg-sky-600 border-sky-600 text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {q.label}
              </button>
            ))}
          </div>
        </div>
      );
    }

    if (lawId === 'fractional-exponent') {
      return (
        <div className="space-y-4">
          {/* Numerator p */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="slider-frac-p" className="text-sm font-medium text-slate-800">
                Numerator Power (<MathDisplay latex="p" />)
              </label>
              <span className="font-mono-tabular text-sm font-semibold text-sky-900">
                {params.m}
              </span>
            </div>
            <input
              id="slider-frac-p"
              type="range"
              min={-2}
              max={4}
              step={1}
              value={params.m}
              onChange={(e) => updateParam({ m: Number(e.target.value) })}
              className="math-slider"
            />
            <div className="flex justify-between text-[11px] font-mono-tabular text-slate-500 px-0.5">
              {[-2, -1, 0, 1, 2, 3, 4].map((v) => (
                <span key={v}>{v}</span>
              ))}
            </div>
          </div>

          {/* Denominator q (Root Index) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-800">
                Root Index Denominator (<MathDisplay latex="q" />)
              </span>
              <span className="font-mono-tabular text-sm font-semibold text-amber-800">
                {params.n === 2 ? '2 (Square root)' : params.n === 3 ? '3 (Cube root)' : `${params.n} (4th root)`}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-lg">
              {[
                { q: 2, label: 'q = 2 (√)' },
                { q: 3, label: 'q = 3 (∛)' },
                { q: 4, label: 'q = 4 (∜)' },
              ].map((item) => (
                <button
                  key={item.q}
                  type="button"
                  onClick={() => updateParam({ n: item.q })}
                  className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    params.n === item.q
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      );
    }

    // Power of a Power, Product Law, Quotient Law
    const mLabel =
      lawId === 'power-of-power'
        ? 'Inner Exponent (m)'
        : lawId === 'quotient-law'
        ? 'Numerator Exponent (m)'
        : 'First Exponent (m)';

    const nLabel =
      lawId === 'power-of-power'
        ? 'Outer Exponent (n)'
        : lawId === 'quotient-law'
        ? 'Denominator Exponent (n)'
        : 'Second Exponent (n)';

    const mMin = lawId === 'power-of-power' ? -2 : -2;
    const mMax = lawId === 'power-of-power' ? 4 : 6;
    const nMin = lawId === 'power-of-power' ? -2 : -2;
    const nMax = lawId === 'power-of-power' ? 4 : 6;

    return (
      <div className="space-y-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="slider-m" className="text-sm font-medium text-slate-800">
              {mLabel}
            </label>
            <span className="font-mono-tabular text-sm font-semibold text-sky-900">
              {params.m}
            </span>
          </div>
          <input
            id="slider-m"
            type="range"
            min={mMin}
            max={mMax}
            step={1}
            value={Math.min(mMax, Math.max(mMin, params.m))}
            onChange={(e) => updateParam({ m: Number(e.target.value) })}
            className="math-slider"
          />
          <div className="flex justify-between text-[11px] font-mono-tabular text-slate-500 px-0.5">
            {Array.from({ length: mMax - mMin + 1 }, (_, i) => mMin + i).map((v) => (
              <span key={v}>{v}</span>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="slider-n" className="text-sm font-medium text-slate-800">
              {nLabel}
            </label>
            <span className="font-mono-tabular text-sm font-semibold text-emerald-800">
              {params.n}
            </span>
          </div>
          <input
            id="slider-n"
            type="range"
            min={nMin}
            max={nMax}
            step={1}
            value={Math.min(nMax, Math.max(nMin, params.n))}
            onChange={(e) => updateParam({ n: Number(e.target.value) })}
            className="math-slider"
          />
          <div className="flex justify-between text-[11px] font-mono-tabular text-slate-500 px-0.5">
            {Array.from({ length: nMax - nMin + 1 }, (_, i) => nMin + i).map((v) => (
              <span key={v}>{v}</span>
            ))}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Parameter Controls Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs text-slate-500 flex items-center gap-1.5">
              <span>{law.curriculumCode}</span>
              <span aria-hidden="true">·</span>
              <span>Parameter Controls</span>
            </div>
            <h2 className="text-base font-semibold text-slate-900 mt-0.5">
              {law.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onResetParams}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset
          </button>
        </div>

        {/* General Law Formula Strip */}
        <div className="rounded-lg bg-slate-50 border border-slate-200/80 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <div className="text-base text-slate-900">
            <MathDisplay latex={law.ruleLatex} />
          </div>
          <div className="text-xs text-slate-500">
            <MathDisplay latex={law.restrictionLatex} />
          </div>
        </div>

        {/* Base Control */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label htmlFor="slider-base" className="text-sm font-medium text-slate-800">
              Base (<MathDisplay latex="b" />)
            </label>
            <span className="font-mono-tabular text-sm font-semibold text-sky-900">
              b = {formatBasePlain(params.base)}
            </span>
          </div>

          <input
            id="slider-base"
            type="range"
            min={0}
            max={baseOptions.length - 1}
            step={1}
            value={currentBaseIndex}
            onChange={(e) => updateParam({ base: baseOptions[Number(e.target.value)] })}
            className="math-slider"
          />

          {/* Quick Base Presets */}
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <span className="text-xs text-slate-500 mr-1">Quick bases:</span>
            {law.basePresets.map((preset) => {
              const active = Math.abs(params.base - preset.value) < 1e-6;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => updateParam({ base: preset.value })}
                  className={`px-2.5 py-1 text-xs font-mono-tabular font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-sky-600 border-sky-600 text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Law-Specific Exponent Controls */}
        <div className="pt-2 border-t border-slate-100">
          {renderExponentControls(law.id)}
        </div>
      </div>

      {/* Tabbed Pattern Table / Step-by-Step Walkthrough Card */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-slate-200 bg-slate-50/70">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => setDeckTab('pattern')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                deckTab === 'pattern'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
              Pattern Table
            </button>
            <button
              type="button"
              onClick={() => setDeckTab('steps')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                deckTab === 'steps'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ListOrdered className="w-3.5 h-3.5" aria-hidden="true" />
              Step-by-Step
            </button>
          </div>
          <span className="text-xs text-slate-500 hidden sm:inline">
            {deckTab === 'pattern' ? 'Hover row to trace graph' : `${model.steps.length} steps`}
          </span>
        </div>

        {deckTab === 'pattern' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 bg-slate-50/40">
                  {law.id === 'negative-brackets' ? (
                    <>
                      <th className="py-2.5 px-3.5">n</th>
                      <th className="py-2.5 px-3 text-emerald-900">With Brackets (−b)ⁿ</th>
                      <th className="py-2.5 px-3 text-amber-900">No Brackets −bⁿ</th>
                      <th className="py-2.5 px-3.5 text-right">Compare</th>
                    </>
                  ) : (
                    <>
                      <th className="py-2.5 px-3.5">Power</th>
                      <th className="py-2.5 px-3">Expanded</th>
                      <th className="py-2.5 px-3 text-right">Exact Value</th>
                      <th className="py-2.5 px-3.5 text-right">Pattern</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {model.patternRows.map((row) => {
                  const isHovered =
                    highlightedX !== null && Math.abs(highlightedX - row.x) < 1e-5;
                  return (
                    <tr
                      key={`${row.xLabel}-${row.powerLatex}`}
                      onMouseEnter={() => onHighlightX(row.x)}
                      onMouseLeave={() => onHighlightX(null)}
                      onClick={() => onHighlightX(row.x)}
                      className={`transition-colors cursor-pointer ${
                        row.isCurrent
                          ? 'bg-emerald-50/80 font-medium'
                          : isHovered
                          ? 'bg-sky-50/70'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      {law.id === 'negative-brackets' ? (
                        <>
                          <td className="py-2.5 px-3.5 font-mono-tabular text-slate-700 whitespace-nowrap">
                            {row.xLabel}
                          </td>
                          <td className="py-2.5 px-3 font-mono-tabular text-emerald-900 whitespace-nowrap">
                            <MathDisplay latex={`${row.powerLatex} = ${row.exactValueLatex}`} />
                          </td>
                          <td className="py-2.5 px-3 font-mono-tabular text-amber-900 whitespace-nowrap">
                            <MathDisplay
                              latex={`${row.expandedLatex} = ${row.secondaryValueLatex ?? ''}`}
                            />
                          </td>
                          <td className="py-2.5 px-3.5 text-right text-xs text-slate-600 whitespace-nowrap">
                            {row.stepNote}
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="py-2.5 px-3.5 whitespace-nowrap">
                            <MathDisplay latex={row.powerLatex} />
                          </td>
                          <td className="py-2.5 px-3 text-xs text-slate-700 max-w-[170px] overflow-x-auto whitespace-nowrap">
                            <MathDisplay latex={row.expandedLatex} />
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-tabular whitespace-nowrap text-slate-900">
                            <MathDisplay latex={row.exactValueLatex} />
                          </td>
                          <td className="py-2.5 px-3.5 text-right text-xs font-mono-tabular text-slate-500 whitespace-nowrap">
                            {row.stepNote}
                          </td>
                        </>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-4 space-y-3.5">
            {model.steps.map((step, index) => (
              <div
                key={step.title}
                className="rounded-lg bg-slate-50/80 border border-slate-200/70 p-3.5 space-y-1.5"
              >
                <div className="text-xs font-semibold text-slate-900">
                  {index + 1}. {step.title}
                </div>
                <div className="text-sm text-sky-950 overflow-x-auto py-0.5">
                  <MathDisplay latex={step.mathLatex} />
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {step.explanation}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
