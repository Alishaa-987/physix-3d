import React from 'react';
import { computeBubbleOffset } from '../physics/searlePhysics';

interface SpiritLevelHUDProps {
  micrometerMm: number;
  wireExtensionMm: number;
  jitterMm: number;
  isSnapped: boolean;
  onQuickBalance: () => void;
}

export const SpiritLevelHUD: React.FC<SpiritLevelHUDProps> = ({
  micrometerMm,
  wireExtensionMm,
  jitterMm,
  isSnapped,
  onQuickBalance,
}) => {
  const { offset, diffMm, isBalanced } = computeBubbleOffset(
    micrometerMm,
    wireExtensionMm,
    jitterMm,
  );
  const bubbleLeftPct = 50 + offset * 34;

  return (
    <div className="level-hud" role="status" aria-label="Spirit Level Readout">
      <div className="level-hud-head">
        <span>Spirit Level</span>
        {isSnapped ? (
          <span className="badge-warn">Snapped</span>
        ) : isBalanced ? (
          <span className="badge-ok">Balanced</span>
        ) : (
          <span className="badge-tilt">Tilted</span>
        )}
      </div>

      <div className="vial-track">
        <div className="vial-mark left" />
        <div className="vial-mark right" />
        <div
          className="vial-bubble"
          style={{ left: `${isSnapped ? 14 : Math.max(12, Math.min(88, bubbleLeftPct))}%` }}
        />
      </div>

      <div className="vial-hint">
        <span>{isBalanced ? 'Δh = 0.00 mm' : `Δh ${diffMm >= 0 ? '+' : ''}${diffMm.toFixed(2)}`}</span>
        {!isBalanced && !isSnapped && (
          <button
            type="button"
            onClick={onQuickBalance}
            style={{
              border: 'none',
              background: 'none',
              color: 'var(--brass)',
              fontWeight: 700,
              fontSize: '10px',
              padding: 0,
              cursor: 'pointer',
              textDecoration: 'underline',
            }}
          >
            Auto-level
          </button>
        )}
      </div>
    </div>
  );
};
