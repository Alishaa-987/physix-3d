import { useState } from 'react';
import { Check, NotebookPen } from 'lucide-react';
import type { ExperimentId } from '../components/ExperimentSwitcher';
import { saveReflectionRecord } from './reflection';
import { saveReflection, useJournal } from './journal';
import './reflection.css';

type Props = { topic: ExperimentId; initialValue?: string; compact?: boolean; onSaved?: () => void };

export function ReflectionEditor({topic, initialValue = '', compact = false, onSaved}: Props) {
  const {run} = useJournal();
  const [value, setValue] = useState(initialValue);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(Boolean(initialValue.trim()));
  function commit() {
    if (value.trim().length < 12) {
      setError('Write at least one clear sentence about what you learned.');
      setSaved(false);
      return;
    }
    const stored = saveReflectionRecord(topic, value);
    const journalSaved = saveReflection(value);
    const challengeNeedsSave = run?.topic === topic && run.submitted && !run.reflection.trim();
    if (!stored || (challengeNeedsSave && !journalSaved)) {
      setError('This browser could not save the reflection. Keep the page open and try again.');
      setSaved(false);
      return;
    }
    setError('');
    setSaved(true);
    onSaved?.();
  }
  return <section className={`reflection-editor${compact ? ' compact' : ''}`} aria-label="Learning reflection">
    <div className="reflection-heading"><NotebookPen size={17}/><div><h3>What did you learn?</h3>
      <p>Write this in your own words before leaving the experiment.</p></div></div>
    <textarea value={value} rows={compact ? 4 : 6} onChange={event => { setValue(event.target.value); setSaved(false); }}
      placeholder="Write what you learned from this experiment." />
    <div className="reflection-actions">
      <button type="button" className="study-action" onClick={commit}><Check size={16}/> Save reflection</button>
      {saved && <small role="status">Saved in this browser</small>}
    </div>
    {error && <p role="alert" className="study-note">{error}</p>}
  </section>;
}
