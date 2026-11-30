import React, { useState } from 'react';
import { XCircle, CheckCircle2, AlertTriangle, ArrowUpRight } from 'lucide-react';
import { ComputedLawModel, ExponentLawId, LawParams } from '../types/exponents';
import { LAW_DEFINITIONS } from '../data/lawsData';
import { computeLawModel } from '../utils/mathEngine';
import { MathDisplay } from './MathDisplay';

interface CommonMistakesPanelProps {
  activeModel: ComputedLawModel;
  activeLawId: ExponentLawId;
  onSelectLawWithParams: (lawId: ExponentLawId, params?: LawParams) => void;
}

export const CommonMistakesPanel: React.FC<CommonMistakesPanelProps> = ({
  activeModel,
  activeLawId,
  onSelectLawWithParams,
}) => {
  const [scope, setScope] = useState<'current' | 'all'>('current');

  const mistakesToShow =
    scope === 'current'
      ? activeModel.liveMistakes
      : LAW_DEFINITIONS.flatMap((lawDef) => {
          const m =
            lawDef.id === activeLawId
              ? activeModel
              : computeLawModel(lawDef.id, lawDef.defaultParams);
          return m.liveMistakes;
        });

  const activeLawDef = LAW_DEFINITIONS.find((l) => l.id === activeLawId);

  return (
    <section
      aria-label="Common mistakes and misconceptions"
      className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-red-700 font-semibold">
            <AlertTriangle className="w-4 h-4" aria-hidden="true" />
            <span>MTH1W Diagnostic Watchlist</span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className="text-slate-500 font-normal">
              Live comparison updated from your current sliders
            </span>
          </div>
          <h2 className="text-xl font-bold text-slate-900">
            Common Mistakes: {scope === 'current' ? activeLawDef?.title : 'All Exponent Laws'}
          </h2>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0">
          <button
            type="button"
            onClick={() => setScope('current')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              scope === 'current'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Active Law Only
          </button>
          <button
            type="button"
            onClick={() => setScope('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              scope === 'all'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Laws ({LAW_DEFINITIONS.length * 2} Traps)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {mistakesToShow.map((item) => {
          const lawInfo = LAW_DEFINITIONS.find((l) => l.id === item.lawId);
          return (
            <article
              key={`${item.lawId}-${item.id}`}
              className="rounded-xl border border-slate-200 bg-slate-50/40 p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs text-slate-500 mb-1">
                      {lawInfo?.shortLabel} · {lawInfo?.courseCode === 'MCR3U' ? 'Gr. 11 MCR3U Only' : 'MTH1W Gr. 9'} · Common Misconception
                    </div>
                    <h3 className="text-base font-semibold text-slate-900">
                      {item.title}
                    </h3>
                  </div>
                  {item.lawId !== activeLawId && (
                    <button
                      type="button"
                      onClick={() => onSelectLawWithParams(item.lawId)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:text-sky-900 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Graph It
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>

                {/* Incorrect vs Correct side-by-side comparison */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-lg border border-red-200 bg-red-50/70 p-3.5 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-red-800">
                      <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Incorrect</span>
                    </div>
                    <div className="text-sm text-red-950 overflow-x-auto">
                      <MathDisplay latex={item.wrongExpressionLatex} />
                    </div>
                    <div className="text-xs text-red-800 pt-1 border-t border-red-200/70">
                      Gives: <MathDisplay latex={item.wrongResultLatex} className="font-semibold" />
                    </div>
                  </div>

                  <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3.5 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                      <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Correct</span>
                    </div>
                    <div className="text-sm text-emerald-950 overflow-x-auto">
                      <MathDisplay latex={item.correctExpressionLatex} />
                    </div>
                    <div className="text-xs text-emerald-900 pt-1 border-t border-emerald-200/70">
                      Gives: <MathDisplay latex={item.correctResultLatex} className="font-semibold" />
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5 text-xs text-slate-700 leading-relaxed pt-2 border-t border-slate-200/80">
                <p>
                  <strong className="text-slate-900">Why this happens:</strong> {item.whyStudentsDoIt}
                </p>
                <p>
                  <strong className="text-emerald-900">How to check:</strong> {item.howToFixIt}
                </p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
