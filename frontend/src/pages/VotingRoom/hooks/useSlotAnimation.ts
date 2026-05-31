import { useEffect, useRef, useState } from 'react';
import { VOTE_VALUES, type VoteValue } from '@scrumpoker/shared';
import { env } from '../../../config/env';

interface UseSlotAnimationOptions {
  isRolling: boolean;
  finalVote: VoteValue | null;
  revealed: boolean;
}

interface UseSlotAnimationResult {
  displayValue: string;
  isAnimating: boolean;
}

export function useSlotAnimation({
  isRolling,
  finalVote,
  revealed,
}: UseSlotAnimationOptions): UseSlotAnimationResult {
  const [displayValue, setDisplayValue] = useState<string>('?');
  const [isAnimating, setIsAnimating] = useState(false);
  const frameRef = useRef<number | null>(null);
  const rollStartRef = useRef<number | null>(null);

  useEffect(() => {
    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }

    if (revealed && finalVote) {
      setDisplayValue(finalVote);
      setIsAnimating(false);
      rollStartRef.current = null;
      return;
    }

    if (!isRolling) {
      setIsAnimating(false);
      rollStartRef.current = null;
      return;
    }

    if (rollStartRef.current === null) {
      rollStartRef.current = performance.now();
    }

    setIsAnimating(true);
    const startTime = rollStartRef.current;

    const animate = (now: number): void => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / env.VITE_ROLL_ANIMATION_MS, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const index = Math.floor(eased * 40) % VOTE_VALUES.length;
      setDisplayValue(VOTE_VALUES[index] ?? '?');

      if (progress < 1) {
        frameRef.current = requestAnimationFrame(animate);
        return;
      }

      frameRef.current = requestAnimationFrame(animate);
    };

    frameRef.current = requestAnimationFrame(animate);

    return () => {
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
      }
    };
  }, [isRolling, finalVote, revealed]);

  return { displayValue, isAnimating };
}
