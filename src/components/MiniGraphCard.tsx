import React from 'react';
import { GraphVisualSpec } from '../types/exponents';
import { formatNumberClean } from '../utils/mathEngine';

interface MiniGraphCardProps {
  spec: GraphVisualSpec;
}

const W = 440;
const H = 240;
const PAD = { top: 22, right: 20, bottom: 32, left: 42 };
const PW = W - PAD.left - PAD.right;
const PH = H - PAD.top - PAD.bottom;

export const MiniGraphCard: React.FC<MiniGraphCardProps> = ({ spec }) => {
  const bounds = (() => {
    switch (spec.type) {
      case 'power-scale':
        return { xMin: -1, xMax: 7, yMin: -6, yMax: 72 };
      case 'reflect-below':
        return { xMin: -2, xMax: 3.5, yMin: -10, yMax: 10 };
      case 'negative-reciprocal':
        return { xMin: -3, xMax: 3, yMin: -2, yMax: 11 };
      case 'quotient-shift':
        return { xMin: -1, xMax: 6, yMin: -3, yMax: 36 };
      case 'decay-negative':
        return { xMin: -3.5, xMax: 2.5, yMin: -1.5, yMax: 10 };
      case 'brackets-alternate':
        return { xMin: -1, xMax: 4.5, yMin: -18, yMax: 18 };
      case 'dual-base-mastery':
        return { xMin: -3, xMax: 6.5, yMin: -2, yMax: 18 };
    }
  })();

  const sx = (x: number) => PAD.left + ((x - bounds.xMin) / (bounds.xMax - bounds.xMin)) * PW;
  const sy = (y: number) => PAD.top + PH - ((y - bounds.yMin) / (bounds.yMax - bounds.yMin)) * PH;

  const buildCurve = (fn: (x: number) => number): string => {
    const pts: string[] = [];
    let drawing = false;
    for (let i = 0; i <= 140; i++) {
      const x = bounds.xMin + (i / 140) * (bounds.xMax - bounds.xMin);
      const y = fn(x);
      if (!Number.isFinite(y) || y > bounds.yMax * 1.2 || y < bounds.yMin * 1.2) {
        drawing = false;
        continue;
      }
      pts.push(`${drawing ? 'L' : 'M'} ${sx(x).toFixed(1)} ${sy(y).toFixed(1)}`);
      drawing = true;
    }
    return pts.join(' ');
  };

  const axisX = Math.min(Math.max(sx(0), PAD.left), W - PAD.right);
  const axisY = Math.min(Math.max(sy(0), PAD.top), H - PAD.bottom);

  const xTicks = (() => {
    const arr: number[] = [];
    for (let v = Math.ceil(bounds.xMin); v <= Math.floor(bounds.xMax); v++) {
      arr.push(v);
    }
    return arr;
  })();

  const yStep = bounds.yMax - bounds.yMin > 40 ? 16 : bounds.yMax - bounds.yMin > 20 ? 8 : 4;
  const yTicks = (() => {
    const arr: number[] = [];
    const start = Math.ceil(bounds.yMin / yStep) * yStep;
    for (let v = start; v <= bounds.yMax; v += yStep) {
      arr.push(v);
    }
    return arr;
  })();

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      <div className="px-3.5 py-2 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-slate-900">Graph Transformation</span>
        <span className="font-mono-tabular text-sky-900 font-medium">{spec.highlightLabel}</span>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto block select-none"
        role="img"
        aria-label={spec.caption}
      >
        <defs>
          <clipPath id={`mini-clip-${spec.type}-${spec.base}`}>
            <rect x={PAD.left} y={PAD.top} width={PW} height={PH} />
          </clipPath>
          <marker
            id="mini-arrow-em"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="5.5"
            markerHeight="5.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#059669" />
          </marker>
          <marker
            id="mini-arrow-am"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="5.5"
            markerHeight="5.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#D97706" />
          </marker>
        </defs>

        <rect x={PAD.left} y={PAD.top} width={PW} height={PH} fill="#F8FAFC" rx="3" />

        {/* Subtle grid */}
        <g stroke="#E2E8F0" strokeWidth="0.9">
          {xTicks.map((tx) => (
            <line key={`gx-${tx}`} x1={sx(tx)} y1={PAD.top} x2={sx(tx)} y2={H - PAD.bottom} />
          ))}
          {yTicks.map((ty) => (
            <line key={`gy-${ty}`} x1={PAD.left} y1={sy(ty)} x2={W - PAD.right} y2={sy(ty)} />
          ))}
        </g>

        {/* Axes */}
        <g stroke="#475569" strokeWidth="1.4">
          <line x1={PAD.left} y1={axisY} x2={W - PAD.right} y2={axisY} />
          <line x1={axisX} y1={PAD.top} x2={axisX} y2={H - PAD.bottom} />
        </g>

        {/* Tick labels */}
        <g fontFamily="IBM Plex Mono, monospace" fontSize="9.5" fill="#64748B">
          {xTicks.map((tx) => (
            <text key={`tx-${tx}`} x={sx(tx)} y={H - PAD.bottom + 14} textAnchor="middle">
              {tx}
            </text>
          ))}
          {yTicks.map((ty) => (
            <text key={`ty-${ty}`} x={PAD.left - 7} y={sy(ty) + 3} textAnchor="end">
              {ty}
            </text>
          ))}
        </g>

        {/* Plot content */}
        <g clipPath={`url(#mini-clip-${spec.type}-${spec.base})`}>
          {spec.type === 'power-scale' && (() => {
            const b = spec.base;
            const sX = spec.startX ?? 2;
            const eX = spec.endX ?? 6;
            const sY = Math.pow(b, sX);
            const eY = Math.pow(b, eX);
            return (
              <>
                <path d={buildCurve((x) => Math.pow(b, x))} fill="none" stroke="#0284C7" strokeWidth="2.5" />
                <path
                  d={`M ${sx(sX)} ${axisY - 4} Q ${(sx(sX) + sx(eX)) / 2} ${axisY - 32} ${sx(eX)} ${axisY - 4}`}
                  fill="none"
                  stroke="#059669"
                  strokeWidth="2"
                  markerEnd="url(#mini-arrow-em)"
                />
                <text
                  x={(sx(sX) + sx(eX)) / 2}
                  y={axisY - 22}
                  textAnchor="middle"
                  fill="#059669"
                  fontSize="10"
                  fontWeight="700"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  × {eX / sX}
                </text>
                <line x1={sx(sX)} y1={axisY} x2={sx(sX)} y2={sy(sY)} stroke="#0284C7" strokeDasharray="3 3" />
                <line x1={sx(eX)} y1={axisY} x2={sx(eX)} y2={sy(eY)} stroke="#059669" strokeDasharray="3 3" />
                <circle cx={sx(sX)} cy={sy(sY)} r="4.5" fill="#0284C7" stroke="#FFF" strokeWidth="1.5" />
                <circle cx={sx(eX)} cy={sy(eY)} r="6" fill="#059669" stroke="#FFF" strokeWidth="2" />
                <text x={sx(sX) + 6} y={sy(sY) - 6} fontSize="10" fontWeight="600" fill="#0F172A" fontFamily="IBM Plex Mono, monospace">
                  ({sX}, {sY})
                </text>
                <text x={sx(eX) - 8} y={sy(eY) + 14} textAnchor="end" fontSize="10" fontWeight="700" fill="#065F46" fontFamily="IBM Plex Mono, monospace">
                  ({eX}, {eY})
                </text>
              </>
            );
          })()}

          {spec.type === 'reflect-below' && (() => {
            const b = spec.base;
            return (
              <>
                <path d={buildCurve((x) => Math.pow(b, x))} fill="none" stroke="#94A3B8" strokeWidth="1.8" strokeDasharray="5 4" />
                <path d={buildCurve((x) => -Math.pow(b, x))} fill="none" stroke="#D97706" strokeWidth="2.8" />
                {[0, 1, 2, 3].map((x) => {
                  const y = -Math.pow(b, x);
                  return (
                    <g key={x}>
                      <circle cx={sx(x)} cy={sy(y)} r="4.5" fill="#D97706" stroke="#FFF" strokeWidth="1.5" />
                      {x === 2 && (
                        <text x={sx(x) - 8} y={sy(y) + 14} textAnchor="end" fontSize="10" fontWeight="700" fill="#92400E" fontFamily="IBM Plex Mono, monospace">
                          (2, {y})
                        </text>
                      )}
                    </g>
                  );
                })}
                <text x={sx(1.9)} y={sy(6.5)} fontSize="9.5" fill="#64748B" fontFamily="IBM Plex Mono, monospace">
                  y = {b}ˣ (reference)
                </text>
              </>
            );
          })()}

          {spec.type === 'negative-reciprocal' && (() => {
            const b = spec.base;
            const k = Math.abs(spec.endX ?? -2);
            const posY = Math.pow(b, k);
            const negY = Math.pow(b, -k);
            return (
              <>
                <line x1={PAD.left} y1={sy(0)} x2={W - PAD.right} y2={sy(0)} stroke="#0284C7" strokeDasharray="4 4" strokeWidth="1.2" />
                <path d={buildCurve((x) => Math.pow(b, x))} fill="none" stroke="#0284C7" strokeWidth="2.5" />
                <circle cx={sx(0)} cy={sy(1)} r="3.5" fill="#64748B" />
                <circle cx={sx(k)} cy={sy(posY)} r="4.5" fill="#0284C7" stroke="#FFF" strokeWidth="1.5" />
                <circle cx={sx(-k)} cy={sy(negY)} r="6" fill="#059669" stroke="#FFF" strokeWidth="2" />
                <text x={sx(k) - 8} y={sy(posY) + 4} textAnchor="end" fontSize="10" fontWeight="600" fill="#0369A1" fontFamily="IBM Plex Mono, monospace">
                  ({k}, {posY})
                </text>
                <text x={sx(-k) + 8} y={sy(negY) - 10} fontSize="10" fontWeight="700" fill="#065F46" fontFamily="IBM Plex Mono, monospace">
                  (-{k}, 1/{posY})
                </text>
              </>
            );
          })()}

          {spec.type === 'quotient-shift' && (() => {
            const b = spec.base;
            const sX = spec.startX ?? 5;
            const eX = spec.endX ?? 2;
            const sY = Math.pow(b, sX);
            const eY = Math.pow(b, eX);
            return (
              <>
                <path d={buildCurve((x) => Math.pow(b, x))} fill="none" stroke="#0284C7" strokeWidth="2.5" />
                <path
                  d={`M ${sx(sX)} ${axisY - 4} Q ${(sx(sX) + sx(eX)) / 2} ${axisY - 30} ${sx(eX)} ${axisY - 4}`}
                  fill="none"
                  stroke="#059669"
                  strokeWidth="2"
                  markerEnd="url(#mini-arrow-em)"
                />
                <text
                  x={(sx(sX) + sx(eX)) / 2}
                  y={axisY - 22}
                  textAnchor="middle"
                  fill="#059669"
                  fontSize="10"
                  fontWeight="700"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  − {sX - eX}
                </text>
                <circle cx={sx(sX)} cy={sy(sY)} r="4.5" fill="#0284C7" stroke="#FFF" strokeWidth="1.5" />
                <circle cx={sx(eX)} cy={sy(eY)} r="6" fill="#059669" stroke="#FFF" strokeWidth="2" />
                <text x={sx(sX) - 8} y={sy(sY) + 4} textAnchor="end" fontSize="10" fontWeight="600" fill="#0369A1" fontFamily="IBM Plex Mono, monospace">
                  ({sX}, {sY})
                </text>
                <text x={sx(eX) + 8} y={sy(eY) - 6} fontSize="10" fontWeight="700" fill="#065F46" fontFamily="IBM Plex Mono, monospace">
                  ({eX}, {eY})
                </text>
              </>
            );
          })()}

          {spec.type === 'decay-negative' && (() => {
            const b = spec.base; // e.g. 0.5
            const eX = spec.endX ?? -3;
            const eY = Math.pow(b, eX);
            return (
              <>
                <path d={buildCurve((x) => Math.pow(1 / b, x))} fill="none" stroke="#94A3B8" strokeWidth="1.6" strokeDasharray="5 4" />
                <path d={buildCurve((x) => Math.pow(b, x))} fill="none" stroke="#0284C7" strokeWidth="2.6" />
                <circle cx={sx(0)} cy={sy(1)} r="4" fill="#64748B" />
                <circle cx={sx(eX)} cy={sy(eY)} r="6" fill="#059669" stroke="#FFF" strokeWidth="2" />
                <text x={sx(eX) + 8} y={sy(eY) + 4} fontSize="10" fontWeight="700" fill="#065F46" fontFamily="IBM Plex Mono, monospace">
                  ({eX}, {formatNumberClean(eY)})
                </text>
                <text x={sx(0.2)} y={sy(1.9)} fontSize="9.5" fill="#475569" fontFamily="IBM Plex Mono, monospace">
                  (0, 1)
                </text>
              </>
            );
          })()}

          {spec.type === 'brackets-alternate' && (() => {
            const b = spec.base;
            const pts = [0, 1, 2, 3, 4].map((x) => ({ x, y: Math.pow(-b, x) }));
            return (
              <>
                <path d={buildCurve((x) => -Math.pow(b, x))} fill="none" stroke="#CBD5E1" strokeWidth="1.8" strokeDasharray="4 4" />
                <path
                  d={pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${sx(p.x)} ${sy(p.y)}`).join(' ')}
                  fill="none"
                  stroke="#059669"
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                />
                {pts.map((p) => (
                  <circle
                    key={p.x}
                    cx={sx(p.x)}
                    cy={sy(p.y)}
                    r={p.x === 4 ? 6 : 4.5}
                    fill="#059669"
                    stroke="#FFF"
                    strokeWidth="1.5"
                  />
                ))}
                <text x={sx(4) - 8} y={sy(16) + 12} textAnchor="end" fontSize="10" fontWeight="700" fill="#065F46" fontFamily="IBM Plex Mono, monospace">
                  (4, 16)
                </text>
                <text x={sx(3) - 8} y={sy(-8) + 4} textAnchor="end" fontSize="9.5" fontWeight="600" fill="#0F172A" fontFamily="IBM Plex Mono, monospace">
                  (3, -8)
                </text>
              </>
            );
          })()}

          {spec.type === 'dual-base-mastery' && (() => {
            const b1 = spec.base; // e.g. 2
            const b2 = spec.secondaryBase ?? 3;
            const b1End = spec.endX ?? 2;
            const b2End = spec.secondaryEndX ?? -2;
            return (
              <>
                <path d={buildCurve((x) => Math.pow(b1, x))} fill="none" stroke="#0284C7" strokeWidth="2.4" />
                <path d={buildCurve((x) => Math.pow(b2, x))} fill="none" stroke="#D97706" strokeWidth="2.4" strokeDasharray="6 3" />
                {/* Base 1 result */}
                <circle cx={sx(b1End)} cy={sy(Math.pow(b1, b1End))} r="5.5" fill="#0284C7" stroke="#FFF" strokeWidth="1.8" />
                <text x={sx(b1End) + 7} y={sy(Math.pow(b1, b1End)) - 6} fontSize="10" fontWeight="700" fill="#0369A1" fontFamily="IBM Plex Mono, monospace">
                  Base {b1}: ({b1End}, {formatNumberClean(Math.pow(b1, b1End))})
                </text>
                {/* Base 2 result */}
                <circle cx={sx(b2End)} cy={sy(Math.pow(b2, b2End))} r="5.5" fill="#D97706" stroke="#FFF" strokeWidth="1.8" />
                <text x={sx(b2End) + 7} y={sy(Math.pow(b2, b2End)) - 8} fontSize="10" fontWeight="700" fill="#92400E" fontFamily="IBM Plex Mono, monospace">
                  Base {b2}: ({b2End}, 1/{Math.pow(b2, Math.abs(b2End))})
                </text>
                {/* Horizontal transformation arrow for base 2 */}
                {spec.secondaryStartX !== undefined && (
                  <path
                    d={`M ${sx(spec.secondaryStartX)} ${axisY - 4} Q ${(sx(spec.secondaryStartX) + sx(b2End)) / 2} ${axisY - 26} ${sx(b2End)} ${axisY - 4}`}
                    fill="none"
                    stroke="#D97706"
                    strokeWidth="1.8"
                    markerEnd="url(#mini-arrow-am)"
                  />
                )}
              </>
            );
          })()}
        </g>
      </svg>

      <div className="px-3.5 py-2 border-t border-slate-100 bg-slate-50/50 text-xs text-slate-600">
        {spec.caption}
      </div>
    </div>
  );
};
