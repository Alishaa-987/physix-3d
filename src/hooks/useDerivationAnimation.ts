import { useCallback, useEffect, useRef, useState } from 'react';
import type { DerivationStep } from '../physics/derivations/types';

export interface DerivationAnimationOptions {
  /** Delay before starting so a dragged slider does not restart on every pointer event. */
  throttleMs?: number;
  /** Time spent on each derivation term. */
  stepMs?: number;
}

export function useDerivationAnimation(
  steps: DerivationStep[],
  triggerKey: string,
  options: DerivationAnimationOptions = {},
) {
  const { throttleMs = 140, stepMs = 150 } = options;
  const stepsRef = useRef(steps);
  const timerRef = useRef<number | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isComplete, setIsComplete] = useState(false);

  stepsRef.current = steps;

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const finish = useCallback(() => {
    clearTimer();
    const last = stepsRef.current.length - 1;
    setActiveIndex(last);
    setIsPlaying(false);
    setIsComplete(true);
  }, [clearTimer]);

  const replay = useCallback(() => {
    const current = stepsRef.current;
    clearTimer();
    if (!current.length) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      finish();
      return;
    }

    setActiveIndex(-1);
    setIsComplete(false);
    setIsPlaying(true);
    let index = 0;
    const advance = () => {
      const latest = stepsRef.current;
      if (index >= latest.length) {
        finish();
        return;
      }
      setActiveIndex(index);
      index += 1;
      timerRef.current = window.setTimeout(advance, stepMs);
    };
    advance();
  }, [clearTimer, finish, stepMs]);

  useEffect(() => {
    clearTimer();
    const kickoff = window.setTimeout(replay, throttleMs);
    timerRef.current = kickoff;
    return clearTimer;
  }, [triggerKey, throttleMs, replay, clearTimer]);

  useEffect(() => clearTimer, [clearTimer]);

  const skip = useCallback(() => finish(), [finish]);
  const goToStep = useCallback((index: number) => {
    const last = stepsRef.current.length - 1;
    if (last < 0) return;
    clearTimer();
    const next = Math.max(0, Math.min(last, index));
    setActiveIndex(next);
    setIsPlaying(false);
    setIsComplete(next === last);
  }, [clearTimer]);
  const nextStep = useCallback(() => goToStep((activeIndex < 0 ? -1 : activeIndex) + 1), [activeIndex, goToStep]);
  const previousStep = useCallback(() => goToStep((activeIndex < 0 ? 1 : activeIndex) - 1), [activeIndex, goToStep]);
  const activeStep = activeIndex >= 0 ? steps[activeIndex] : undefined;

  return { activeIndex, activeStep, isPlaying, isComplete, replay, skip, nextStep, previousStep, goToStep };
}
