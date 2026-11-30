import React, { useMemo, useRef, useState } from 'react';
import { ZoomIn, ZoomOut, Maximize2, Layers, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { ComputedLawModel, LawParams } from '../types/exponents';
import { formatBasePlain, formatNumberClean, safeRealPower } from '../utils/mathEngine';
import { MathDisplay } from './MathDisplay';

interface InteractiveGraphProps {
  model: ComputedLawModel;
  params: LawParams;
  showMistakes: boolean;
  highlightedX: number | null;
  onSelectX?: (x: number) => void;
}

const SVG_WIDTH = 720;
const SVG_HEIGHT = 420;
const PAD = { top: 34, right: 32, bottom: 48, left: 56 };
const PLOT_W = SVG_WIDTH - PAD.left - PAD.right;
const PLOT_H = SVG_HEIGHT - PAD.top - PAD.bottom;

function niceStep(range: number, maxTicks = 6): number {
  if (range <= 0 || !Number.isFinite(range)) return 1;
  const rough = range / maxTicks;
  const mag = Math.pow(10, Math.floor(Math.log10(rough)));
  const norm = rough / mag;
  if (norm < 1.5) return 1 * mag;
  if (norm < 3) return 2 * mag;
  if (norm < 7) return 5 * mag;
  return 10 * mag;
}

export const InteractiveGraph: React.FC<InteractiveGraphProps> = ({
  model,
  params,
  showMistakes,
  highlightedX,
  onSelectX,
}) => {
  const [zoomScale, setZoomScale] = useState(1);
  const [showCompare, setShowCompare] = useState(false);
  const [hoverX, setHoverX] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const compareActive = showCompare || model.showComparisonCurves;

  // Compute view bounds incorporating zoomScale and optional mistake point
  const bounds = useMemo(() => {
    let xMin = model.suggestedXMin;
    let xMax = model.suggestedXMax;
    let yMin = model.suggestedYMin;
    let yMax = model.suggestedYMax;

    if (showMistakes) {
      model.liveMistakes.forEach((m) => {
        if (m.mistakePoint) {
          xMin = Math.min(xMin, m.mistakePoint.x - 0.8);
          xMax = Math.max(xMax, m.mistakePoint.x + 0.8);
          if (Math.abs(m.mistakePoint.y) < 1500) {
            yMin = Math.min(yMin, m.mistakePoint.y * 1.18);
            yMax = Math.max(yMax, m.mistakePoint.y * 1.18);
          }
        }
      });
    }

    const cx = (xMin + xMax) / 2;
    const halfX = Math.max(2, ((xMax - xMin) / 2) / zoomScale);
    const cy = (yMin + yMax) / 2;
    const halfY = Math.max(2.5, ((yMax - yMin) / 2) / zoomScale);

    // Keep x-axis visible nicely when possible
    let finalYMin = cy - halfY;
    let finalYMax = cy + halfY;
    if (yMin >= -3 && yMax > 0 && zoomScale === 1) {
      finalYMin = Math.min(-1, yMin);
      finalYMax = Math.max(4, yMax);
    }

    return {
      xMin: Math.max(-10, cx - halfX),
      xMax: Math.min(12, cx + halfX),
      yMin: finalYMin,
      yMax: finalYMax,
    };
  }, [model, zoomScale, showMistakes]);

  const toSvgX = (x: number) =>
    PAD.left + ((x - bounds.xMin) / (bounds.xMax - bounds.xMin)) * PLOT_W;

  const toSvgY = (y: number) =>
    PAD.top + PLOT_H - ((y - bounds.yMin) / (bounds.yMax - bounds.yMin)) * PLOT_H;

  const fromSvgX = (px: number) =>
    bounds.xMin + ((px - PAD.left) / PLOT_W) * (bounds.xMax - bounds.xMin);

  // Build tick arrays
  const xTicks = useMemo(() => {
    const step =
      model.lawId === 'fractional-exponent' && bounds.xMax - bounds.xMin <= 4.5
        ? 0.5
        : niceStep(bounds.xMax - bounds.xMin, 8);
    const start = Math.ceil(bounds.xMin / step) * step;
    const arr: number[] = [];
    for (let v = start; v <= bounds.xMax + 1e-6; v += step) {
      arr.push(Number(v.toFixed(4)));
    }
    return arr;
  }, [bounds.xMin, bounds.xMax, model.lawId]);

  const yTicks = useMemo(() => {
    const step = niceStep(bounds.yMax - bounds.yMin, 6);
    const start = Math.ceil(bounds.yMin / step) * step;
    const arr: number[] = [];
    for (let v = start; v <= bounds.yMax + 1e-6; v += step) {
      arr.push(Number(v.toFixed(4)));
    }
    return arr;
  }, [bounds.yMin, bounds.yMax]);

  // Generate smooth SVG path for y = base^x (when base > 0)
  const buildCurvePath = (b: number): string => {
    if (b <= 0) return '';
    const samples = 220;
    const parts: string[] = [];
    let drawing = false;
    for (let i = 0; i <= samples; i++) {
      const x = bounds.xMin + (i / samples) * (bounds.xMax - bounds.xMin);
      const y = Math.pow(b, x);
      if (!Number.isFinite(y) || y > bounds.yMax * 1.4 || y < bounds.yMin - (bounds.yMax - bounds.yMin) * 0.2) {
        drawing = false;
        continue;
      }
      const sx = toSvgX(x);
      const sy = toSvgY(y);
      parts.push(`${drawing ? 'L' : 'M'} ${sx.toFixed(2)} ${sy.toFixed(2)}`);
      drawing = true;
    }
    return parts.join(' ');
  };

  const bracketComp = model.bracketComparison;

  const mainCurvePath = useMemo(() => {
    if (bracketComp) {
      // Plot y = -(absBase^x) smoothly below the x-axis
      const b = bracketComp.absBase;
      if (b <= 0) return '';
      const samples = 220;
      const parts: string[] = [];
      let drawing = false;
      for (let i = 0; i <= samples; i++) {
        const x = bounds.xMin + (i / samples) * (bounds.xMax - bounds.xMin);
        const y = -Math.pow(b, x);
        if (!Number.isFinite(y) || y > bounds.yMax * 1.4 || y < bounds.yMin * 1.4) {
          drawing = false;
          continue;
        }
        const sx = toSvgX(x);
        const sy = toSvgY(y);
        parts.push(`${drawing ? 'L' : 'M'} ${sx.toFixed(2)} ${sy.toFixed(2)}`);
        drawing = true;
      }
      return parts.join(' ');
    }
    return buildCurvePath(params.base);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.base, bounds, bracketComp]);

  // Discrete points for negative bases (or (-b)^x in bracketComparison mode)
  const negativeBasePoints = useMemo(() => {
    const targetBase = bracketComp ? -bracketComp.absBase : params.base;
    if (targetBase >= 0) return [];
    const pts: { x: number; y: number }[] = [];
    for (let x = Math.ceil(bounds.xMin); x <= Math.floor(bounds.xMax); x++) {
      const y = safeRealPower(targetBase, x);
      if (y !== null && y >= bounds.yMin && y <= bounds.yMax) {
        pts.push({ x, y });
      }
    }
    return pts;
  }, [params.base, bounds, bracketComp]);

  // Comparison ghost curves for Zero Exponent or Compare Bases mode
  const comparisonCurves = useMemo(() => {
    if (!compareActive) return [];
    const candidates = [
      { b: 2, label: 'y = 2ˣ', stroke: '#94A3B8' },
      { b: 3, label: 'y = 3ˣ', stroke: '#CBD5E1' },
      { b: 0.5, label: 'y = (1/2)ˣ', stroke: '#94A3B8' },
    ].filter((c) => Math.abs(c.b - params.base) > 0.05);

    return candidates.map((c) => ({
      ...c,
      path: buildCurvePath(c.b),
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compareActive, params.base, bounds]);

  // Fractional step lattice points between 0 and 1
  const fractionalStepPoints = useMemo(() => {
    if (model.lawId !== 'fractional-exponent' || params.base <= 0) return [];
    const q = Math.max(2, Math.round(params.n));
    const pts: { x: number; y: number; k: number }[] = [];
    for (let k = 0; k <= q; k++) {
      const x = k / q;
      const y = Math.pow(params.base, x);
      if (Number.isFinite(y) && y >= bounds.yMin && y <= bounds.yMax) {
        pts.push({ x, y, k });
      }
    }
    return pts;
  }, [model.lawId, params.base, params.n, bounds]);

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const scaleX = SVG_WIDTH / rect.width;
    const px = (e.clientX - rect.left) * scaleX;
    if (px < PAD.left || px > SVG_WIDTH - PAD.right) {
      setHoverX(null);
      return;
    }
    const rawX = fromSvgX(px);
    // Snap softly to nearest 0.25 if close, or exact integer for negative base / brackets comparison
    if (params.base < 0 || bracketComp) {
      setHoverX(Math.round(rawX));
    } else if (model.lawId === 'fractional-exponent') {
      const q = Math.max(2, Math.round(params.n));
      const snapped = Math.round(rawX * q) / q;
      setHoverX(Math.abs(snapped - rawX) < 0.09 ? snapped : Number(rawX.toFixed(2)));
    } else {
      const nearestInt = Math.round(rawX);
      setHoverX(Math.abs(nearestInt - rawX) < 0.12 ? nearestInt : Number(rawX.toFixed(2)));
    }
  };

  const activeInspectX = hoverX ?? highlightedX;
  const activeInspectY =
    activeInspectX !== null
      ? bracketComp
        ? safeRealPower(-bracketComp.absBase, activeInspectX)
        : safeRealPower(params.base, activeInspectX)
      : null;
  const activeInspectNoBracketY =
    activeInspectX !== null && bracketComp
      ? (() => {
          const v = safeRealPower(bracketComp.absBase, activeInspectX);
          return v !== null ? -v : null;
        })()
      : null;

  const axisXPos = Math.min(Math.max(toSvgX(0), PAD.left), SVG_WIDTH - PAD.right);
  const axisYPos = Math.min(Math.max(toSvgY(0), PAD.top), SVG_HEIGHT - PAD.bottom);

  const mistakeWithPoint = showMistakes
    ? model.liveMistakes.find((m) => m.mistakePoint !== undefined)
    : undefined;
  const resultMarker = model.markers.find((m) => m.role === 'result');

  const curveFormulaLatex = bracketComp
    ? `y = (${bracketComp.absBase === 0.5 ? '-\\frac{1}{2}' : `-${bracketComp.absBase}`})^{x} \\;\\text{ vs. }\\; y = -${bracketComp.absBase === 0.5 ? '\\left(\\frac{1}{2}\\right)' : bracketComp.absBase}^{x}`
    : `y = ${params.base === 0.5 ? '\\left(\\frac{1}{2}\\right)' : params.base < 0 ? `(${params.base})` : params.base}^{x}`;

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      {/* Graph Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 bg-slate-50/70">
        <div className="flex items-center gap-3 min-w-0">
          <h2 className="text-sm font-semibold text-slate-900 whitespace-nowrap">
            Interactive Graph
          </h2>
          <span className="text-slate-300" aria-hidden="true">·</span>
          <span className="text-sm text-sky-800 font-medium">
            <MathDisplay latex={curveFormulaLatex} />
          </span>
          {params.base < 0 && (
            <>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">·</span>
              <span className="text-xs text-amber-800 hidden sm:inline">
                Integer exponents only (negative base)
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowCompare((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              compareActive
                ? 'bg-sky-50 border-sky-300 text-sky-900'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
            title="Overlay reference curves y = 2ˣ, 3ˣ, (1/2)ˣ"
          >
            <Layers className="w-3.5 h-3.5" aria-hidden="true" />
            Compare Bases
          </button>
          <button
            type="button"
            onClick={() => setZoomScale((z) => Math.min(3, Number((z * 1.25).toFixed(2))))}
            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            aria-label="Zoom in graph"
            title="Zoom in"
          >
            <ZoomIn className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setZoomScale((z) => Math.max(0.45, Number((z / 1.25).toFixed(2))))}
            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            aria-label="Zoom out graph"
            title="Zoom out"
          >
            <ZoomOut className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setZoomScale(1)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Reset graph view to auto-fit"
          >
            <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
            Auto-Fit
          </button>
        </div>
      </div>

      {/* Main SVG Plot Canvas */}
      <div className="relative bg-white">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
          className="w-full h-auto block select-none touch-none"
          role="img"
          aria-label={`Interactive graph of y equals ${formatBasePlain(params.base)} to the power of x`}
          onPointerMove={handlePointerMove}
          onPointerLeave={() => setHoverX(null)}
          onClick={() => {
            if (hoverX !== null && onSelectX) {
              onSelectX(hoverX);
            }
          }}
        >
          <defs>
            <clipPath id="exp-plot-clip">
              <rect x={PAD.left} y={PAD.top} width={PLOT_W} height={PLOT_H} />
            </clipPath>
            <marker
              id="arrow-emerald"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#059669" />
            </marker>
            <marker
              id="arrow-amber"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#D97706" />
            </marker>
          </defs>

          {/* Subtle Plot Background */}
          <rect
            x={PAD.left}
            y={PAD.top}
            width={PLOT_W}
            height={PLOT_H}
            fill="#F8FAFC"
            rx="4"
          />

          {/* Gridlines */}
          <g stroke="#E2E8F0" strokeWidth="1">
            {xTicks.map((tx) => {
              const sx = toSvgX(tx);
              return (
                <line key={`gx-${tx}`} x1={sx} y1={PAD.top} x2={sx} y2={SVG_HEIGHT - PAD.bottom} />
              );
            })}
            {yTicks.map((ty) => {
              const sy = toSvgY(ty);
              return (
                <line key={`gy-${ty}`} x1={PAD.left} y1={sy} x2={SVG_WIDTH - PAD.right} y2={sy} />
              );
            })}
          </g>

          {/* Horizontal Asymptote y = 0 for positive bases */}
          {model.showAsymptote && bounds.yMin <= 0 && bounds.yMax >= 0 && (
            <g>
              <line
                x1={PAD.left}
                y1={toSvgY(0)}
                x2={SVG_WIDTH - PAD.right}
                y2={toSvgY(0)}
                stroke="#0284C7"
                strokeWidth="1.5"
                strokeDasharray="6 5"
                opacity="0.55"
              />
              <text
                x={PAD.left + 8}
                y={toSvgY(0) - 6}
                fill="#0369A1"
                fontSize="11"
                fontWeight="600"
                fontFamily="IBM Plex Mono, monospace"
              >
                Asymptote y = 0 (never negative)
              </text>
            </g>
          )}

          {/* Coordinate Axes */}
          <g stroke="#334155" strokeWidth="1.75">
            {bounds.yMin <= 0 && bounds.yMax >= 0 && (
              <line x1={PAD.left} y1={axisYPos} x2={SVG_WIDTH - PAD.right} y2={axisYPos} />
            )}
            {bounds.xMin <= 0 && bounds.xMax >= 0 && (
              <line x1={axisXPos} y1={PAD.top} x2={axisXPos} y2={SVG_HEIGHT - PAD.bottom} />
            )}
          </g>

          {/* Axis Labels & Ticks */}
          <g fontFamily="IBM Plex Mono, monospace" fontSize="11" fill="#475569">
            {xTicks.map((tx) => {
              const sx = toSvgX(tx);
              return (
                <g key={`tx-${tx}`}>
                  <line
                    x1={sx}
                    y1={SVG_HEIGHT - PAD.bottom}
                    x2={sx}
                    y2={SVG_HEIGHT - PAD.bottom + 5}
                    stroke="#64748B"
                  />
                  <text x={sx} y={SVG_HEIGHT - PAD.bottom + 18} textAnchor="middle">
                    {formatNumberClean(tx)}
                  </text>
                </g>
              );
            })}
            {yTicks.map((ty) => {
              const sy = toSvgY(ty);
              return (
                <g key={`ty-${ty}`}>
                  <line x1={PAD.left - 5} y1={sy} x2={PAD.left} y2={sy} stroke="#64748B" />
                  <text x={PAD.left - 9} y={sy + 4} textAnchor="end">
                    {Math.abs(ty) >= 1000 ? `${(ty / 1000).toFixed(1)}k` : formatNumberClean(ty)}
                  </text>
                </g>
              );
            })}
            <text
              x={SVG_WIDTH - PAD.right}
              y={SVG_HEIGHT - 10}
              textAnchor="end"
              fill="#0F172A"
              fontWeight="600"
              fontFamily="DM Sans, sans-serif"
              fontSize="12"
            >
              Exponent (x)
            </text>
            <text
              x={PAD.left + 4}
              y={PAD.top - 12}
              textAnchor="start"
              fill="#0F172A"
              fontWeight="600"
              fontFamily="DM Sans, sans-serif"
              fontSize="12"
            >
              Value (y = bˣ)
            </text>
          </g>

          {/* Clipped Plot Area */}
          <g clipPath="url(#exp-plot-clip)">
            {/* Comparison Ghost Curves */}
            {comparisonCurves.map((c) => (
              <path
                key={c.label}
                d={c.path}
                fill="none"
                stroke={c.stroke}
                strokeWidth="1.75"
                strokeDasharray="5 4"
                opacity="0.85"
              />
            ))}

            {/* Fractional Equal-Factor Subdivision Guides */}
            {fractionalStepPoints.map((pt) => {
              const sx = toSvgX(pt.x);
              const sy = toSvgY(pt.y);
              return (
                <g key={`frac-sub-${pt.k}`}>
                  <line
                    x1={sx}
                    y1={axisYPos}
                    x2={sx}
                    y2={sy}
                    stroke="#D97706"
                    strokeWidth="1.25"
                    strokeDasharray="3 3"
                    opacity="0.7"
                  />
                  <circle cx={sx} cy={sy} r="3.5" fill="#D97706" />
                </g>
              );
            })}

            {/* Primary Exponential Curve (b > 0, or y = -(b^x) in bracket comparison mode) */}
            {mainCurvePath && (
              <path
                d={mainCurvePath}
                fill="none"
                stroke={bracketComp ? '#D97706' : '#0284C7'}
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Alternating guide path for (-b)^x in bracket comparison mode */}
            {bracketComp && negativeBasePoints.length > 1 && (
              <path
                d={negativeBasePoints
                  .map(
                    (pt, idx) =>
                      `${idx === 0 ? 'M' : 'L'} ${toSvgX(pt.x).toFixed(2)} ${toSvgY(pt.y).toFixed(2)}`
                  )
                  .join(' ')}
                fill="none"
                stroke="#059669"
                strokeWidth="1.5"
                strokeDasharray="4 4"
                opacity="0.65"
              />
            )}

            {/* Vertical difference connector between (-b)^m and -b^m when even exponent */}
            {bracketComp &&
              !bracketComp.sameResult &&
              bracketComp.withValue !== null &&
              bracketComp.withoutValue !== null && (
                <line
                  x1={toSvgX(bracketComp.exp)}
                  y1={toSvgY(bracketComp.withValue)}
                  x2={toSvgX(bracketComp.exp)}
                  y2={toSvgY(bracketComp.withoutValue)}
                  stroke="#0F172A"
                  strokeWidth="1.75"
                  strokeDasharray="4 3"
                  opacity="0.7"
                />
              )}

            {/* Discrete Lattice Points for Negative Base (or (-b)^x in brackets mode) */}
            {negativeBasePoints.map((pt) => (
              <circle
                key={`neg-pt-${pt.x}`}
                cx={toSvgX(pt.x)}
                cy={toSvgY(pt.y)}
                r={bracketComp ? '5' : '4.5'}
                fill={bracketComp ? '#059669' : '#0284C7'}
                stroke="#FFFFFF"
                strokeWidth="1.75"
              />
            ))}

            {/* Exponent Transformation Arcs near x-axis */}
            {model.arcs.map((arc, i) => {
              const x1 = toSvgX(arc.fromX);
              const x2 = toSvgX(arc.toX);
              if (Math.abs(x2 - x1) < 12) return null;
              const baseY = Math.min(axisYPos, SVG_HEIGHT - PAD.bottom - 14);
              const midX = (x1 + x2) / 2;
              const arcPeak = baseY - 26 - i * 16;
              const strokeColor = arc.color === 'amber' ? '#D97706' : '#059669';
              const markerId = arc.color === 'amber' ? 'url(#arrow-amber)' : 'url(#arrow-emerald)';
              return (
                <g key={`arc-${i}`}>
                  <path
                    d={`M ${x1} ${baseY - 4} Q ${midX} ${arcPeak} ${x2} ${baseY - 4}`}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth="2"
                    markerEnd={markerId}
                  />
                  <rect
                    x={midX - 36}
                    y={arcPeak - 9}
                    width="72"
                    height="18"
                    rx="4"
                    fill="#FFFFFF"
                    stroke={strokeColor}
                    strokeWidth="1"
                  />
                  <text
                    x={midX}
                    y={arcPeak + 3.5}
                    textAnchor="middle"
                    fill={strokeColor}
                    fontSize="10.5"
                    fontWeight="600"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {arc.label}
                  </text>
                </g>
              );
            })}

            {/* Hover / Table Row Crosshair */}
            {activeInspectX !== null && activeInspectY !== null && Number.isFinite(activeInspectY) && (
              <g pointerEvents="none">
                <line
                  x1={toSvgX(activeInspectX)}
                  y1={PAD.top}
                  x2={toSvgX(activeInspectX)}
                  y2={SVG_HEIGHT - PAD.bottom}
                  stroke="#64748B"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
                {activeInspectY >= bounds.yMin && activeInspectY <= bounds.yMax && (
                  <>
                    <line
                      x1={PAD.left}
                      y1={toSvgY(activeInspectY)}
                      x2={SVG_WIDTH - PAD.right}
                      y2={toSvgY(activeInspectY)}
                      stroke="#64748B"
                      strokeWidth="1"
                      strokeDasharray="4 4"
                    />
                    <circle
                      cx={toSvgX(activeInspectX)}
                      cy={toSvgY(activeInspectY)}
                      r="5.5"
                      fill="#0F172A"
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    />
                  </>
                )}
              </g>
            )}

            {/* Common Mistake Comparison Overlay (when Mistakes Toggle is ON) */}
            {mistakeWithPoint?.mistakePoint && (
              <g>
                {resultMarker && (
                  <line
                    x1={toSvgX(resultMarker.x)}
                    y1={toSvgY(resultMarker.y)}
                    x2={toSvgX(mistakeWithPoint.mistakePoint.x)}
                    y2={toSvgY(mistakeWithPoint.mistakePoint.y)}
                    stroke="#DC2626"
                    strokeWidth="1.75"
                    strokeDasharray="5 4"
                  />
                )}
                <circle
                  cx={toSvgX(mistakeWithPoint.mistakePoint.x)}
                  cy={toSvgY(mistakeWithPoint.mistakePoint.y)}
                  r="8"
                  fill="#FEE2E2"
                  stroke="#DC2626"
                  strokeWidth="2.5"
                />
                <text
                  x={toSvgX(mistakeWithPoint.mistakePoint.x)}
                  y={toSvgY(mistakeWithPoint.mistakePoint.y) + 3.5}
                  textAnchor="middle"
                  fill="#DC2626"
                  fontSize="10"
                  fontWeight="700"
                >
                  ✕
                </text>
                <g
                  transform={`translate(${Math.min(
                    Math.max(toSvgX(mistakeWithPoint.mistakePoint.x) + 12, PAD.left + 8),
                    SVG_WIDTH - PAD.right - 175
                  )}, ${Math.min(
                    Math.max(toSvgY(mistakeWithPoint.mistakePoint.y) - 14, PAD.top + 8),
                    SVG_HEIGHT - PAD.bottom - 28
                  )})`}
                >
                  <rect
                    x="0"
                    y="0"
                    width="168"
                    height="24"
                    rx="5"
                    fill="#FEF2F2"
                    stroke="#DC2626"
                    strokeWidth="1.25"
                  />
                  <text
                    x="8"
                    y="15.5"
                    fill="#991B1B"
                    fontSize="10.5"
                    fontWeight="600"
                    fontFamily="DM Sans, sans-serif"
                  >
                    {mistakeWithPoint.mistakePoint.label}
                  </text>
                </g>
              </g>
            )}

            {/* Key Law Markers */}
            {model.markers.map((marker) => {
              if (!Number.isFinite(marker.y)) return null;
              const sx = toSvgX(marker.x);
              const sy = toSvgY(marker.y);
              if (sy < PAD.top - 12 || sy > SVG_HEIGHT - PAD.bottom + 12) return null;

              const isResult = marker.role === 'result';
              const isInput = marker.role === 'input';
              const fill = isResult ? '#059669' : isInput ? '#0284C7' : '#D97706';
              const r = isResult ? 7 : 5.5;

              const labelRight = sx < SVG_WIDTH - PAD.right - 145;
              const labelX = labelRight ? sx + 11 : sx - 11;
              const anchor = labelRight ? 'start' : 'end';
              const labelY = sy < PAD.top + 26 ? sy + 18 : sy - 10;

              return (
                <g key={marker.id}>
                  {/* Vertical drop guide */}
                  <line
                    x1={sx}
                    y1={axisYPos}
                    x2={sx}
                    y2={sy}
                    stroke={fill}
                    strokeWidth={isResult ? '1.5' : '1'}
                    strokeDasharray="3 3"
                    opacity="0.65"
                  />
                  {isResult && (
                    <circle cx={sx} cy={sy} r="13" fill="#059669" opacity="0.16" />
                  )}
                  <circle
                    cx={sx}
                    cy={sy}
                    r={r}
                    fill={fill}
                    stroke="#FFFFFF"
                    strokeWidth="2.2"
                  />
                  <text
                    x={labelX}
                    y={labelY}
                    textAnchor={anchor}
                    fill="#0F172A"
                    fontSize="11.5"
                    fontWeight={isResult ? '700' : '600'}
                    fontFamily="IBM Plex Mono, monospace"
                    paintOrder="stroke"
                    stroke="#FFFFFF"
                    strokeWidth="4"
                    strokeLinejoin="round"
                  >
                    ({formatNumberClean(marker.x)}, {formatNumberClean(marker.y)})
                  </text>
                </g>
              );
            })}
          </g>
        </svg>

        {/* Live Coordinate Readout Overlay (Top-Right inside plot) */}
        <div className="absolute top-3 right-3 bg-white/95 backdrop-blur-xs border border-slate-200 rounded-lg px-3 py-1.5 text-xs shadow-xs pointer-events-none">
          {activeInspectX !== null && activeInspectY !== null ? (
            bracketComp && activeInspectNoBracketY !== null ? (
              <div className="font-mono-tabular text-slate-800 flex flex-wrap items-center gap-2">
                <span className="font-semibold text-slate-900">x = {formatNumberClean(activeInspectX)}</span>
                <span className="text-slate-300">|</span>
                <span className="font-semibold text-emerald-800">
                  (−b)ˣ = {formatNumberClean(activeInspectY)}
                </span>
                <span className="text-slate-300">|</span>
                <span className="font-semibold text-amber-800">
                  −bˣ = {formatNumberClean(activeInspectNoBracketY)}
                </span>
              </div>
            ) : (
              <div className="font-mono-tabular text-slate-800 flex items-center gap-2">
                <span className="text-slate-500">Point:</span>
                <span className="font-semibold text-sky-900">
                  x = {formatNumberClean(activeInspectX)}
                </span>
                <span className="text-slate-300">|</span>
                <span className="font-semibold text-emerald-800">
                  y = {formatNumberClean(activeInspectY)}
                </span>
              </div>
            )
          ) : (
            <span className="text-slate-500">
              {bracketComp ? 'Hover integers to compare (−b)ˣ vs −bˣ' : 'Hover over curve to inspect (x, bˣ)'}
            </span>
          )}
        </div>
      </div>

      {/* Graph Legend & Conceptual Insight Strip */}
      <div className="px-4 py-2.5 border-t border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-4">
          {bracketComp ? (
            <>
              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-900">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                With Brackets: (−{formatBasePlain(bracketComp.absBase)})ˣ (alternates signs)
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-amber-900">
                <span className="w-3 h-0.5 bg-amber-600 inline-block" aria-hidden="true" />
                No Brackets: −{formatBasePlain(bracketComp.absBase)}ˣ (always negative)
              </span>
            </>
          ) : (
            <>
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                Result Point
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-700">
                <span className="w-3 h-0.5 bg-sky-600 inline-block" aria-hidden="true" />
                Curve y = {formatBasePlain(params.base)}ˣ
              </span>
            </>
          )}
          {compareActive && (
            <span className="inline-flex items-center gap-1.5 text-slate-600">
              <span className="w-3 h-0.5 border-t border-dashed border-slate-500 inline-block" aria-hidden="true" />
              Comparison Bases (2ˣ, 3ˣ, (1/2)ˣ)
            </span>
          )}
          {showMistakes && mistakeWithPoint?.mistakePoint && (
            <span className="inline-flex items-center gap-1.5 font-semibold text-red-700">
              <AlertTriangle className="w-3.5 h-3.5 text-red-600" aria-hidden="true" />
              Common Mistake Trap Plotted
            </span>
          )}
        </div>
        <span className="text-slate-500">
          {model.isUndefined
            ? 'Undefined for current base & exponent'
            : `Result at x = ${formatNumberClean(model.resultExponent)}`}
        </span>
      </div>
    </div>
  );
};
