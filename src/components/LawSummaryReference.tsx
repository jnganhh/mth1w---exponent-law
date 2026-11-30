import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { ExponentLawId } from '../types/exponents';
import { LAW_DEFINITIONS } from '../data/lawsData';
import { MathDisplay } from './MathDisplay';

interface LawSummaryReferenceProps {
  activeLawId: ExponentLawId;
  onSelectLaw: (lawId: ExponentLawId) => void;
}

export const LawSummaryReference: React.FC<LawSummaryReferenceProps> = ({
  activeLawId,
  onSelectLaw,
}) => {
  return (
    <section
      aria-label="MTH1W exponent laws quick reference"
      className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
    >
      <div className="border-b border-slate-200 pb-4">
        <div className="text-xs text-slate-500">
          Ontario Mathematics · Grade 9 MTH1W (Integer Exponents) & Grade 11 MCR3U Extension (Fractional Exponents)
        </div>
        <h2 className="text-xl font-bold text-slate-900 mt-0.5">
          How Exponent Laws & Negative Base Rules Connect on <MathDisplay latex="y = b^{x}" />
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {LAW_DEFINITIONS.map((law) => {
          const isActive = law.id === activeLawId;
          return (
            <div
              key={law.id}
              className={`rounded-xl border p-4 flex flex-col justify-between gap-4 transition-colors ${
                isActive
                  ? 'border-sky-300 bg-sky-50/40'
                  : 'border-slate-200 bg-slate-50/30 hover:border-slate-300'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs text-slate-500">{law.curriculumCode}</div>
                    <h3 className="text-base font-semibold text-slate-900 mt-0.5">
                      {law.title}
                    </h3>
                  </div>
                </div>

                <div className="rounded-lg bg-white border border-slate-200 px-3 py-2.5 text-base text-slate-900 overflow-x-auto">
                  <MathDisplay latex={law.ruleLatex} displayMode />
                  <div className="text-[11px] text-slate-500 text-center mt-1">
                    <MathDisplay latex={law.restrictionLatex} />
                  </div>
                </div>

                <p className="text-xs text-slate-700 leading-relaxed">
                  {law.summary}
                </p>

                <p className="text-xs text-slate-600 leading-relaxed pt-2 border-t border-slate-200/70">
                  <strong className="text-slate-800">On the graph:</strong> {law.graphInsight}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onSelectLaw(law.id)}
                className={`inline-flex items-center justify-center gap-1.5 w-full py-2 px-3 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-sky-600 border-sky-600 text-white'
                    : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
                }`}
              >
                {isActive ? 'Currently Exploring' : 'Explore in Interactive Graph'}
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
};
