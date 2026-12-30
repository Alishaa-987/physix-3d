import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Volume2 } from 'lucide-react';

export const ExploreActive = createContext(true);

type NumericProps = {
  name: string; unit: string; min: number; max: number; step: number; value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  integer?: boolean;
};

export function Parameter({name, unit, min, max, step, value, onChange, disabled, integer}: NumericProps) {
  const [draft, edit] = useState<string | null>(null);
  const valid = (n: number) => Number.isFinite(n) && n >= min && n <= max && (!integer || Number.isInteger(n));
  const bad = draft !== null && (!draft.trim() || !valid(Number(draft)));
  return <div className="parameter">
    <label>{name}
      <span><input type="number" inputMode="decimal" min={min} max={max} step={integer ? 1 : 'any'}
        aria-label={name} aria-invalid={bad} disabled={disabled} value={draft ?? value}
        onChange={event => {
          edit(event.target.value);
          const n = event.target.valueAsNumber;
          if (valid(n)) onChange(n);
        }}
        onBlur={() => edit(null)}
        onKeyDown={event => { if (event.key === 'Enter' || event.key === 'Escape') event.currentTarget.blur(); }}
      />{unit}</span>
    </label>
    {bad && <small role="status">Enter {integer ? 'a whole number from ' : ''}{min} to {max} {unit}. The model keeps the last valid value.</small>}
    <input type="range" min={min} max={max} step={step} value={value} disabled={disabled}
      aria-label={name + ' slider'} onChange={e => onChange(e.currentTarget.valueAsNumber)} />
  </div>;
}

export function LiveNote({ text }: { text: string }) {
  const [status, set] = useState<'idle' | 'speaking' | 'unavailable'>('idle');
  const current = useRef<SpeechSynthesisUtterance | null>(null);
  const active = useContext(ExploreActive);
  function stop() {
    if (current.current) {
      current.current = null;
      window.speechSynthesis.cancel();
    }
    set('idle');
  }
  useEffect(() => stop, [text, active]);
  function speak() {
    if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) return set('unavailable');
    const synth = window.speechSynthesis;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = .93;
    utterance.onend = () => { if (current.current === utterance) { current.current = null; set('idle'); } };
    utterance.onerror = () => { if (current.current === utterance) { current.current = null; set('unavailable'); } };
    current.current = utterance;
    set('speaking');
    synth.resume();
    synth.speak(utterance);
  }
  return <div className="live-note">
    <div className="study-kicker">Your result
      <button type="button" disabled={status === 'speaking'} onClick={speak}>
        <Volume2/> {status === 'speaking' ? 'Reading…' : 'Listen'}
      </button>
    </div>
    <p aria-live="polite">{text}</p>
    {status === 'unavailable' && <small role="status">Device speech is unavailable. Walkthrough has recorded narration.</small>}
  </div>;
}
