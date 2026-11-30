import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Lightbulb,
  LineChart,
  Copy,
  Check,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  FileCode2,
  Trophy,
  Flame,
  Award,
  BookOpen,
} from 'lucide-react';
import {
  DifficultyLevel,
  ExponentLawId,
  LawParams,
  PracticeProblem,
} from '../types/exponents';
import { LAW_DEFINITIONS, PRACTICE_PROBLEMS } from '../data/lawsData';
import { MathDisplay } from './MathDisplay';
import { MiniGraphCard } from './MiniGraphCard';

interface PracticePanelProps {
  activeLawId: ExponentLawId;
  onVisualiseOnGraph: (lawId: ExponentLawId, params: LawParams) => void;
}

const LEVELS: readonly ('all' | DifficultyLevel)[] = [
  'all',
  'Foundations',
  'Standard MTH1W',
  'EQAO Challenge',
  'Mastery',
];

export const PracticePanel: React.FC<PracticePanelProps> = ({
  activeLawId,
  onVisualiseOnGraph,
}) => {
  const [panelMode, setPanelMode] = useState<'practice' | 'quiz'>('practice');
  const [courseScope, setCourseScope] = useState<'MTH1W' | 'ALL'>(
    activeLawId === 'fractional-exponent' ? 'ALL' : 'MTH1W'
  );
  const [lawFilter, setLawFilter] = useState<'all' | ExponentLawId>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | DifficultyLevel>('all');
  const [quizFocus, setQuizFocus] = useState<'graphs' | 'all'>('graphs');

  // Practice mode state
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedByQuestion, setSelectedByQuestion] = useState<Record<string, string>>({});
  const [hintsShownByQuestion, setHintsShownByQuestion] = useState<Record<string, number>>({});
  const [solutionOpenByQuestion, setSolutionOpenByQuestion] = useState<Record<string, boolean>>({});
  const [showLatexExport, setShowLatexExport] = useState(false);
  const [copiedLatex, setCopiedLatex] = useState(false);

  // Quiz mode state (first-attempt locked scoring, streak tracking, results summary)
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});
  const [quizStreak, setQuizStreak] = useState(0);
  const [quizBestStreak, setQuizBestStreak] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  // Filtered problems for Practice Mode
  const filteredPracticeProblems = useMemo(() => {
    return PRACTICE_PROBLEMS.filter((p) => {
      const matchCourse =
        lawFilter === 'fractional-exponent'
          ? true
          : courseScope === 'ALL' || p.courseCode === 'MTH1W';
      const matchLaw = lawFilter === 'all' || p.lawId === lawFilter;
      const matchDiff = difficultyFilter === 'all' || p.difficulty === difficultyFilter;
      return matchCourse && matchLaw && matchDiff;
    });
  }, [courseScope, lawFilter, difficultyFilter]);

  // Filtered problems for Quiz Mode
  const quizProblems = useMemo(() => {
    return PRACTICE_PROBLEMS.filter((p) => {
      const matchCourse = courseScope === 'ALL' || p.courseCode === 'MTH1W';
      const matchDiff = difficultyFilter === 'all' || p.difficulty === difficultyFilter;
      const matchFocus =
        quizFocus === 'all'
          ? true
          : Boolean(p.graphVisual) || difficultyFilter === 'Mastery';
      return matchCourse && matchDiff && matchFocus;
    });
  }, [courseScope, difficultyFilter, quizFocus]);

  // Practice stats
  const practiceStats = useMemo(() => {
    const scopeList =
      courseScope === 'ALL' || lawFilter === 'fractional-exponent'
        ? PRACTICE_PROBLEMS
        : PRACTICE_PROBLEMS.filter((p) => p.courseCode === 'MTH1W');
    let answered = 0;
    let correct = 0;
    scopeList.forEach((p) => {
      const choiceId = selectedByQuestion[p.id];
      if (choiceId) {
        answered++;
        const opt = p.options.find((o) => o.id === choiceId);
        if (opt?.isCorrect) correct++;
      }
    });
    return { answered, correct, total: scopeList.length };
  }, [selectedByQuestion, courseScope, lawFilter]);

  // Quiz stats
  const quizStats = useMemo(() => {
    let answered = 0;
    let correct = 0;
    const byLevel: Record<DifficultyLevel, { total: number; correct: number }> = {
      Foundations: { total: 0, correct: 0 },
      'Standard MTH1W': { total: 0, correct: 0 },
      'EQAO Challenge': { total: 0, correct: 0 },
      Mastery: { total: 0, correct: 0 },
    };

    quizProblems.forEach((p) => {
      byLevel[p.difficulty].total++;
      const ansId = quizAnswers[p.id];
      if (ansId) {
        answered++;
        const opt = p.options.find((o) => o.id === ansId);
        if (opt?.isCorrect) {
          correct++;
          byLevel[p.difficulty].correct++;
        }
      }
    });

    const pct = answered > 0 ? Math.round((correct / answered) * 100) : 0;
    return { answered, correct, total: quizProblems.length, pct, byLevel };
  }, [quizProblems, quizAnswers]);

  const safePracticeIndex = Math.min(
    currentIndex,
    Math.max(0, filteredPracticeProblems.length - 1)
  );
  const currentPracticeProblem: PracticeProblem | undefined =
    filteredPracticeProblems[safePracticeIndex];

  const safeQuizIndex = Math.min(quizIndex, Math.max(0, quizProblems.length - 1));
  const currentQuizProblem: PracticeProblem | undefined = quizProblems[safeQuizIndex];

  const selectedPracticeOptId = currentPracticeProblem
    ? selectedByQuestion[currentPracticeProblem.id]
    : undefined;
  const selectedPracticeOpt = currentPracticeProblem?.options.find(
    (o) => o.id === selectedPracticeOptId
  );
  const hintsShown = currentPracticeProblem
    ? hintsShownByQuestion[currentPracticeProblem.id] ?? 0
    : 0;
  const solutionOpen = currentPracticeProblem
    ? Boolean(solutionOpenByQuestion[currentPracticeProblem.id])
    : false;

  const selectedQuizOptId = currentQuizProblem ? quizAnswers[currentQuizProblem.id] : undefined;
  const selectedQuizOpt = currentQuizProblem?.options.find((o) => o.id === selectedQuizOptId);

  const handleQuizAnswer = (problem: PracticeProblem, optionId: string) => {
    // Lock first attempt per question in Quiz Mode for authentic score tracking
    if (quizAnswers[problem.id]) return;
    const opt = problem.options.find((o) => o.id === optionId);
    setQuizAnswers((prev) => ({ ...prev, [problem.id]: optionId }));
    if (opt?.isCorrect) {
      const nextStreak = quizStreak + 1;
      setQuizStreak(nextStreak);
      setQuizBestStreak((best) => Math.max(best, nextStreak));
    } else {
      setQuizStreak(0);
    }
  };

  const handleResetQuiz = (nextDifficulty?: 'all' | DifficultyLevel, nextFocus?: 'graphs' | 'all') => {
    setQuizAnswers({});
    setQuizIndex(0);
    setQuizStreak(0);
    setQuizBestStreak(0);
    setQuizFinished(false);
    if (nextDifficulty !== undefined) setDifficultyFilter(nextDifficulty);
    if (nextFocus !== undefined) setQuizFocus(nextFocus);
  };

  const worksheetLatexBundle = useMemo(() => {
    const source = panelMode === 'quiz' ? quizProblems : filteredPracticeProblems;
    const lines = source.map((p, idx) => `${idx + 1}. ${p.worksheetLatex}`);
    return `% MTH1W Exponent Laws Worksheet (Ontario Grade 9)\n\\begin{enumerate}\n${lines
      .map((l) => `  \\item ${l.replace(/^\d+\.\s*/, '')}`)
      .join('\n')}\n\\end{enumerate}`;
  }, [panelMode, quizProblems, filteredPracticeProblems]);

  const handleCopyLatex = async () => {
    try {
      await navigator.clipboard.writeText(worksheetLatexBundle);
      setCopiedLatex(true);
      setTimeout(() => setCopiedLatex(false), 2000);
    } catch {
      setShowLatexExport(true);
    }
  };

  const handleResetPractice = () => {
    setSelectedByQuestion({});
    setHintsShownByQuestion({});
    setSolutionOpenByQuestion({});
    setCurrentIndex(0);
  };

  return (
    <section
      aria-label="MTH1W practice and quiz studio"
      className="bg-white border border-slate-200 rounded-xl p-6 space-y-6"
    >
      {/* Top Header with Practice Mode vs Quiz Mode Segmented Switcher */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="space-y-1">
          <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
            <span>Ontario MTH1W Assessment Studio</span>
            <span aria-hidden="true">·</span>
            {panelMode === 'quiz' ? (
              <span className="font-mono-tabular text-sky-900 font-semibold">
                Quiz Score: {quizStats.correct} / {quizStats.answered}
                {quizStats.answered > 0 ? ` (${quizStats.pct}%)` : ''}
              </span>
            ) : (
              <span className="font-mono-tabular text-slate-700 font-medium">
                {practiceStats.correct} / {practiceStats.answered} correct ({practiceStats.total} total)
              </span>
            )}
          </div>
          <h2 className="text-xl font-bold text-slate-900">
            {panelMode === 'quiz'
              ? 'Quiz Mode: Graph Transformations & Multi-Law Mastery'
              : 'Practice Problems & Diagnostic Feedback'}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Primary Practice / Quiz Mode Switcher */}
          <div
            role="tablist"
            aria-label="Practice or Quiz mode"
            className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
          >
            <button
              type="button"
              role="tab"
              aria-selected={panelMode === 'practice'}
              onClick={() => setPanelMode('practice')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                panelMode === 'practice'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              Practice Mode
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={panelMode === 'quiz'}
              onClick={() => setPanelMode('quiz')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                panelMode === 'quiz'
                  ? 'bg-sky-600 text-white shadow-xs'
                  : 'text-slate-700 hover:text-slate-950'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
              Quiz Mode
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowLatexExport((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
              showLatexExport
                ? 'bg-sky-50 border-sky-300 text-sky-900'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <FileCode2 className="w-3.5 h-3.5" aria-hidden="true" />
            Teacher LaTeX
          </button>

          {panelMode === 'practice' && practiceStats.answered > 0 && (
            <button
              type="button"
              onClick={handleResetPractice}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Shared Filters Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* Course Scope Toggle */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setCourseScope('MTH1W');
                if (lawFilter === 'fractional-exponent') setLawFilter('all');
                setCurrentIndex(0);
                setQuizIndex(0);
                setQuizFinished(false);
              }}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                courseScope === 'MTH1W' && lawFilter !== 'fractional-exponent'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              MTH1W (Gr. 9 Only)
            </button>
            <button
              type="button"
              onClick={() => {
                setCourseScope('ALL');
                setCurrentIndex(0);
                setQuizIndex(0);
                setQuizFinished(false);
              }}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                courseScope === 'ALL' || lawFilter === 'fractional-exponent'
                  ? 'bg-white text-amber-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              + Gr. 11 MCR3U
            </button>
          </div>

          {panelMode === 'quiz' ? (
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setQuizFocus('graphs');
                  setQuizIndex(0);
                  setQuizFinished(false);
                }}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  quizFocus === 'graphs'
                    ? 'bg-white text-sky-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Graph Transformations
              </button>
              <button
                type="button"
                onClick={() => {
                  setQuizFocus('all');
                  setQuizIndex(0);
                  setQuizFinished(false);
                }}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  quizFocus === 'all'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Full Mixed Quiz
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setLawFilter('all');
                  setCurrentIndex(0);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                  lawFilter === 'all'
                    ? 'bg-slate-900 border-slate-900 text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                All Laws
              </button>
              <button
                type="button"
                onClick={() => {
                  setLawFilter(activeLawId);
                  if (activeLawId === 'fractional-exponent') setCourseScope('ALL');
                  setCurrentIndex(0);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                  lawFilter === activeLawId
                    ? 'bg-sky-600 border-sky-600 text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                Active Law ({LAW_DEFINITIONS.find((l) => l.id === activeLawId)?.shortLabel})
              </button>
            </>
          )}
        </div>

        {/* 4-Tier Difficulty Filter including Mastery */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
          {LEVELS.map((level) => (
            <button
              key={level}
              type="button"
              onClick={() => {
                setDifficultyFilter(level);
                setCurrentIndex(0);
                setQuizIndex(0);
                setQuizFinished(false);
              }}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                difficultyFilter === level
                  ? level === 'Mastery'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {level === 'all' ? 'All Levels' : level}
            </button>
          ))}
        </div>
      </div>

      {/* Mastery Level Descriptor Banner */}
      {difficultyFilter === 'Mastery' && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-sky-700 shrink-0" aria-hidden="true" />
            <span>
              <strong className="text-slate-900">Mastery Level:</strong> Every question combines{' '}
              <strong>multiple exponent laws</strong>, <strong>fractions</strong>, and{' '}
              <strong>more than one base</strong>.
            </span>
          </div>
          <span className="font-mono-tabular text-slate-500">
            {panelMode === 'quiz' ? quizProblems.length : filteredPracticeProblems.length} mastery challenge
            {(panelMode === 'quiz' ? quizProblems.length : filteredPracticeProblems.length) === 1 ? '' : 's'}
          </span>
        </div>
      )}

      {/* Teacher Copy-Ready LaTeX Drawer */}
      {showLatexExport && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Teacher Worksheet Export (Copy-Ready LaTeX)
              </h3>
              <p className="text-xs text-slate-600">
                Contains the {(panelMode === 'quiz' ? quizProblems : filteredPracticeProblems).length} filtered question(s) with answer key.
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyLatex}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
            >
              {copiedLatex ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                  Copied LaTeX
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  Copy LaTeX
                </>
              )}
            </button>
          </div>
          <pre className="text-xs font-mono-tabular bg-white border border-slate-200 rounded-lg p-3 overflow-x-auto text-slate-800 leading-relaxed max-h-48">
            {worksheetLatexBundle}
          </pre>
        </div>
      )}

      {/* ==================== QUIZ MODE ==================== */}
      {panelMode === 'quiz' ? (
        quizProblems.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-8 text-center space-y-2">
            <p className="text-sm font-medium text-slate-800">
              No quiz questions match this filter combination.
            </p>
            <button
              type="button"
              onClick={() => handleResetQuiz('all', 'graphs')}
              className="px-4 py-2 text-xs font-medium text-white bg-sky-600 rounded-lg hover:bg-sky-700 transition-colors cursor-pointer"
            >
              Load All Graph Transformation Quiz Questions
            </button>
          </div>
        ) : quizFinished ? (
          /* Quiz Results Summary Screen */
          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-6 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div className="space-y-1">
                <div className="text-xs font-semibold text-sky-800">Quiz Complete</div>
                <h3 className="text-2xl font-bold text-slate-950 font-mono-tabular">
                  {quizStats.correct} / {quizStats.total} Correct ({quizStats.pct}%)
                </h3>
                <p className="text-sm text-slate-600">
                  {quizStats.pct >= 85
                    ? 'Strong mastery of exponential graph transformations and algebraic laws!'
                    : quizStats.pct >= 60
                    ? 'Solid progress! Review the missed questions below to lock in each exponent law.'
                    : 'Good warm-up—use the interactive graph above to compare expanded forms and try again.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleResetQuiz()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  Retake This Quiz
                </button>
                {difficultyFilter !== 'Mastery' && (
                  <button
                    type="button"
                    onClick={() => handleResetQuiz('Mastery', 'all')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-sky-600 text-white hover:bg-sky-700 transition-colors cursor-pointer"
                  >
                    <Award className="w-3.5 h-3.5" aria-hidden="true" />
                    Try Mastery Level
                  </button>
                )}
              </div>
            </div>

            {/* Level Breakdown */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {(['Foundations', 'Standard MTH1W', 'EQAO Challenge', 'Mastery'] as DifficultyLevel[]).map(
                (lvl) => {
                  const data = quizStats.byLevel[lvl];
                  if (data.total === 0) return null;
                  return (
                    <div
                      key={lvl}
                      className="rounded-lg bg-white border border-slate-200 p-3.5 space-y-1"
                    >
                      <div className="text-xs text-slate-500">{lvl}</div>
                      <div className="text-lg font-bold font-mono-tabular text-slate-900">
                        {data.correct} / {data.total}
                      </div>
                    </div>
                  );
                }
              )}
              <div className="rounded-lg bg-white border border-slate-200 p-3.5 space-y-1">
                <div className="text-xs text-slate-500">Best Streak</div>
                <div className="text-lg font-bold font-mono-tabular text-emerald-800">
                  {quizBestStreak} in a row
                </div>
              </div>
            </div>

            {/* Missed Questions Review */}
            {quizProblems.some((p) => {
              const id = quizAnswers[p.id];
              return !id || !p.options.find((o) => o.id === id)?.isCorrect;
            }) && (
              <div className="space-y-3">
                <h4 className="text-sm font-semibold text-slate-900">Review Missed Questions</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {quizProblems
                    .filter((p) => {
                      const id = quizAnswers[p.id];
                      return !id || !p.options.find((o) => o.id === id)?.isCorrect;
                    })
                    .map((p) => {
                      const correctOpt = p.options.find((o) => o.isCorrect);
                      return (
                        <div
                          key={p.id}
                          className="rounded-lg bg-white border border-slate-200 p-4 space-y-2"
                        >
                          <div className="text-xs text-slate-500">
                            {p.difficulty} · {p.contextTag ?? LAW_DEFINITIONS.find((l) => l.id === p.lawId)?.shortLabel}
                          </div>
                          <p className="text-xs font-medium text-slate-900 leading-relaxed">
                            {p.promptText}
                          </p>
                          {correctOpt && (
                            <div className="text-sm text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-md px-3 py-1.5">
                              <span className="text-xs font-semibold mr-2">Correct:</span>
                              <MathDisplay latex={correctOpt.latex} />
                            </div>
                          )}
                          <p className="text-xs text-slate-600">{correctOpt?.diagnosticFeedback}</p>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Active Quiz Question Interface */
          currentQuizProblem && (
            <div className="space-y-5">
              {/* Live Scoreboard Strip */}
              <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-3 text-slate-700">
                  <span className="font-mono-tabular font-semibold text-slate-950">
                    Question {safeQuizIndex + 1} of {quizProblems.length}
                  </span>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <span className="font-mono-tabular">
                    Score:{' '}
                    <strong className="text-emerald-800">
                      {quizStats.correct} / {quizStats.answered}
                    </strong>
                    {quizStats.answered > 0 && ` (${quizStats.pct}%)`}
                  </span>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-mono-tabular">
                    <Flame
                      className={`w-3.5 h-3.5 ${quizStreak > 0 ? 'text-amber-600' : 'text-slate-400'}`}
                      aria-hidden="true"
                    />
                    Streak: <strong className="text-slate-900">{quizStreak}</strong>
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-slate-600 font-medium">
                    {currentQuizProblem.difficulty}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleResetQuiz()}
                    className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-950 font-medium cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    Restart
                  </button>
                </div>
              </div>

              {/* Quiz Body: Graph Transformation + Algebraic Expression Choices */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {currentQuizProblem.graphVisual && (
                  <div className="lg:col-span-5 space-y-2.5">
                    <MiniGraphCard spec={currentQuizProblem.graphVisual} />
                    {currentQuizProblem.graphPreset && (
                      <button
                        type="button"
                        onClick={() =>
                          onVisualiseOnGraph(
                            currentQuizProblem.graphPreset!.lawId,
                            currentQuizProblem.graphPreset!.params
                          )
                        }
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-700 hover:text-sky-900 cursor-pointer"
                      >
                        <LineChart className="w-3.5 h-3.5" aria-hidden="true" />
                        Open in Main Interactive Graph
                      </button>
                    )}
                  </div>
                )}

                <div
                  className={`${
                    currentQuizProblem.graphVisual ? 'lg:col-span-7' : 'lg:col-span-12'
                  } space-y-4`}
                >
                  <div className="space-y-3">
                    <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                      <span>{currentQuizProblem.courseCode}</span>
                      <span aria-hidden="true">·</span>
                      <span>{currentQuizProblem.difficulty}</span>
                      {currentQuizProblem.contextTag && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-sky-800 font-medium">
                            {currentQuizProblem.contextTag}
                          </span>
                        </>
                      )}
                    </div>

                    <p className="text-base font-semibold text-slate-900 leading-relaxed">
                      {currentQuizProblem.promptText}
                    </p>

                    {currentQuizProblem.promptLatex && (
                      <div className="py-3 px-4 bg-slate-50 border border-slate-200 rounded-lg text-2xl text-slate-950 overflow-x-auto">
                        <MathDisplay latex={currentQuizProblem.promptLatex} displayMode />
                      </div>
                    )}
                  </div>

                  {/* Algebraic Expression Answer Choices */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {currentQuizProblem.options.map((opt, idx) => {
                      const isChosen = selectedQuizOptId === opt.id;
                      const isLocked = Boolean(selectedQuizOpt);
                      const letter = String.fromCharCode(65 + idx);
                      let cls =
                        'border-slate-200 bg-white hover:border-sky-400 hover:bg-sky-50/40 text-slate-900 cursor-pointer';

                      if (isLocked) {
                        if (isChosen && opt.isCorrect) {
                          cls = 'border-emerald-500 bg-emerald-50 text-emerald-950 cursor-default';
                        } else if (isChosen && !opt.isCorrect) {
                          cls = 'border-red-400 bg-red-50 text-red-950 cursor-default';
                        } else if (opt.isCorrect) {
                          cls = 'border-emerald-300 bg-emerald-50/40 text-emerald-950 cursor-default';
                        } else {
                          cls = 'border-slate-200 bg-white opacity-65 text-slate-700 cursor-default';
                        }
                      }

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={isLocked}
                          onClick={() => handleQuizAnswer(currentQuizProblem, opt.id)}
                          className={`flex items-center justify-between gap-3 p-4 rounded-xl border text-left transition-colors ${cls}`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="font-mono-tabular text-xs font-semibold text-slate-500 shrink-0">
                              {letter}.
                            </span>
                            <span className="text-base sm:text-lg overflow-x-auto">
                              <MathDisplay latex={opt.latex} />
                            </span>
                          </div>
                          {isLocked && (isChosen || opt.isCorrect) && (
                            <span className="shrink-0">
                              {opt.isCorrect ? (
                                <CheckCircle2
                                  className="w-5 h-5 text-emerald-600"
                                  aria-hidden="true"
                                />
                              ) : (
                                <XCircle className="w-5 h-5 text-red-600" aria-hidden="true" />
                              )}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Immediate Quiz Feedback + Worked Steps */}
                  {selectedQuizOpt && (
                    <div
                      role="status"
                      className={`rounded-xl border p-4 space-y-3 ${
                        selectedQuizOpt.isCorrect
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                          : 'bg-red-50 border-red-200 text-red-950'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        {selectedQuizOpt.isCorrect ? (
                          <CheckCircle2
                            className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                        ) : (
                          <XCircle
                            className="w-5 h-5 text-red-700 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                        )}
                        <div className="space-y-1">
                          <div className="text-sm font-semibold">
                            {selectedQuizOpt.isCorrect
                              ? 'Correct! Score updated.'
                              : 'Incorrect — here is why'}
                          </div>
                          <p className="text-sm leading-relaxed">
                            {selectedQuizOpt.diagnosticFeedback}
                          </p>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-black/10 space-y-1.5">
                        <div className="text-xs font-semibold opacity-80">Key Steps:</div>
                        {currentQuizProblem.solutionSteps.map((s, i) => (
                          <div key={i} className="text-xs flex flex-wrap items-center gap-2">
                            <span>
                              {i + 1}. {s.text}
                            </span>
                            {s.latex && (
                              <span className="bg-white/90 px-2 py-0.5 rounded border border-black/10 text-slate-900">
                                <MathDisplay latex={s.latex} />
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Quiz Navigation Controls */}
                  <div className="flex items-center justify-between gap-4 pt-1">
                    <button
                      type="button"
                      disabled={safeQuizIndex === 0}
                      onClick={() => setQuizIndex((i) => Math.max(0, i - 1))}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 bg-white text-slate-800 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                      Previous
                    </button>

                    <div className="flex items-center gap-1.5 overflow-x-auto py-1">
                      {quizProblems.map((p, i) => {
                        const ans = quizAnswers[p.id];
                        const isRight = ans && p.options.find((o) => o.id === ans)?.isCorrect;
                        const isActive = i === safeQuizIndex;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setQuizIndex(i)}
                            aria-label={`Quiz question ${i + 1}`}
                            className={`w-8 h-8 rounded-lg font-mono-tabular text-xs font-semibold border transition-colors cursor-pointer shrink-0 ${
                              isActive
                                ? 'bg-sky-600 border-sky-600 text-white'
                                : ans
                                ? isRight
                                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                                  : 'bg-red-50 border-red-300 text-red-900'
                                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {i + 1}
                          </button>
                        );
                      })}
                    </div>

                    {safeQuizIndex >= quizProblems.length - 1 ? (
                      <button
                        type="button"
                        onClick={() => setQuizFinished(true)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Trophy className="w-4 h-4" aria-hidden="true" />
                        View Summary
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          setQuizIndex((i) => Math.min(quizProblems.length - 1, i + 1))
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        Next
                        <ChevronRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )
        )
      ) : /* ==================== PRACTICE MODE ==================== */
      !currentPracticeProblem ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-8 text-center space-y-2">
          <p className="text-sm font-medium text-slate-800">
            No practice problems match this exact filter combination.
          </p>
          <button
            type="button"
            onClick={() => {
              setLawFilter('all');
              setDifficultyFilter('all');
              setCurrentIndex(0);
            }}
            className="px-4 py-2 text-xs font-medium text-white bg-sky-600 rounded-lg hover:bg-sky-700 transition-colors cursor-pointer"
          >
            Show All Practice Problems
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Question & Options Column */}
          <div className="lg:col-span-8 space-y-5">
            <div className="rounded-xl border border-slate-200 bg-slate-50/40 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-tabular font-semibold text-slate-900">
                    Question {safePracticeIndex + 1} of {filteredPracticeProblems.length}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {LAW_DEFINITIONS.find((l) => l.id === currentPracticeProblem.lawId)?.shortLabel}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={
                      currentPracticeProblem.difficulty === 'Mastery'
                        ? 'font-semibold text-slate-900'
                        : ''
                    }
                  >
                    {currentPracticeProblem.difficulty}
                  </span>
                  {currentPracticeProblem.contextTag && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-sky-800 font-medium">
                        {currentPracticeProblem.contextTag}
                      </span>
                    </>
                  )}
                </div>

                {currentPracticeProblem.graphPreset && (
                  <button
                    type="button"
                    onClick={() =>
                      onVisualiseOnGraph(
                        currentPracticeProblem.graphPreset!.lawId,
                        currentPracticeProblem.graphPreset!.params
                      )
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-700 hover:text-sky-900 whitespace-nowrap cursor-pointer"
                  >
                    <LineChart className="w-3.5 h-3.5" aria-hidden="true" />
                    Visualise on Graph
                  </button>
                )}
              </div>

              <p className="text-base font-medium text-slate-900 leading-relaxed">
                {currentPracticeProblem.promptText}
              </p>

              {currentPracticeProblem.graphVisual && (
                <div className="max-w-lg">
                  <MiniGraphCard spec={currentPracticeProblem.graphVisual} />
                </div>
              )}

              {currentPracticeProblem.promptLatex && (
                <div className="py-3 px-4 bg-white border border-slate-200 rounded-lg text-2xl text-slate-900 overflow-x-auto">
                  <MathDisplay latex={currentPracticeProblem.promptLatex} displayMode />
                </div>
              )}

              {/* Answer Choices Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {currentPracticeProblem.options.map((opt, idx) => {
                  const isChosen = selectedPracticeOptId === opt.id;
                  const letter = String.fromCharCode(65 + idx);
                  let cardClass =
                    'border-slate-200 bg-white hover:border-sky-400 hover:bg-sky-50/40 text-slate-900';

                  if (selectedPracticeOpt) {
                    if (isChosen && opt.isCorrect) {
                      cardClass = 'border-emerald-500 bg-emerald-50 text-emerald-950';
                    } else if (isChosen && !opt.isCorrect) {
                      cardClass = 'border-red-400 bg-red-50 text-red-950';
                    } else if (opt.isCorrect) {
                      cardClass = 'border-emerald-300 bg-emerald-50/40 text-emerald-950';
                    } else {
                      cardClass = 'border-slate-200 bg-white opacity-70 text-slate-700';
                    }
                  }

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setSelectedByQuestion((prev) => ({
                          ...prev,
                          [currentPracticeProblem.id]: opt.id,
                        }))
                      }
                      className={`flex items-center justify-between gap-3 p-4 rounded-xl border text-left transition-colors cursor-pointer ${cardClass}`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono-tabular text-xs font-semibold text-slate-500 shrink-0">
                          {letter}.
                        </span>
                        <span className="text-base sm:text-lg overflow-x-auto">
                          <MathDisplay latex={opt.latex} />
                        </span>
                      </div>
                      {selectedPracticeOpt && isChosen && (
                        <span className="shrink-0">
                          {opt.isCorrect ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-600" aria-hidden="true" />
                          ) : (
                            <XCircle className="w-5 h-5 text-red-600" aria-hidden="true" />
                          )}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Immediate Constructive Formative Feedback */}
              {selectedPracticeOpt && (
                <div
                  role="status"
                  className={`rounded-lg border p-4 flex items-start gap-3 ${
                    selectedPracticeOpt.isCorrect
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                      : 'bg-red-50 border-red-200 text-red-950'
                  }`}
                >
                  {selectedPracticeOpt.isCorrect ? (
                    <CheckCircle2
                      className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                  ) : (
                    <XCircle
                      className="w-5 h-5 text-red-700 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                  )}
                  <div className="space-y-1">
                    <div className="text-sm font-semibold">
                      {selectedPracticeOpt.isCorrect
                        ? 'Correct'
                        : 'Not quite — try reviewing this step'}
                    </div>
                    <p className="text-sm leading-relaxed">
                      {selectedPracticeOpt.diagnosticFeedback}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Pagination Footer */}
            <div className="flex items-center justify-between gap-4">
              <button
                type="button"
                disabled={safePracticeIndex === 0}
                onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 bg-white text-slate-800 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                Previous
              </button>

              <div className="flex items-center gap-1.5 overflow-x-auto py-1">
                {filteredPracticeProblems.map((p, i) => {
                  const ans = selectedByQuestion[p.id];
                  const isRight = ans && p.options.find((o) => o.id === ans)?.isCorrect;
                  const isActive = i === safePracticeIndex;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setCurrentIndex(i)}
                      aria-label={`Go to question ${i + 1}`}
                      className={`w-8 h-8 rounded-lg font-mono-tabular text-xs font-semibold border transition-colors cursor-pointer shrink-0 ${
                        isActive
                          ? 'bg-sky-600 border-sky-600 text-white'
                          : ans
                          ? isRight
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                            : 'bg-red-50 border-red-300 text-red-900'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {i + 1}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={safePracticeIndex >= filteredPracticeProblems.length - 1}
                onClick={() =>
                  setCurrentIndex((i) => Math.min(filteredPracticeProblems.length - 1, i + 1))
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                Next
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Scaffolding Hints & Worked Solution Column */}
          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                  <Lightbulb className="w-4 h-4 text-amber-600" aria-hidden="true" />
                  Step-by-Step Scaffolding
                </h3>
                <span className="text-xs text-slate-500 font-mono-tabular">
                  {hintsShown}/{currentPracticeProblem.hints.length} hints
                </span>
              </div>

              {hintsShown > 0 ? (
                <ol className="space-y-2 list-decimal list-inside text-xs text-slate-700 leading-relaxed">
                  {currentPracticeProblem.hints.slice(0, hintsShown).map((h, i) => (
                    <li key={i} className="rounded-md bg-white border border-slate-200/80 p-2.5">
                      {h}
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-xs text-slate-600 leading-relaxed">
                  Need a nudge? Reveal one hint at a time before checking the complete worked solution.
                </p>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                {hintsShown < currentPracticeProblem.hints.length && (
                  <button
                    type="button"
                    onClick={() =>
                      setHintsShownByQuestion((prev) => ({
                        ...prev,
                        [currentPracticeProblem.id]: hintsShown + 1,
                      }))
                    }
                    className="px-3 py-1.5 text-xs font-medium rounded-lg border border-amber-300 bg-amber-50 text-amber-950 hover:bg-amber-100 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Show Hint {hintsShown + 1}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    setSolutionOpenByQuestion((prev) => ({
                      ...prev,
                      [currentPracticeProblem.id]: !solutionOpen,
                    }))
                  }
                  className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap cursor-pointer"
                >
                  {solutionOpen ? 'Hide Worked Solution' : 'Show Worked Solution'}
                </button>
              </div>
            </div>

            {solutionOpen && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-3">
                <h3 className="text-sm font-semibold text-emerald-950">Worked Solution</h3>
                <div className="space-y-2.5">
                  {currentPracticeProblem.solutionSteps.map((s, idx) => (
                    <div key={idx} className="text-xs text-slate-800 space-y-1">
                      <p className="font-medium">
                        {idx + 1}. {s.text}
                      </p>
                      {s.latex && (
                        <div className="bg-white rounded-md border border-emerald-200/70 px-3 py-2 text-sm overflow-x-auto">
                          <MathDisplay latex={s.latex} />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
