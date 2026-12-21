import React from 'react';
import { FlaskConical } from 'lucide-react';

export type ExperimentId =
  | 'solids'
  | 'bernoulli'
  | 'venturi'
  | 'torricelli'
  | 'archimedes'
  | 'searle';

interface ExperimentSwitcherProps {
  active: ExperimentId;
  onChange: (id: ExperimentId) => void;
}

export const ExperimentSwitcher: React.FC<ExperimentSwitcherProps> = ({ active, onChange }) => {
  return (
    <label className="exp-switcher" title="Switch Class 11 Physics Experiment">
      <FlaskConical size={13} color="var(--brass)" />
      <select
        value={active}
        onChange={(e) => onChange(e.target.value as ExperimentId)}
        aria-label="Select Experiment"
      >
        <option value="solids">1. Classification of Solids</option>
        <option value="bernoulli">2. Bernoulli Pipe (Fig. 5.17)</option>
        <option value="venturi">3. Venturi Relation (Δh)</option>
        <option value="torricelli">4. Torricelli&apos;s Theorem</option>
        <option value="archimedes">5. Archimedes&apos; Floatation</option>
        <option value="searle">6. Searle&apos;s Rig (Young&apos;s Y)</option>
      </select>
    </label>
  );
};
