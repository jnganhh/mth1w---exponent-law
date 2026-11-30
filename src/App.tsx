import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpenCheck,
  Monitor,
  Check,
} from 'lucide-react';
import { ActiveSection, ExponentLawId, LawParams } from './types/exponents';
import { LAW_DEFINITIONS, getLawDefinition } from './data/lawsData';
import { computeLawModel } from './utils/mathEngine';
import { InteractiveGraph } from './components/InteractiveGraph';
import { ExpandedExpressionPanel } from './components/ExpandedExpressionPanel';
import { ControlDeck } from './components/ControlDeck';
import { CommonMistakesPanel } from './components/CommonMistakesPanel';
import { PracticePanel } from './components/PracticePanel';
import { LawSummaryReference } from './components/LawSummaryReference';

export default function App() {
  const [activeLawId, setActiveLawId] = useState<ExponentLawId>('power-of-power');
  const [paramsByLaw, setParamsByLaw] = useState<Record<ExponentLawId, LawParams>>(() => {
    const initial = {} as Record<ExponentLawId, LawParams>;
    LAW_DEFINITIONS.forEach((def) => {
      initial[def.id] = { ...def.defaultParams };
    });
    return initial;
  });

  const [showMistakes, setShowMistakes] = useState(false);
  const [showPractice, setShowPractice] = useState(false);
  const [showAllLaws, setShowAllLaws] = useState(false);
  const [activeNav, setActiveNav] = useState<ActiveSection>('explorer');
  const [projectorMode, setProjectorMode] = useState(false);
  const [highlightedX, setHighlightedX] = useState<number | null>(null);

  const explorerRef = useRef<HTMLDivElement | null>(null);
  const mistakesRef = useRef<HTMLDivElement | null>(null);
  const practiceRef = useRef<HTMLDivElement | null>(null);
  const summaryRef = useRef<HTMLDivElement | null>(null);

  const activeLaw = getLawDefinition(activeLawId);
  const currentParams = paramsByLaw[activeLawId];

  const model = useMemo(
    () => computeLawModel(activeLawId, currentParams),
    [activeLawId, currentParams]
  );

  const handleSelectLaw = (lawId: ExponentLawId) => {
    setActiveLawId(lawId);
    setHighlightedX(null);
  };

  const handleUpdateParams = (next: LawParams) => {
    setParamsByLaw((prev) => ({
      ...prev,
      [activeLawId]: next,
    }));
  };

  const handleResetParams = () => {
    setParamsByLaw((prev) => ({
      ...prev,
      [activeLawId]: { ...activeLaw.defaultParams },
    }));
    setHighlightedX(null);
  };

  const handleVisualiseFromExternal = (lawId: ExponentLawId, presetParams?: LawParams) => {
    setActiveLawId(lawId);
    if (presetParams) {
      setParamsByLaw((prev) => ({
        ...prev,
        [lawId]: { ...presetParams },
      }));
    }
    setActiveNav('explorer');
    setHighlightedX(null);
    explorerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleNavClick = (section: ActiveSection) => {
    setActiveNav(section);
    if (section === 'explorer') {
      explorerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (section === 'mistakes') {
      setShowMistakes(true);
      setTimeout(() => {
        mistakesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 40);
    } else if (section === 'practice') {
      setShowPractice(true);
      setTimeout(() => {
        practiceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 40);
    } else if (section === 'summary') {
      setShowAllLaws(true);
      setTimeout(() => {
        summaryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 40);
    }
  };

  const handleToggleMistakes = () => {
    const next = !showMistakes;
    setShowMistakes(next);
    if (next) {
      setTimeout(() => {
        mistakesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 60);
    }
  };

  const handleTogglePractice = () => {
    const next = !showPractice;
    setShowPractice(next);
    if (next) {
      setTimeout(() => {
        practiceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  };

  return (
    <div className={`min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col ${projectorMode ? 'projector-mode' : ''}`}>
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <button
            type="button"
            onClick={() => handleNavClick('explorer')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            MTH1W Exponent Lab
          </button>

          {/* Zone 2: 4 concise single-line navigation links */}
          <nav aria-label="Primary sections" className="hidden md:flex items-center gap-7 text-sm font-medium">
            {(
              [
                { id: 'explorer', label: 'Explorer' },
                { id: 'mistakes', label: 'Common Mistakes' },
                { id: 'practice', label: 'Practice' },
                { id: 'summary', label: 'All Laws' },
              ] as { id: ActiveSection; label: string }[]
            ).map((item) => {
              const isActive =
                activeNav === item.id ||
                (item.id === 'mistakes' && showMistakes && activeNav === 'mistakes') ||
                (item.id === 'practice' && showPractice && activeNav === 'practice');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'border-sky-600 text-slate-950'
                      : 'border-transparent text-slate-600 hover:text-slate-950 hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setProjectorMode((v) => !v)}
              aria-pressed={projectorMode}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                projectorMode
                  ? 'bg-sky-600 text-white hover:bg-sky-700'
                  : 'bg-slate-900 text-white hover:bg-slate-800'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
              {projectorMode ? 'Projector View On' : 'Projector View'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-[1380px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Compact Workspace Intro & Law Selector + Feature Toggles */}
        <div ref={explorerRef} className="space-y-4 scroll-mt-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1 max-w-2xl">
              <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                <span>
                  {activeLaw.courseCode === 'MCR3U'
                    ? 'Grade 11 Ontario Mathematics (MCR3U Extension)'
                    : 'Grade 9 Ontario Mathematics (MTH1W)'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{activeLaw.curriculumCode}</span>
                <span aria-hidden="true">·</span>
                <span>Interactive Visualizer</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                Explore How Exponent Laws Shape <span className="text-sky-700">y = bˣ</span>
              </h1>
            </div>

            {/* Interactive Feature Toggles: Common Mistakes & Practice Problems */}
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                role="switch"
                aria-checked={showMistakes}
                onClick={handleToggleMistakes}
                className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showMistakes
                    ? 'bg-red-50 border-red-300 text-red-900'
                    : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
                }`}
              >
                <AlertTriangle
                  className={`w-4 h-4 ${showMistakes ? 'text-red-600' : 'text-slate-500'}`}
                  aria-hidden="true"
                />
                <span>Common Mistakes</span>
                <span
                  className={`ml-0.5 text-xs font-mono-tabular font-semibold ${
                    showMistakes ? 'text-red-700' : 'text-slate-400'
                  }`}
                >
                  {showMistakes ? 'ON' : 'OFF'}
                </span>
              </button>

              <button
                type="button"
                role="switch"
                aria-checked={showPractice}
                onClick={handleTogglePractice}
                className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showPractice
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                    : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
                }`}
              >
                {showPractice ? (
                  <Check className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                ) : (
                  <BookOpenCheck className="w-4 h-4 text-slate-500" aria-hidden="true" />
                )}
                <span>Practice & Quiz</span>
                <span
                  className={`ml-0.5 text-xs font-mono-tabular font-semibold ${
                    showPractice ? 'text-emerald-700' : 'text-slate-400'
                  }`}
                >
                  {showPractice ? 'ON' : 'OFF'}
                </span>
              </button>
            </div>
          </div>

          {/* Law Selector Bar: Grade 9 MTH1W Core Laws + Grade 11 MCR3U Extension */}
          <div
            role="tablist"
            aria-label="Choose an exponent law to visualise"
            className="flex items-center gap-1.5 p-1.5 bg-slate-200/70 rounded-xl overflow-x-auto"
          >
            {LAW_DEFINITIONS.filter((l) => l.courseCode === 'MTH1W').map((lawDef) => {
              const selected = lawDef.id === activeLawId;
              return (
                <button
                  key={lawDef.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => handleSelectLaw(lawDef.id)}
                  className={`flex-1 min-w-fit px-3.5 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selected
                      ? 'bg-white text-sky-900 shadow-xs font-semibold'
                      : 'text-slate-700 hover:text-slate-950 hover:bg-white/50'
                  }`}
                >
                  {lawDef.shortLabel}
                </button>
              );
            })}

            <div className="w-px h-6 bg-slate-300 mx-1 shrink-0" aria-hidden="true" />

            {LAW_DEFINITIONS.filter((l) => l.courseCode === 'MCR3U').map((lawDef) => {
              const selected = lawDef.id === activeLawId;
              return (
                <button
                  key={lawDef.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => handleSelectLaw(lawDef.id)}
                  className={`min-w-fit px-3.5 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selected
                      ? 'bg-white text-amber-900 shadow-xs font-semibold'
                      : 'text-slate-700 hover:text-slate-950 hover:bg-white/50'
                  }`}
                >
                  {lawDef.shortLabel} (Gr. 11 MCR3U)
                </button>
              );
            })}
          </div>

          {activeLaw.courseCode === 'MCR3U' && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-950">
              <p className="leading-relaxed">
                <strong>Curriculum Note (Gr. 11 MCR3U Only):</strong> Fractional (rational) exponents are introduced in Grade 11 Functions (MCR3U), not Grade 9 MTH1W. Use this view as an enrichment bridge showing how rational exponents connect integer points on <span className="font-mono-tabular font-semibold">y = bˣ</span>.
              </p>
              <button
                type="button"
                onClick={() => handleSelectLaw('quotient-law')}
                className="font-semibold text-amber-900 underline underline-offset-2 hover:text-amber-950 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Return to Grade 9 MTH1W Laws
              </button>
            </div>
          )}
        </div>

        {/* Two-Zone Interactive Sandbox: Graph + Expanded Form (Left) & Parameter Controls (Right) */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left Zone (Primary Visual Stage) */}
          <div className="xl:col-span-7 space-y-5 min-w-0">
            <InteractiveGraph
              model={model}
              params={currentParams}
              showMistakes={showMistakes}
              highlightedX={highlightedX}
              onSelectX={(x) => setHighlightedX(x)}
            />
            <ExpandedExpressionPanel model={model} params={currentParams} />
          </div>

          {/* Right Zone (Control & Concept Deck) */}
          <div className="xl:col-span-5 min-w-0">
            <ControlDeck
              law={activeLaw}
              params={currentParams}
              model={model}
              highlightedX={highlightedX}
              onChangeParams={handleUpdateParams}
              onResetParams={handleResetParams}
              onHighlightX={setHighlightedX}
            />
          </div>
        </div>

        {/* Toggleable Common Mistakes Panel */}
        {showMistakes && (
          <div ref={mistakesRef} className="scroll-mt-20">
            <CommonMistakesPanel
              activeModel={model}
              activeLawId={activeLawId}
              onSelectLawWithParams={handleVisualiseFromExternal}
            />
          </div>
        )}

        {/* Toggleable Practice Problems Panel */}
        {showPractice && (
          <div ref={practiceRef} className="scroll-mt-20">
            <PracticePanel
              activeLawId={activeLawId}
              onVisualiseOnGraph={handleVisualiseFromExternal}
            />
          </div>
        )}

        {/* Optional All-Laws Quick Reference Section */}
        <div ref={summaryRef} className="scroll-mt-20">
          {showAllLaws ? (
            <LawSummaryReference
              activeLawId={activeLawId}
              onSelectLaw={(lawId) => handleVisualiseFromExternal(lawId)}
            />
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Want to compare all MTH1W exponent laws and negative-base rules side by side?
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Open the quick reference guide with algebraic rules, restrictions, and graph insights.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAllLaws(true)}
                className="px-4 py-2 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Show All Laws Reference
              </button>
            </div>
          )}
        </div>
      </main>

      {/* Quiet Footer */}
      <footer className="mt-10 border-t border-slate-200 bg-white">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <span>
            Aligned with the Ontario Grade 9 Mathematics Curriculum (MTH1W · Powers & Exponents)
          </span>
          <span>SI Metric Units · Classroom & Independent Exploration</span>
        </div>
      </footer>
    </div>
  );
}
