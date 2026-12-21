import React from 'react';
import { X } from 'lucide-react';

interface TheoryModalProps {
  onClose: () => void;
}

export const TheoryModal: React.FC<TheoryModalProps> = ({ onClose }) => {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>Theory &amp; What Gaps This Lab Fills</h2>
          <button type="button" className="icon-pill" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <p style={{ fontSize: '13px', lineHeight: 1.55, marginTop: 0 }}>
          <strong>Aim:</strong> To determine <strong>Young&apos;s Modulus (Y)</strong> of the material
          of a given wire using <strong>Searle&apos;s Apparatus</strong> (FSc Part 1 Physics Practical).
        </p>

        <div className="formula-box">
          Y = Stress / Strain = (F / A) / (Δl / L) = <strong>4 m g L / (π d² Δl)</strong>
        </div>

        <h4 style={{ margin: '14px 0 6px', fontSize: '13px' }}>Step-by-Step Procedure</h4>
        <ol style={{ fontSize: '12.5px', lineHeight: 1.6, paddingLeft: 20, margin: 0, color: 'var(--ink-muted)' }}>
          <li>Check wire diameter <strong>d</strong> with the Screw Gauge button above.</li>
          <li>With only the 0.5 kg hanger loaded, turn the micrometer screw (drag directly on the 3D knurled wheel or use the slider) until the <strong>Spirit Level bubble</strong> sits dead between the two black marks.</li>
          <li>Click <strong>Record Reading</strong> for 0.0 kg (your baseline reference).</li>
          <li>Add slotted <strong>0.5 kg brass weights</strong> one by one. Re-level the bubble each time and record the reading.</li>
          <li>Unload weights step-by-step to catch <strong>backlash error</strong> and check hysteresis.</li>
          <li>Switch to the <strong>Table &amp; Graph</strong> tab to inspect your <strong>m–Δl</strong> straight-line slope and calculated <strong>Y</strong>.</li>
        </ol>

        <h4 style={{ margin: '16px 0 6px', fontSize: '13px' }}>Gaps in Existing Internet Sims We Filled</h4>
        <ul style={{ fontSize: '12.5px', lineHeight: 1.55, paddingLeft: 20, margin: 0, color: 'var(--ink-muted)' }}>
          <li><strong>Real 3D Brass Apparatus vs Flat 2D Cartoons:</strong> OLabs/Amrita/oPhysics use flat 2D graphics with zero depth. Here you orbit in true 3D, check the glass spirit level straight-on, and inspect machined brass frames, threaded leadscrew, and slotted discs.</li>
          <li><strong>Real Null-Point Leveling (not instant snap):</strong> You actually rotate the 100-division micrometer screw drum (L.C. = 0.01 mm) to center the floating ethanol bubble instead of reading pre-cooked outputs.</li>
          <li><strong>Plastic Yield, Hysteresis &amp; Wire Snap:</strong> Enable <em>Real Lab Mode</em> to push past the proportional limit—watch the wire permanently deform and snap at ultimate tensile strength!</li>
          <li><strong>Full FSc Workflow &amp; Mobile Touch:</strong> Includes the wire-diameter Screw Gauge with Zero Error, Pakistan&apos;s standard g = 9.8 m/s², loading + unloading observation table, auto-fit m–Δl graph, and touch-first phone controls.</li>
          <li><strong>Open-Source CAD Ready:</strong> Includes <code>cad/searle_apparatus.py</code> (<code>build123d</code>) to export genuine B-Rep <code>.STEP</code>/<code>.STL</code> files for all machined parts.</li>
        </ul>
      </div>
    </div>
  );
};
