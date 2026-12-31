import React from 'react';
import {
  type LabConfig,
  type ObservationRow,
  calculateYoungsModulus,
  formatSci,
} from '../physics/searlePhysics';

interface ObservationPanelProps {
  rows: ObservationRow[];
  config: LabConfig;
  onClear: () => void;
  onLoadSampleCurve: () => void;
}

export const ObservationPanel: React.FC<ObservationPanelProps> = ({
  rows,
  config,
  onClear,
  onLoadSampleCurve,
}) => {
  const calc = calculateYoungsModulus(rows, config);
  const sci = calc ? formatSci(calc.calculatedYGPa) : null;
  const bookSci = calc ? formatSci(calc.textbookYGPa) : null;

  // Build SVG Load vs Extension graph matching FSc Practical Manual
  const plotPoints = rows
    .filter((r) => r.extensionFromZeroMm !== null)
    .map((r) => ({ m: r.massKg, e: Math.max(0, r.extensionFromZeroMm!) }));
  const maxM = Math.max(4, ...plotPoints.map((p) => p.m));
  const maxE = Math.max(0.8, ...plotPoints.map((p) => p.e)) * 1.15;

  const svgW = 310;
  const svgH = 172;
  const padL = 38;
  const padR = 14;
  const padT = 14;
  const padB = 30;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const px = (m: number) => padL + (m / maxM) * plotW;
  const py = (e: number) => padT + plotH - (e / maxE) * plotH;

  return (
    <>
      {calc && sci && bookSci && (
        <div className="result-banner">
          <div style={{ fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--flame)' }}>
            Calculated Young&apos;s Modulus (Y)
          </div>
          <div className="result-big">
            {sci.mantissa} × 10<sup>{sci.exp}</sup> N/m²
          </div>
          <div style={{ fontSize: '11.5px', color: 'var(--soft-ink)', marginTop: 3 }}>
            Textbook: {bookSci.mantissa} × 10<sup>{bookSci.exp}</sup> N/m² · Error:{' '}
            <strong>{calc.percentError >= 0 ? '+' : ''}{calc.percentError.toFixed(1)}%</strong> · R² ={' '}
            {calc.rSquared.toFixed(3)}
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-title">
          <span>Load vs Extension Graph (m–Δl)</span>
          <span className="mono">{plotPoints.length} pts</span>
        </div>
        <svg viewBox={`0 0 ${svgW} ${svgH}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
          <rect x={padL} y={padT} width={plotW} height={plotH} fill="#fcfaf5" stroke="rgba(58,45,24,0.16)" />
          {[0.25, 0.5, 0.75].map((t) => (
            <g key={t}>
              <line
                x1={padL}
                y1={padT + plotH * t}
                x2={padL + plotW}
                y2={padT + plotH * t}
                stroke="rgba(58,45,24,0.08)"
                strokeDasharray="3 3"
              />
              <line
                x1={padL + plotW * t}
                y1={padT}
                x2={padL + plotW * t}
                y2={padT + plotH}
                stroke="rgba(58,45,24,0.08)"
                strokeDasharray="3 3"
              />
            </g>
          ))}

          {/* Best-fit line */}
          {calc && (
            <line
              x1={px(0)}
              y1={py(0)}
              x2={px(maxM)}
              y2={py(Math.min(maxE, maxM / calc.slopeMassPerMm))}
              stroke="#a87b22"
              strokeWidth="2"
              strokeDasharray="5 3"
            />
          )}

          {/* Recorded points */}
          {plotPoints.map((p, idx) => (
            <circle
              key={idx}
              cx={px(p.m)}
              cy={py(p.e)}
              r="4.2"
              fill="#37474f"
              stroke="#fff"
              strokeWidth="1.2"
            />
          ))}

          {/* Axes labels */}
          <text x={padL + plotW / 2} y={svgH - 6} fontSize="10" textAnchor="middle" fill="#5d5649" fontWeight="600">
            Added Load, m (kg)
          </text>
          <text
            x="11"
            y={padT + plotH / 2}
            fontSize="10"
            textAnchor="middle"
            fill="#5d5649"
            fontWeight="600"
            transform={`rotate(-90 11 ${padT + plotH / 2})`}
          >
            Δl (mm)
          </text>
          <text x={padL - 4} y={padT + 8} fontSize="9" textAnchor="end" fill="#5d5649">
            {maxE.toFixed(2)}
          </text>
          <text x={padL - 4} y={padT + plotH} fontSize="9" textAnchor="end" fill="#5d5649">
            0
          </text>
          <text x={padL + plotW} y={padT + plotH + 12} fontSize="9" textAnchor="end" fill="#5d5649">
            {maxM.toFixed(1)}
          </text>
        </svg>
      </div>

      <div className="card">
        <div className="card-title">
          <span>Observation Table</span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              onClick={onLoadSampleCurve}
              style={{
                border: '1px solid var(--border-strong)',
                background: 'var(--sheet)',
                borderRadius: 6,
                padding: '2px 7px',
                fontSize: '10px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Demo Fill
            </button>
            <button
              type="button"
              onClick={onClear}
              style={{
                border: '1px solid var(--border-strong)',
                background: '#fff',
                borderRadius: 6,
                padding: '2px 7px',
                fontSize: '10px',
                fontWeight: 600,
                cursor: 'pointer',
                color: 'var(--crimson)',
              }}
            >
              Clear
            </button>
          </div>
        </div>

        {rows.length === 0 ? (
          <p style={{ fontSize: '12px', color: 'var(--ink-muted)', margin: '4px 0' }}>
            Level the bubble with the micrometer screw and click <strong>Record Reading</strong> on the
            Lab tab while loading and unloading weights to build your FSc practical table.
          </p>
        ) : (
          <table className="obs-table">
            <thead>
              <tr>
                <th>Load (kg)</th>
                <th>Load mm</th>
                <th>Unload mm</th>
                <th>Mean</th>
                <th>Δl mm</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{r.massKg.toFixed(1)}</td>
                  <td>{r.loadingMm !== null ? r.loadingMm.toFixed(2) : '—'}</td>
                  <td>{r.unloadingMm !== null ? r.unloadingMm.toFixed(2) : '—'}</td>
                  <td>{r.meanMm !== null ? r.meanMm.toFixed(2) : '—'}</td>
                  <td style={{ color: 'var(--brass)', fontWeight: 600 }}>
                    {r.extensionFromZeroMm !== null ? r.extensionFromZeroMm.toFixed(2) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="card">
        <div className="card-title">
          <span>Formula Check</span>
        </div>
        <div style={{ fontSize: '12px', lineHeight: 1.6, color: 'var(--ink-muted)' }}>
          <div className="mono" style={{ color: 'var(--ink)', fontWeight: 600, marginBottom: 4 }}>
            Y = (4 · m · g · L) / (π · d² · Δl)
          </div>
          <div>L = {config.wireLengthM.toFixed(2)} m · d = {config.wireDiameterMm.toFixed(2)} mm</div>
          <div>g = 9.8 m/s² · A = {(Math.PI * Math.pow(config.wireDiameterMm * 0.5, 2)).toFixed(4)} mm²</div>
        </div>
      </div>
    </>
  );
};
