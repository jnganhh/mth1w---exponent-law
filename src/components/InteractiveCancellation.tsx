import React, { useEffect, useState } from 'react';
import { CheckCircle2, RotateCcw, Scissors } from 'lucide-react';
import { formatBaseLatex, formatExactPowerValue } from '../utils/mathEngine';
import { MathDisplay } from './MathDisplay';

interface InteractiveCancellationProps {
  base: number;
  numeratorCount: number;
  denominatorCount: number;
  contextLabel?: string;
}

interface SelectedTerm {
  row: 'num' | 'den';
  index: number;
}

export const InteractiveCancellation: React.FC<InteractiveCancellationProps> = ({
  base,
  numeratorCount,
  denominatorCount,
  contextLabel,
}) => {
  const [cancelledNum, setCancelledNum] = useState<number[]>([]);
  const [cancelledDen, setCancelledDen] = useState<number[]>([]);
  const [selected, setSelected] = useState<SelectedTerm | null>(null);
  const [guidance, setGuidance] = useState<string>(
    'Click one factor in the numerator and one in the denominator to cross out a pair (= 1).'
  );

  // Reset interactive state whenever base or exponents change
  useEffect(() => {
    setCancelledNum([]);
    setCancelledDen([]);
    setSelected(null);
    setGuidance(
      'Click one factor in the numerator and one in the denominator to cross out a pair (= 1).'
    );
  }, [base, numeratorCount, denominatorCount]);

  const maxPairs = Math.min(numeratorCount, denominatorCount);
  const cancelledPairs = cancelledNum.length;
  const remainingNum = numeratorCount - cancelledPairs;
  const remainingDen = denominatorCount - cancelledPairs;
  const isComplete = cancelledPairs >= maxPairs;

  const baseLatex = formatBaseLatex(base);

  const handleFactorClick = (row: 'num' | 'den', index: number) => {
    const isAlreadyCancelled =
      row === 'num' ? cancelledNum.includes(index) : cancelledDen.includes(index);
    if (isAlreadyCancelled) return;

    // Deselect if clicking the currently selected term
    if (selected && selected.row === row && selected.index === index) {
      setSelected(null);
      setGuidance('Selection cleared. Click a factor in the numerator or denominator to begin.');
      return;
    }

    // Nothing selected yet -> select this term
    if (!selected) {
      setSelected({ row, index });
      setGuidance(
        row === 'num'
          ? 'Numerator factor selected — now click any uncrossed factor in the denominator to cancel.'
          : 'Denominator factor selected — now click any uncrossed factor in the numerator to cancel.'
      );
      return;
    }

    // Clicked another term in the same row -> switch selection with helpful coaching
    if (selected.row === row) {
      setSelected({ row, index });
      setGuidance(
        row === 'num'
          ? 'Pairs must be one from the top and one from the bottom. Now click a factor in the denominator.'
          : 'Pairs must be one from the bottom and one from the top. Now click a factor in the numerator.'
      );
      return;
    }

    // Valid cross-row pair! Cross both out
    const numIdx = row === 'num' ? index : selected.index;
    const denIdx = row === 'den' ? index : selected.index;

    const nextNum = [...cancelledNum, numIdx];
    const nextDen = [...cancelledDen, denIdx];
    setCancelledNum(nextNum);
    setCancelledDen(nextDen);
    setSelected(null);

    if (nextNum.length >= maxPairs) {
      setGuidance('All common factors cancelled! Look at the simplified power remaining.');
    } else {
      const left = maxPairs - nextNum.length;
      setGuidance(
        `Pair cancelled (${nextNum.length} of ${maxPairs}). ${left} more matching pair${left === 1 ? '' : 's'} can be crossed out.`
      );
    }
  };

  const handleCancelAll = () => {
    const idxs = Array.from({ length: maxPairs }, (_, i) => i);
    setCancelledNum(idxs);
    setCancelledDen(idxs);
    setSelected(null);
    setGuidance('All common factors cancelled! Look at the simplified power remaining.');
  };

  const handleReset = () => {
    setCancelledNum([]);
    setCancelledDen([]);
    setSelected(null);
    setGuidance(
      'Click one factor in the numerator and one in the denominator to cross out a pair (= 1).'
    );
  };

  // Build live remaining LaTeX expression after current cancellations
  const remainingLatex = (() => {
    if (remainingNum === 0 && remainingDen === 0) {
      return `\\frac{1}{1} = 1`;
    }
    if (remainingDen === 0) {
      return remainingNum === 1 ? `${baseLatex}^{1}` : `${baseLatex}^{${remainingNum}}`;
    }
    if (remainingNum === 0) {
      return remainingDen === 1
        ? `\\frac{1}{${baseLatex}^{1}} = ${baseLatex}^{-1}`
        : `\\frac{1}{${baseLatex}^{${remainingDen}}} = ${baseLatex}^{-${remainingDen}}`;
    }
    return `\\frac{${baseLatex}^{${remainingNum}}}{${baseLatex}^{${remainingDen}}}`;
  })();

  const finalEval = formatExactPowerValue(base, numeratorCount - denominatorCount, 1);

  const renderFactorRow = (row: 'num' | 'den', count: number, cancelledList: number[]) => {
    if (count === 0) {
      return (
        <span className="inline-flex items-center justify-center min-w-[40px] h-10 px-3 rounded-lg bg-white border border-slate-200 text-slate-700 font-medium">
          <MathDisplay latex="1" />
        </span>
      );
    }

    return (
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {Array.from({ length: count }, (_, idx) => {
          const isCancelled = cancelledList.includes(idx);
          const isSelected = selected?.row === row && selected?.index === idx;
          return (
            <React.Fragment key={`${row}-${idx}`}>
              {idx > 0 && (
                <span className="text-slate-400 text-sm font-medium select-none" aria-hidden="true">
                  ×
                </span>
              )}
              <button
                type="button"
                disabled={isCancelled}
                onClick={() => handleFactorClick(row, idx)}
                aria-label={`${row === 'num' ? 'Numerator' : 'Denominator'} factor ${idx + 1}${isCancelled ? ' (crossed out)' : isSelected ? ' (selected)' : ''}`}
                className={`relative inline-flex items-center justify-center min-w-[44px] h-10 px-2.5 rounded-lg border text-base transition-all ${
                  isCancelled
                    ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-default'
                    : isSelected
                    ? 'bg-sky-100 border-sky-600 text-sky-950 ring-2 ring-sky-300 cursor-pointer scale-[1.03]'
                    : 'bg-white border-slate-300 text-slate-900 hover:border-sky-500 hover:bg-sky-50/70 cursor-pointer'
                }`}
              >
                <MathDisplay latex={baseLatex} />
                {isCancelled && (
                  <>
                    {/* Crisp diagonal strike-through line */}
                    <svg
                      viewBox="0 0 44 40"
                      preserveAspectRatio="none"
                      className="absolute inset-0 w-full h-full pointer-events-none"
                      aria-hidden="true"
                    >
                      <line
                        x1="6"
                        y1="34"
                        x2="38"
                        y2="6"
                        stroke="#DC2626"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                    </svg>
                    <span className="absolute -top-2 -right-1.5 text-[10px] font-mono-tabular font-bold text-red-700 bg-white px-1 rounded border border-red-200 leading-tight">
                      1
                    </span>
                  </>
                )}
              </button>
            </React.Fragment>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-3">
      {/* Mini Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-sky-900">
          {contextLabel ?? '2. Expanded Form — Click to Cross Out Matching Factors'}
        </span>
        <div className="flex items-center gap-1.5">
          {!isComplete && maxPairs > 0 && (
            <button
              type="button"
              onClick={handleCancelAll}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md bg-white border border-sky-200 text-sky-900 hover:bg-sky-100/60 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Scissors className="w-3 h-3" aria-hidden="true" />
              Cancel All ({maxPairs - cancelledPairs})
            </button>
          )}
          {cancelledPairs > 0 && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Interactive Numerator / Fraction Bar / Denominator */}
      <div className="rounded-lg bg-white border border-sky-200/90 px-3.5 py-4 space-y-2.5">
        <div className="flex items-center justify-center gap-2">
          <span className="text-[11px] font-medium text-slate-400 w-16 text-right shrink-0 hidden sm:inline">
            Numerator
          </span>
          <div className="flex-1 flex justify-center">
            {renderFactorRow('num', numeratorCount, cancelledNum)}
          </div>
          <span className="w-16 shrink-0 hidden sm:inline" aria-hidden="true" />
        </div>

        {/* Fraction Vinculum */}
        <div className="flex items-center justify-center gap-2">
          <span className="w-16 shrink-0 hidden sm:inline" aria-hidden="true" />
          <div className="flex-1 max-w-[340px] h-[2px] bg-slate-800 rounded-full" />
          <span className="w-16 shrink-0 hidden sm:inline" aria-hidden="true" />
        </div>

        <div className="flex items-center justify-center gap-2">
          <span className="text-[11px] font-medium text-slate-400 w-16 text-right shrink-0 hidden sm:inline">
            Denominator
          </span>
          <div className="flex-1 flex justify-center">
            {renderFactorRow('den', denominatorCount, cancelledDen)}
          </div>
          <span className="w-16 shrink-0 hidden sm:inline" aria-hidden="true" />
        </div>
      </div>

      {/* Live Remaining Expression & Status Guidance */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <div
          className={`text-xs flex items-center gap-1.5 ${
            isComplete ? 'text-emerald-800 font-semibold' : 'text-slate-700'
          }`}
        >
          {isComplete && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />}
          <span>{guidance}</span>
        </div>

        <div className="text-sm font-medium text-slate-900 bg-white border border-slate-200 rounded-md px-2.5 py-1 whitespace-nowrap">
          <span className="text-xs text-slate-500 mr-1.5">Remaining:</span>
          <MathDisplay
            latex={isComplete ? `${remainingLatex} = ${finalEval.exactLatex}` : remainingLatex}
          />
        </div>
      </div>
    </div>
  );
};
