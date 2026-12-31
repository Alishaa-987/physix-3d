import React from 'react';
import { X } from 'lucide-react';

interface ScrewGaugeModalProps {
  wireDiameterMm: number;
  zeroErrorMm: number;
  onClose: () => void;
}

export const ScrewGaugeModal: React.FC<ScrewGaugeModalProps> = ({
  wireDiameterMm,
  zeroErrorMm,
  onClose,
}) => {
  // Show a crisp close-up SVG micrometer screw gauge reading the wire diameter d
  const observedMm = wireDiameterMm + zeroErrorMm;
  const mainPitchMm = Math.floor(observedMm / 0.5) * 0.5;
  const circDiv = Math.round(((observedMm - mainPitchMm) / 0.01) % 50);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>Wire Diameter — Screw Gauge Check</h2>
          <button type="button" className="icon-pill" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <p style={{ fontSize: '13px', color: 'var(--ink-muted)', marginTop: 0 }}>
          In the FSc practical exam, you never guess the wire diameter <strong>d</strong>. You measure it
          at three positions in mutually perpendicular directions and apply the Zero Correction:
        </p>

        <svg viewBox="0 0 460 150" style={{ width: '100%', background: 'var(--sheet)', borderRadius: 12, border: '1px solid var(--border)' }}>
          {/* Sleeve / Pitch scale */}
          <rect x="40" y="45" width="180" height="60" rx="4" fill="#d9dfe6" stroke="#5b646e" strokeWidth="2" />
          {/* Datum line */}
          <line x1="40" y1="75" x2="220" y2="75" stroke="#1e1b16" strokeWidth="2" />
          {/* mm ticks */}
          {[0, 0.5, 1, 1.5, 2].map((val) => {
            const x = 68 + val * 58;
            const isHalf = val % 1 !== 0;
            return (
              <g key={val}>
                <line
                  x1={x}
                  y1={75}
                  x2={x}
                  y2={isHalf ? 91 : 57}
                  stroke={val <= mainPitchMm ? '#8b1e16' : '#2a2e33'}
                  strokeWidth="2"
                />
                {!isHalf && (
                  <text x={x} y={51} fontSize="11" fontFamily="JetBrains Mono" textAnchor="middle" fill="#1e1b16">
                    {val}
                  </text>
                )}
              </g>
            );
          })}
          {/* Thimble bevel edge */}
          <polygon
            points={`${72 + mainPitchMm * 60},34 265,30 265,120 ${72 + mainPitchMm * 60},116`}
            fill="#eef2f6"
            stroke="#5b646e"
            strokeWidth="2"
          />
          {/* Circular drum scale around datum */}
          {[-10, -5, 0, 5, 10].map((d) => {
            const tickVal = (circDiv + d + 50) % 50;
            const y = 75 + d * 3.1;
            const xStart = 72 + mainPitchMm * 60;
            return (
              <g key={d}>
                <line
                  x1={xStart}
                  y1={y}
                  x2={xStart + (d % 5 === 0 ? 22 : 12)}
                  y2={y}
                  stroke={d === 0 ? '#8b1e16' : '#222'}
                  strokeWidth={d === 0 ? 2.4 : 1.4}
                />
                {d % 5 === 0 && (
                  <text x={xStart + 28} y={y + 4} fontSize="10.5" fontFamily="JetBrains Mono" fill={d === 0 ? '#8b1e16' : '#222'} fontWeight={d === 0 ? '700' : '500'}>
                    {tickVal}
                  </text>
                )}
              </g>
            );
          })}
          {/* Wire clamped indicator */}
          <circle cx="24" cy="75" r={Math.max(4, wireDiameterMm * 14)} fill="#b7bfc9" stroke="#3c434a" strokeWidth="1.5" />
          <text x="24" y="132" fontSize="10" textAnchor="middle" fill="#5d5649" fontWeight="600">
            Wire Ø
          </text>
          <text x="355" y="64" fontSize="11" fontFamily="Segoe UI Variable, Avenir Next, sans-serif" fill="#5d5649" fontWeight="600">
            Least Count = 0.01 mm
          </text>
          <text x="355" y="84" fontSize="12" fontFamily="JetBrains Mono" fill="#1e1b16" fontWeight="700">
            PSR = {mainPitchMm.toFixed(1)} mm
          </text>
          <text x="355" y="102" fontSize="12" fontFamily="JetBrains Mono" fill="#1e1b16" fontWeight="700">
            CSR = {circDiv} × 0.01
          </text>
        </svg>

        <div className="readout-grid" style={{ marginTop: 12 }}>
          <div className="readout-box">
            <div className="readout-label">Observed Reading</div>
            <div className="readout-val">{observedMm.toFixed(2)} mm</div>
          </div>
          <div className="readout-box">
            <div className="readout-label">Zero Error</div>
            <div className="readout-val">{zeroErrorMm >= 0 ? '+' : ''}{zeroErrorMm.toFixed(2)} mm</div>
          </div>
          <div className="readout-box">
            <div className="readout-label">Corrected Diameter (d)</div>
            <div className="readout-val good">{wireDiameterMm.toFixed(2)} mm</div>
          </div>
          <div className="readout-box">
            <div className="readout-label">Cross-Section Area (A)</div>
            <div className="readout-val accent">
              {(Math.PI * Math.pow(wireDiameterMm * 0.5, 2)).toFixed(4)} mm²
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
