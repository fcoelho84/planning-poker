import { useSlotAnimation } from '../hooks/useSlotAnimation';
import type { VoteValue } from '@scrumpoker/shared';

interface SlotAnimationProps {
  id: number
  isRolling: boolean;
  finalVote: VoteValue | null;
  revealed: boolean;
}

export function SlotAnimation({ id, isRolling, finalVote, revealed }: SlotAnimationProps) {
  const { displayValue, isAnimating } = useSlotAnimation({
    isRolling,
    finalVote,
    revealed,
  });

  return (
    <div
      className='relative flex flex-col h-14 w-14 items-center justify-center overflow-hidden rounded-full bg-casino-bg text-2xl font-bold'
    >
      <div
        className={`max-w-full max-h-full ${isAnimating ? 'animate-slot-spin' : ''} ${revealed ? '' : 'blur-md'}`}
        style={{ animationDelay: (id * 200 )+ 'ms' }}
      >
        <div className='w-full min-h-full flex items-center justify-center'>{ displayValue }</div>
        <div className='w-full min-h-full flex items-center justify-center'>{ displayValue }</div>
        <div className='w-full min-h-full flex items-center justify-center'>{ displayValue }</div>
        <div className='w-full min-h-full flex items-center justify-center'>{ displayValue }</div>
        <div className='w-full min-h-full flex items-center justify-center'>{ displayValue }</div>
        <div className='w-full min-h-full flex items-center justify-center'>{ displayValue }</div>
        <div className='w-full min-h-full flex items-center justify-center'>{ displayValue }</div>
        <div className='w-full min-h-full flex items-center justify-center'>{ displayValue }</div>
        <div className='w-full min-h-full flex items-center justify-center'>{ displayValue }</div>
        <div className='w-full min-h-full flex items-center justify-center'>{ displayValue }</div>
        <div className='w-full min-h-full flex items-center justify-center'>{ displayValue }</div>
      </div>
    </div>
  );
}
